import { createClient } from '@supabase/supabase-js'
import crypto from 'crypto'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function extractPrUrl(text = '') {
  const match = String(text).match(/https:\/\/github\.com\/[^\s)]+\/pull\/\d+/i)
  return match ? match[0] : null
}

function getSupabaseAdmin() {
  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || 'https://sdbglndhjkqhkphzqmum.supabase.co'
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!serviceKey) return null
  return createClient(supabaseUrl, serviceKey)
}

async function ensureShareToken(supabaseAdmin, workspace) {
  const existing = workspace.settings?.report_share_token
  if (existing) return existing
  const token = crypto.randomBytes(16).toString('hex')
  const nextSettings = { ...(workspace.settings || {}), report_share_token: token }
  await supabaseAdmin.from('workspaces').update({ settings: nextSettings }).eq('id', workspace.id)
  return token
}

export async function buildWorkspaceDigest(supabaseAdmin, workspaceId) {
  const { data: workspace, error: wsErr } = await supabaseAdmin
    .from('workspaces')
    .select('id, name, created_by, settings')
    .eq('id', workspaceId)
    .maybeSingle()

  if (wsErr || !workspace) return null

  const { data: activeSprint } = await supabaseAdmin
    .from('sprints')
    .select('id, name, goal, status, start_date, end_date')
    .eq('workspace_id', workspaceId)
    .neq('archived', true)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  let tasksQuery = supabaseAdmin
    .from('deadlines')
    .select('id, title, description, status, due_date, priority, assignee_name, review_note, blocker_info, last_activity_at, created_at, sprint_id')
    .eq('workspace_id', workspaceId)
    .order('created_at', { ascending: false })
    .limit(200)

  if (activeSprint?.id) {
    tasksQuery = tasksQuery.eq('sprint_id', activeSprint.id)
  }

  const { data: tasks = [] } = await tasksQuery
  const nowMs = Date.now()
  const staleCutoffMs = 48 * 60 * 60 * 1000

  const normalize = (t) => ({
    id: t.id,
    title: t.title,
    status: t.status || 'todo',
    priority: t.priority || 'medium',
    assigneeName: t.assignee_name || 'Unassigned',
    dueDate: t.due_date || null,
    prUrl: extractPrUrl(t.description),
    reviewNote: t.review_note || null,
    hasBlocker: Boolean(t.blocker_info),
    blockerInfo: t.blocker_info || null,
    lastActivityAt: t.last_activity_at || t.created_at
  })

  const normalized = (tasks || []).map(normalize)
  const shipped = normalized.filter((t) => t.status === 'completed' || t.status === 'done')
  const inReview = normalized.filter((t) => t.status === 'review')
  const inProgress = normalized.filter((t) => t.status === 'in_progress')
  const stalled = normalized.filter((t) => {
    if (t.status === 'completed' || t.status === 'done') return false
    if (t.hasBlocker) return true
    if (t.dueDate && new Date(t.dueDate).getTime() < nowMs) return true
    const lastAct = new Date(t.lastActivityAt).getTime()
    return (t.status === 'in_progress' || t.status === 'review') && (nowMs - lastAct > staleCutoffMs)
  })

  const total = normalized.length
  const completionPct = total > 0 ? Math.round((shipped.length / total) * 100) : 0

  return {
    workspace: { id: workspace.id, name: workspace.name, created_by: workspace.created_by, settings: workspace.settings },
    sprint: activeSprint || null,
    summary: {
      totalTasks: total,
      shippedCount: shipped.length,
      inReviewCount: inReview.length,
      inProgressCount: inProgress.length,
      stalledCount: stalled.length,
      completionPct
    },
    shipped: shipped.slice(0, 20),
    inReview: inReview.slice(0, 15),
    stalled: stalled.slice(0, 15),
    generatedAt: new Date().toISOString()
  }
}

