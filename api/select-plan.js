import { createClient } from '@supabase/supabase-js'
import { setCorsHeaders } from './_cors.js'
import { authenticateUser } from './_auth.js'
import { checkRateLimit } from './_rateLimit.js'
import { sanitizeError } from './_errors.js'
import { checkPaidPlanTransitionAllowed } from './_planGuards.js'

function parseBody(req) {
  if (req.body && typeof req.body === 'object') return req.body
  if (req.body && typeof req.body === 'string') {
    try { return JSON.parse(req.body) } catch (_) { return {} }
  }
  return req.body || {}
}

const ALLOWED_PLANS = ['starter', 'team', 'pro', 'scale', 'free']

export default async function handler(req, res) {
  setCorsHeaders(req, res)
  res.setHeader('Content-Type', 'application/json')

  if (req.method === 'OPTIONS') {
    return res.status(200).end()
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  if (checkRateLimit(req, res, { max: 30, windowMs: 60000 })) return

  const rawUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_SERVICE_ROLE_KEY

  if (!rawUrl || !serviceKey) {
    return res.status(500).json({ error: 'Server configuration error: Supabase service credentials missing' })
  }

  const supabaseUrl = rawUrl.replace(/["']/g, '').trim()
  const activeKey = serviceKey.replace(/["']/g, '').trim()
  const supabaseAdmin = createClient(supabaseUrl, activeKey)

  try {
    const authRes = await authenticateUser(req, supabaseAdmin)
    if (authRes.error) {
      return res.status(authRes.status || 401).json({ error: authRes.error })
    }

    const callerUid = authRes.user.id
    const body = parseBody(req)
    const rawPlan = (body.planId || body.plan || '').toLowerCase().trim()
    const rawCycle = (body.billingInterval || body.cycle || 'monthly').toLowerCase().trim()

    if (!rawPlan || !ALLOWED_PLANS.includes(rawPlan)) {
      return res.status(400).json({ error: `Invalid plan selection: ${rawPlan}. Allowed tiers: starter, team, pro.` })
    }

    // Normalize plan tier
    const normalizedPlan = (rawPlan === 'free' ? 'starter' : (rawPlan === 'scale' ? 'pro' : rawPlan))
    const normalizedCycle = (rawCycle === 'annual' ? 'annual' : 'monthly')
    const nowIso = new Date().toISOString()

    // Server-side entitlement check: prevent self-service paid tier escalation without verified billing
    if (normalizedPlan !== 'starter') {
      const { data: userRecord } = await supabaseAdmin
        .from('users')
        .select('billing_plan_id')
        .eq('id', callerUid)
        .maybeSingle()

      const transition = checkPaidPlanTransitionAllowed({
        currentServerPlanId: userRecord?.billing_plan_id,
        requestedPlanId: normalizedPlan
      })
      if (!transition.allowed) {
        return res.status(transition.status).json({ error: transition.error })
      }
    }

    // 1. Update auth.users metadata (always succeeds, immune to public.users trigger issues)
    const { data: authUserData } = await supabaseAdmin.auth.admin.getUserById(callerUid).catch(() => ({ data: null }))
    await supabaseAdmin.auth.admin.updateUserById(callerUid, {
      user_metadata: {
        ...(authUserData?.user?.user_metadata || {}),
        plan: normalizedPlan,
        billing_cycle: normalizedCycle
      }
    }).catch(() => {})

    // 2. Sync active plan & interval to workspaces owned by this user and append an invoice record
    const { data: ownedWorkspaces, error: wsFetchErr } = await supabaseAdmin
      .from('workspaces')
      .select('id, settings')
      .eq('created_by', callerUid)

    if (wsFetchErr) {
      console.error('Workspace fetch error:', wsFetchErr)
      return res.status(500).json({ error: sanitizeError(wsFetchErr) })
    }

    const planTitle = normalizedPlan === 'pro' ? 'Pro Plan' : normalizedPlan === 'team' ? 'Team Plan' : 'Starter Plan'
    const cycleTitle = normalizedCycle === 'annual' ? 'Annual' : 'Monthly'
    const issueDateObj = new Date(nowIso)
    const expiryDateObj = new Date(issueDateObj)
    if (normalizedCycle === 'annual') {
      expiryDateObj.setFullYear(expiryDateObj.getFullYear() + 1)
    } else {
      expiryDateObj.setMonth(expiryDateObj.getMonth() + 1)
    }
    const fmtDate = (d) => d.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' })

    for (const ws of (ownedWorkspaces || [])) {
      const existingInvoices = Array.isArray(ws.settings?.invoices) ? ws.settings.invoices : []
      const seq = String(existingInvoices.length + 1).padStart(3, '0')
      const newInvoice = {
        id: `INV-${normalizedPlan.toUpperCase()}-${cycleTitle.toUpperCase()}-${issueDateObj.getFullYear()}-${seq}`,
        date: fmtDate(issueDateObj),
        expiryDate: fmtDate(expiryDateObj),
        cycle: normalizedCycle === 'annual' ? 'Annual (12 Months)' : 'Monthly (1 Month)',
        plan: `${planTitle} (${cycleTitle})`,
        planId: normalizedPlan,
        changeType: normalizedPlan === 'starter' ? 'Plan Change' : 'Plan Upgrade',
        amount: '₹0',
        status: 'Paid'
      }
      const { error: wsErr } = await supabaseAdmin
        .from('workspaces')
        .update({
          billing_plan_id: normalizedPlan,
          billing_status: 'active',
          billing_interval: normalizedCycle,
          updated_at: nowIso,
          settings: {
            ...(ws.settings || {}),
            billing_interval: normalizedCycle,
            invoices: [newInvoice, ...existingInvoices].slice(0, 50)
          }
        })
        .eq('id', ws.id)

      if (wsErr) {
        console.error('Workspace plan update error:', wsErr)
        return res.status(500).json({ error: sanitizeError(wsErr) })
      }
    }

    // 3. Best-effort sync to public.users (non-fatal if DB trigger on public.users fails)
    let updatedUser = null
    try {
      const { data: uData } = await supabaseAdmin
        .from('users')
        .update({
          billing_plan_id: normalizedPlan,
          billing_status: 'active'
        })
        .eq('id', callerUid)
        .select('*')
        .maybeSingle()
      updatedUser = uData || null
    } catch (_) {}

    return res.status(200).json({
      success: true,
      plan: normalizedPlan,
      billingInterval: normalizedCycle,
      user: updatedUser
    })
  } catch (err) {
    console.error('Plan selection handler exception:', err)
    return res.status(500).json({ error: sanitizeError(err) })
  }
}