export async function handlePublicSprintReport(req, res) {
  res.setHeader('Content-Type', 'application/json')
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' })

  const workspaceId = String(req.query?.workspaceId || '').trim()
  const token = String(req.query?.token || '').trim()
  if (!UUID_RE.test(workspaceId) || !token) {
    return res.status(400).json({ error: 'Valid workspaceId and token are required.' })
  }

  const supabaseAdmin = getSupabaseAdmin()
  if (!supabaseAdmin) return res.status(500).json({ error: 'Server configuration error.' })

  const digest = await buildWorkspaceDigest(supabaseAdmin, workspaceId)
  if (!digest) return res.status(404).json({ error: 'Workspace not found.' })

  const savedToken = String(digest.workspace.settings?.report_share_token || '')
  if (!savedToken || savedToken.length !== token.length || !crypto.timingSafeEqual(Buffer.from(savedToken), Buffer.from(token))) {
    return res.status(403).json({ error: 'Invalid or expired sprint report link.' })
  }

  return res.status(200).json({
    workspaceName: digest.workspace.name,
    sprint: digest.sprint,
    summary: digest.summary,
    shipped: digest.shipped,
    inReview: digest.inReview,
    stalled: digest.stalled,
    generatedAt: digest.generatedAt
  })
}

export async function handleSendDigest(req, res) {
  res.setHeader('Content-Type', 'application/json')
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  const supabaseAdmin = getSupabaseAdmin()
  if (!supabaseAdmin) return res.status(500).json({ error: 'Server configuration error.' })

  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {})
  const workspaceId = String(body.workspaceId || req.query?.workspaceId || '').trim()
  if (!UUID_RE.test(workspaceId)) {
    return res.status(400).json({ error: 'Valid workspaceId is required.' })
  }

  const cronSecret = req.headers['x-cron-secret']
  const isCron = Boolean(process.env.CRON_SECRET && cronSecret === process.env.CRON_SECRET)

  let callerEmail = ''
  if (!isCron) {
    const authHeader = req.headers.authorization || ''
    const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : ''
    if (!bearer) return res.status(401).json({ error: 'Authentication required.' })
    const { data: userData, error: userErr } = await supabaseAdmin.auth.getUser(bearer)
    if (userErr || !userData?.user) return res.status(401).json({ error: 'Invalid session.' })
    callerEmail = userData.user.email || ''

    const { data: member } = await supabaseAdmin
      .from('workspace_members')
      .select('role')
      .eq('workspace_id', workspaceId)
      .eq('user_id', userData.user.id)
      .maybeSingle()
    if (!member) return res.status(403).json({ error: 'Not a member of this workspace.' })
  }

  const digest = await buildWorkspaceDigest(supabaseAdmin, workspaceId)
  if (!digest) return res.status(404).json({ error: 'Workspace not found.' })

  const shareToken = await ensureShareToken(supabaseAdmin, digest.workspace)
  const reportUrl = `https://app.paper5.co/sprint-report?workspaceId=${workspaceId}&token=${shareToken}`

  if (body.mode === 'share_link') {
    return res.status(200).json({ ok: true, reportUrl, summary: digest.summary })
  }

  // Resolve recipient email
  let toEmail = String(body.recipientEmail || callerEmail || '').trim()
  if (!toEmail && digest.workspace.created_by) {
    const { data: ownerUser } = await supabaseAdmin.from('users').select('email').eq('id', digest.workspace.created_by).maybeSingle()
    toEmail = ownerUser?.email || ''
  }

  const delivery = await deliverDigest(supabaseAdmin, digest, {
    toEmail,
    reportUrl,
    postToChannels: body.postToChannels !== false
  })

  return res.status(200).json({
    ok: true,
    ...delivery,
    reportUrl,
    summary: digest.summary
  })
}

async function deliverDigest(supabaseAdmin, digest, { toEmail, reportUrl, postToChannels = true }) {
  let emailSent = false
  let slackSent = false
  let discordSent = false

  if (toEmail && process.env.RESEND_API_KEY) {
    const shippedHtml = digest.shipped.length > 0
      ? digest.shipped.map(t => `<li><strong>${t.title}</strong> — ${t.assigneeName}${t.prUrl ? ` (<a href="${t.prUrl}">PR</a>)` : ''}</li>`).join('')
      : '<li>No completed tasks yet in this sprint.</li>'
    const stalledHtml = digest.stalled.length > 0
      ? digest.stalled.map(t => `<li><strong>${t.title}</strong> (${t.assigneeName})${t.reviewNote ? ` — ${t.reviewNote}` : ''}</li>`).join('')
      : '<li>No stalled or blocked tasks detected.</li>'

    const html = `
      <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:600px;margin:0 auto;padding:24px;color:#0f172a;">
        <h2 style="margin:0 0 6px;">${digest.workspace.name} — Shipped Digest</h2>
        <p style="color:#64748b;margin:0 0 20px;font-size:14px;">
          ${digest.sprint ? `Sprint: <strong>${digest.sprint.name}</strong> · ` : ''}Completion: <strong>${digest.summary.completionPct}%</strong> (${digest.summary.shippedCount}/${digest.summary.totalTasks} tasks)
        </p>
        <h3 style="font-size:14px;margin:16px 0 8px;">Shipped (${digest.summary.shippedCount})</h3>
        <ul style="padding-left:18px;font-size:13.5px;line-height:1.6;">${shippedHtml}</ul>
        <h3 style="font-size:14px;margin:16px 0 8px;color:#b91c1c;">Stalled / At Risk (${digest.summary.stalledCount})</h3>
        <ul style="padding-left:18px;font-size:13.5px;line-height:1.6;">${stalledHtml}</ul>
        <div style="margin-top:24px;">
          <a href="${reportUrl}" style="display:inline-block;background:#0f172a;color:#fff;text-decoration:none;padding:10px 18px;border-radius:8px;font-size:13px;font-weight:600;">View Live Sprint Report</a>
        </div>
      </div>
    `
    try {
      const rRes = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          from: process.env.RESEND_FROM_EMAIL || 'Paper5 <noreply@paper5.co>',
          to: [toEmail],
          subject: `${digest.workspace.name}: Shipped Digest (${digest.summary.completionPct}% done)`,
          html
        })
      })
      emailSent = rRes.ok
    } catch (_) {}
  }

  if (postToChannels) {
    const { data: intCfg } = await supabaseAdmin
      .from('integrationConfig')
      .select('slackWebhookUrl')
      .eq('workspace_id', digest.workspace.id)
      .maybeSingle()

    const textSummary = [
      `*${digest.workspace.name} — Shipped Digest* (${digest.summary.completionPct}% done)`,
      `Shipped: ${digest.summary.shippedCount} | In Review: ${digest.summary.inReviewCount} | Stalled: ${digest.summary.stalledCount}`,
      `Live Report: ${reportUrl}`
    ].join('\n')

    const slackUrl = intCfg?.slackWebhookUrl
    if (slackUrl) {
      try {
        const sRes = await fetch(slackUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: textSummary })
        })
        slackSent = sRes.ok
      } catch (_) {}
    }

    const discordUrl = digest.workspace.settings?.discordWebhookUrl
    if (discordUrl) {
      try {
        const dRes = await fetch(discordUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ content: textSummary.replace(/\*/g, '**') })
        })
        discordSent = dRes.ok
      } catch (_) {}
    }
  }

  return { emailSent, slackSent, discordSent, recipient: toEmail || null }
}

export async function handleCronDigest(req, res) {
  res.setHeader('Content-Type', 'application/json')
  const authHeader = req.headers.authorization || ''
  const cronSecret = process.env.CRON_SECRET
  const isAuthorized = cronSecret && (
    authHeader === `Bearer ${cronSecret}` ||
    req.headers['x-cron-secret'] === cronSecret
  )
  if (!isAuthorized) {
    return res.status(401).json({ error: 'Unauthorized cron trigger.' })
  }

  const supabaseAdmin = getSupabaseAdmin()
  if (!supabaseAdmin) return res.status(500).json({ error: 'Server configuration error.' })

  const { data: workspaces = [] } = await supabaseAdmin
    .from('workspaces')
    .select('id, created_by, settings')
    .eq('is_active', true)
    .limit(100)

  let processed = 0
  let sent = 0

  for (const ws of workspaces) {
    if (ws.settings?.auto_friday_digest === false) continue
    const digest = await buildWorkspaceDigest(supabaseAdmin, ws.id)
    if (!digest || digest.summary.totalTasks === 0) continue
    processed += 1

    const shareToken = await ensureShareToken(supabaseAdmin, digest.workspace)
    const reportUrl = `https://app.paper5.co/sprint-report?workspaceId=${ws.id}&token=${shareToken}`
    const { data: ownerUser } = await supabaseAdmin.from('users').select('email').eq('id', ws.created_by).maybeSingle()
    const delivery = await deliverDigest(supabaseAdmin, digest, {
      toEmail: ownerUser?.email || '',
      reportUrl,
      postToChannels: true
    })
    if (delivery.emailSent || delivery.slackSent || delivery.discordSent) sent += 1
  }

  return res.status(200).json({ ok: true, processed, sent })
}
