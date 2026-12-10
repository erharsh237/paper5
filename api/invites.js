import { createClient } from '@supabase/supabase-js'
import { setCorsHeaders } from './_cors.js'
import { authenticateUser, verifyWorkspaceAccess } from './_auth.js'
import { checkRateLimit } from './_rateLimit.js'
import { sanitizeError } from './_errors.js'
import { isValidEmail, sanitizeText } from './_formSecurity.js'
import { sendEventLifecycleEmail } from './_onboardingEmails.js'

const TRUSTED_APP_URLS = new Set([
  'https://app.paper5.co',
  'https://paper5.co',
  'http://localhost:3000',
  'http://localhost:5173'
])

export function escapeHtml(value) {
  if (value === null || value === undefined) return ''
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export function resolveSafeAppUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return 'https://app.paper5.co'
  try {
    const parsed = new URL(rawUrl.trim())
    if (TRUSTED_APP_URLS.has(parsed.origin)) {
      return parsed.origin
    }
  } catch (_) {}
  return 'https://app.paper5.co'
}

export function buildInviteEmailContent({
  type,
  cleanEmail,
  toName,
  role,
  workspaceName,
  workspaceId,
  inviteId,
  title,
  description,
  dueDate,
  priority,
  assignedBy,
  blockerReason,
  blockerUser,
  appUrl
}) {
  const targetUrl = resolveSafeAppUrl(appUrl)
  const safeTitle = sanitizeText(title, { maxLen: 200 })
  const safeDesc = sanitizeText(description, { maxLen: 1000, preserveNewlines: true })
  const safeWsName = sanitizeText(workspaceName, { maxLen: 120 })
  const safeRole = sanitizeText(role || 'member', { maxLen: 40 })
  const safeBlockerReason = sanitizeText(blockerReason, { maxLen: 500 })

  const escTitle = escapeHtml(safeTitle || 'Untitled Task')
  const escDesc = escapeHtml(safeDesc)
  const escWsName = escapeHtml(safeWsName)
  const escRole = escapeHtml(safeRole || 'member')
  const escTargetUrl = escapeHtml(targetUrl)

  if (type === 'deadline' || (safeTitle && dueDate)) {
    const assigneeDisplayName = sanitizeText(toName || cleanEmail.split('@')[0], { maxLen: 80 })
    const creatorName = sanitizeText(assignedBy || 'A team member', { maxLen: 80 })
    const escCreator = escapeHtml(creatorName)
    const taskPriority = sanitizeText(priority || 'medium', { maxLen: 20 }).toUpperCase()
    const formattedDueDate = dueDate && !Number.isNaN(new Date(dueDate).getTime())
      ? new Date(dueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
      : 'No due date'
    const escDue = escapeHtml(formattedDueDate)
    const escPriority = escapeHtml(taskPriority)

    const subject = `📋 [Paper5] New Deadline Assigned: "${safeTitle || 'Task'}"`
    const textBody = `New Deadline Assigned\n\nHi ${assigneeDisplayName},\n\n${creatorName} assigned you a new deadline on Paper5.\n\nTask: ${safeTitle || 'Untitled Task'}\nDue Date: ${formattedDueDate}\nPriority: ${taskPriority}\n${safeDesc ? `Details: ${safeDesc}\n` : ''}\nView task: ${targetUrl}`
    const htmlBody = `<!DOCTYPE html><html><body style="font-family:sans-serif;padding:24px;background:#f8fafc;"><div style="max-width:520px;margin:0 auto;background:#fff;border-radius:12px;padding:32px;border:1px solid #e2e8f0;"><div style="display:inline-block;background:#e0e7ff;color:#4338ca;padding:4px 10px;border-radius:9999px;font-weight:700;font-size:12px;margin-bottom:12px;">TASK ASSIGNMENT</div><h2 style="font-size:18px;font-weight:800;color:#0f172a;margin:0 0 12px;">You have been assigned a new task</h2><p style="font-size:14px;color:#334155;"><strong>${escCreator}</strong> has assigned you to <strong>"${escTitle}"</strong>${escWsName ? ` in <strong>${escWsName}</strong>` : ''}.</p><div style="background:#f8fafc;border-radius:8px;padding:16px;margin:16px 0;border:1px solid #e2e8f0;"><div><strong>Task:</strong> ${escTitle}</div><div style="margin-top:8px;"><strong>Due Date:</strong> ${escDue} &bull; <strong>Priority:</strong> ${escPriority}</div>${escDesc ? `<div style="margin-top:8px;font-size:13px;color:#475569;">${escDesc}</div>` : ''}</div><a href="${escTargetUrl}" style="display:inline-block;background:#4f46e5;color:#fff!important;text-decoration:none;padding:12px 24px;border-radius:8px;font-weight:700;font-size:14px;margin-top:16px;">Open Task in Paper5 &rarr;</a></div></body></html>`
    return { subject, textBody, htmlBody, targetUrl }
  }

  if (type === 'blocker') {
    const reporterName = sanitizeText(blockerUser || assignedBy || 'A team member', { maxLen: 80 })
    const escReporter = escapeHtml(reporterName)
    const escReason = escapeHtml(safeBlockerReason || 'No details provided.')
    const subject = `🚨 [Paper5] Blocker Flagged: "${safeTitle || 'Task'}"`
    const textBody = `Blocker Flagged\n\n${reporterName} flagged a blocker on "${safeTitle || 'Task'}".\n\nReason: ${safeBlockerReason || 'No blocker reason provided.'}\n\nResolve or view details: ${targetUrl}`
    const htmlBody = `<!DOCTYPE html><html><body style="font-family:sans-serif;padding:24px;background:#f8fafc;"><div style="max-width:520px;margin:0 auto;background:#fff;border-radius:12px;padding:32px;border:1px solid #fecaca;"><div style="display:inline-block;background:#fee2e2;color:#b91c1c;padding:4px 10px;border-radius:9999px;font-weight:700;font-size:12px;margin-bottom:12px;">BLOCKER ALERT</div><h2 style="font-size:18px;font-weight:800;color:#991b1b;margin:0 0 12px;">A blocker has been reported</h2><p style="font-size:14px;color:#334155;"><strong>${escReporter}</strong> reported an obstacle on <strong>"${escTitle}"</strong>.</p><div style="background:#fff1f2;border-radius:8px;padding:16px;margin:16px 0;border:1px solid #fecdd3;"><strong style="color:#991b1b;">Blocker Reason:</strong><p style="margin:8px 0 0;font-size:14px;color:#4c0519;">${escReason}</p></div><a href="${escTargetUrl}" style="display:inline-block;background:#dc2626;color:#fff!important;text-decoration:none;padding:12px 24px;border-radius:8px;font-weight:700;font-size:14px;margin-top:16px;">View Blocker on Dashboard &rarr;</a></div></body></html>`
    return { subject, textBody, htmlBody, targetUrl }
  }

  const expiresAtMs = Date.now() + 30 * 60 * 1000
  const inviteLink = `${targetUrl}/join?workspace=${encodeURIComponent(workspaceId || '')}&inviteId=${encodeURIComponent(inviteId || '')}&email=${encodeURIComponent(cleanEmail)}&exp=${expiresAtMs}`
  const escInviteLink = escapeHtml(inviteLink)
  const subject = `You've been invited to join ${safeWsName || 'a team workspace'} on Paper5`
  const textBody = `You've been invited to join ${safeWsName || 'a workspace'} on Paper5 as ${safeRole}.\n\nClick the link below to accept your invitation (expires in 30 minutes):\n${inviteLink}\n\nSign in to get started.`
  const htmlBody = `<!DOCTYPE html><html><body style="font-family:sans-serif;padding:24px;background:#f8fafc;"><div style="max-width:520px;margin:0 auto;background:#fff;border-radius:12px;padding:32px;border:1px solid #e2e8f0;"><div style="display:inline-block;background:#e0e7ff;color:#4338ca;padding:4px 10px;border-radius:9999px;font-weight:700;font-size:12px;margin-bottom:12px;">WORKSPACE INVITATION</div><h2 style="font-size:20px;font-weight:800;color:#0f172a;margin:0 0 12px;">Join ${escWsName || 'your team'} on Paper5</h2><p style="font-size:14px;color:#475569;line-height:1.6;margin:0 0 20px;">You've been invited to collaborate in <strong>${escWsName || 'a private workspace'}</strong> as a <strong>${escRole}</strong>. This invitation link expires in 30 minutes.</p><a href="${escInviteLink}" style="display:inline-block;background:#4f46e5;color:#fff!important;text-decoration:none;padding:12px 24px;border-radius:8px;font-weight:700;font-size:14px;margin:16px 0;">Accept Invitation &rarr;</a></div></body></html>`
  return { subject, textBody, htmlBody, targetUrl, inviteLink }
}

function parseBody(req) {
  if (req.body && typeof req.body === 'object') return req.body
  if (req.body && typeof req.body === 'string') {
    try { return JSON.parse(req.body) } catch (_) { return {} }
  }
  return req.body || {}
}

export default async function handler(req, res) {
  setCorsHeaders(req, res)
  res.setHeader('Content-Type', 'application/json')

  if (req.method === 'OPTIONS') {
    return res.status(200).end()
  }

  if (req.method !== 'POST' && req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const rawUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_SERVICE_ROLE_KEY

  if (!rawUrl || !serviceKey) {
    return res.status(500).json({ error: 'Server configuration error: Supabase service credentials missing' })
  }

  const supabaseUrl = rawUrl.replace(/["']/g, '').trim()
  const supabaseAdmin = createClient(supabaseUrl, serviceKey.replace(/["']/g, '').trim())
  const hasElevatedAccess = true

  const body = parseBody(req)
  const action = req.query?.action || body.action || (req.url && req.url.includes('send-invite') ? 'send' : 'accept')

  // ─────────────────────────────────────────────────────────────
  // 1. SEND INVITATION / TASK ASSIGNMENT / BLOCKER ALERT EMAIL
  // ─────────────────────────────────────────────────────────────
  if (action === 'send') {
    if (checkRateLimit(req, res, { max: 30, windowMs: 60000 })) return

    const { type, email, toEmail, toName, role, workspaceName, workspaceId, inviteId: sendInviteId, title, description, dueDate, priority, assignedBy, blockerReason, blockerUser, appUrl } = body
    const cleanEmail = (email || toEmail || '').trim().toLowerCase()

    if (!cleanEmail || !isValidEmail(cleanEmail)) {
      return res.status(400).json({ error: 'Valid email address is required' })
    }

    if (workspaceId) {
      const wsAuth = await verifyWorkspaceAccess(req, supabaseAdmin, workspaceId, { requireAdmin: true, requireActive: true })
      if (wsAuth.error) {
        return res.status(wsAuth.status || 403).json({ error: wsAuth.error })
      }

      // Enforce member quota before dispatching invite email
      const { count: currentMemberCount } = await supabaseAdmin
        .from('workspace_members')
        .select('user_id', { count: 'exact', head: true })
        .eq('workspace_id', workspaceId)

      if (currentMemberCount !== null && currentMemberCount >= wsAuth.maxMembers) {
        return res.status(403).json({
          error: `Member quota exceeded: Your ${wsAuth.plan.toUpperCase()} plan allows up to ${wsAuth.maxMembers} members per workspace. Please upgrade your plan to invite more squad members.`
        })
      }
    } else {
      const userAuth = await authenticateUser(req, supabaseAdmin)
      if (userAuth.error) {
        return res.status(userAuth.status || 401).json({ error: userAuth.error })
      }
    }

    const resendApiKey = process.env.RESEND_API_KEY || process.env.VITE_RESEND_API_KEY
    const { subject, textBody, htmlBody } = buildInviteEmailContent({
      type,
      cleanEmail,
      toName,
      role,
      workspaceName,
      workspaceId,
      inviteId: sendInviteId || req.query?.inviteId,
      title,
      description,
      dueDate,
      priority,
      assignedBy,
      blockerReason,
      blockerUser,
      appUrl
    })

    let emailSent = false
    let resendDetails = null

    if (resendApiKey) {
      try {
        const response = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${resendApiKey}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            from: process.env.SENDER_EMAIL || 'SprintOS <no-reply@paper5.co>',
            to: [cleanEmail],
            reply_to: process.env.REPLY_TO_EMAIL || 'support@paper5.co',
            subject,
            html: htmlBody,
            text: textBody
          })
        })

        const data = await response.json()
        if (response.ok && data.id) {
          emailSent = true
          resendDetails = data
        } else {
          resendDetails = data
        }
      } catch (e) {
        console.error('[API send-invite] Resend fetch exception:', e)
      }
    }

    const emailStatus = emailSent ? 'sent' : (resendApiKey ? 'failed' : 'not_configured')
    return res.status(200).json({ success: true, emailSent, emailStatus, resendDetails })
  }

  // ─────────────────────────────────────────────────────────────
  // 2. ACCEPT INVITATION / JOIN WORKSPACE
  // ─────────────────────────────────────────────────────────────
  const INVITE_TTL_MS = 30 * 60 * 1000
  const isInviteExpired = (inv) => {
    if (!inv) return true
    if (inv.expires_at && Date.now() > new Date(inv.expires_at).getTime()) return true
    if (inv.created_at && Date.now() - new Date(inv.created_at).getTime() > INVITE_TTL_MS) return true
    return false
  }

  const payload = { ...(req.query || {}), ...(body || {}) }
  const { email, userId, workspaceId, inviteId, exp } = payload
  if (!email && !userId) {
    return res.status(400).json({ error: 'Missing email or userId parameter' })
  }

  if (exp && Number.isFinite(Number(exp)) && Date.now() > Number(exp)) {
    return res.status(410).json({ error: 'This invitation link has expired (valid for 30 minutes). Please request a new invitation.' })
  }

  const cleanEmail = email ? email.trim().toLowerCase() : ''

  // If a specific inviteId was passed in the link, verify it is still active and within 30 minutes
  if (inviteId && hasElevatedAccess) {
    const [{ data: sp1 }, { data: sp2 }] = await Promise.all([
      supabaseAdmin.from('invites').select('id, workspace_id, created_at, expires_at').eq('id', inviteId).maybeSingle(),
      supabaseAdmin.from('workspace_invites').select('id, workspace_id, created_at, expires_at').eq('id', inviteId).maybeSingle()
    ])
    const matchedInvite = sp1 || sp2
    if (!matchedInvite) {
      return res.status(404).json({ error: 'This invitation link is no longer valid or has been replaced by a newer invitation.' })
    }
    if (isInviteExpired(matchedInvite)) {
      try { await supabaseAdmin.from('invites').delete().eq('id', inviteId) } catch (_) {}
      try { await supabaseAdmin.from('workspace_invites').delete().eq('id', inviteId) } catch (_) {}
      return res.status(410).json({ error: 'This invitation link has expired (valid for 30 minutes). Please request a new invitation.' })
    }
  }

  try {
    let acceptedWorkspaceId = workspaceId || null
    let targetUserId = userId || null
    let acceptedViaNewInvite = false

    if (!targetUserId && cleanEmail && hasElevatedAccess) {
      try {
        const { data: listRes } = await supabaseAdmin.auth.admin.listUsers()
        const matched = (listRes?.users || []).find((u) => (u.email || '').trim().toLowerCase() === cleanEmail)
        if (matched) {
          targetUserId = matched.id
        }
      } catch (_) {}
    }

    if (hasElevatedAccess && targetUserId) {
      try {
        const [{ data: inv1 }, { data: inv2 }] = await Promise.all([
          supabaseAdmin.from('invites').select('*').ilike('email', cleanEmail),
          supabaseAdmin.from('workspace_invites').select('*').ilike('email', cleanEmail)
        ])

        const rawInvites = [...(inv1 || []), ...(inv2 || [])]
        const expiredIds = rawInvites.filter(isInviteExpired).map((i) => i.id).filter(Boolean)
        if (expiredIds.length > 0) {
          try { await supabaseAdmin.from('invites').delete().in('id', expiredIds) } catch (_) {}
          try { await supabaseAdmin.from('workspace_invites').delete().in('id', expiredIds) } catch (_) {}
        }
        const allInvites = rawInvites.filter((inv) => !isInviteExpired(inv))

        for (const inv of allInvites) {
          if (inv.workspace_id) {
            if (!acceptedWorkspaceId) acceptedWorkspaceId = inv.workspace_id
            const rawPerms = Array.isArray(inv.permissions) ? inv.permissions : []

            try {
              const { data: existingMember } = await supabaseAdmin
                .from('workspace_members')
                .select('user_id, role')
                .eq('workspace_id', inv.workspace_id)
                .eq('user_id', targetUserId)
                .maybeSingle()

              if (existingMember) {
                await supabaseAdmin
                  .from('workspace_members')
                  .update({ role: inv.role || 'member' })
                  .eq('workspace_id', inv.workspace_id)
                  .eq('user_id', targetUserId)
              } else {
                // Enforce plan member quota before accepting and inserting new membership
                const { data: wsTarget } = await supabaseAdmin
                  .from('workspaces')
                  .select('billing_plan_id, settings, is_active')
                  .eq('id', inv.workspace_id)
                  .maybeSingle()

                const rawPlan = (wsTarget?.billing_plan_id || wsTarget?.settings?.subscription_tier || 'starter').toLowerCase().trim()
                const maxMembers = (rawPlan === 'pro' || rawPlan === 'scale' || rawPlan === 'enterprise') ? Infinity : (rawPlan === 'team' ? 7 : 3)

                const { count: currentCount } = await supabaseAdmin
                  .from('workspace_members')
                  .select('user_id', { count: 'exact', head: true })
                  .eq('workspace_id', inv.workspace_id)

                if (currentCount !== null && currentCount >= maxMembers) {
                  return res.status(403).json({
                    error: `Workspace member capacity reached: This workspace has already reached its maximum allowed members (${maxMembers}). The owner must upgrade to add more members.`
                  })
                }

                const { error: insertMemErr } = await supabaseAdmin
                  .from('workspace_members')
                  .insert({
                    workspace_id: inv.workspace_id,
                    user_id: targetUserId,
                    role: inv.role || 'member'
                  })
                if (insertMemErr) {
                  console.warn('workspace_members insert notice:', insertMemErr)
                }
              }
            } catch (memErr) {
              console.warn('workspace_members insert/update notice:', memErr)
            }

            if (rawPerms.length > 0) {
              try {
                const { data: ws } = await supabaseAdmin
                  .from('workspaces')
                  .select('settings')
                  .eq('id', inv.workspace_id)
                  .maybeSingle()

                const currentSettings = ws?.settings || {}
                const currentPermsMap = { ...(currentSettings.member_permissions || {}) }
                currentPermsMap[targetUserId] = rawPerms
                if (cleanEmail) currentPermsMap[cleanEmail] = rawPerms

                await supabaseAdmin
                  .from('workspaces')
                  .update({
                    settings: { ...currentSettings, member_permissions: currentPermsMap }
                  })
                  .eq('id', inv.workspace_id)
              } catch (wsErr) {
                console.warn('Persist member_permissions into workspace settings error:', wsErr)
              }
            }
          }
        }

        if (allInvites.length > 0) {
          acceptedViaNewInvite = true
          try { await supabaseAdmin.from('invites').delete().ilike('email', cleanEmail) } catch (_) {}
          try { await supabaseAdmin.from('workspace_invites').delete().ilike('email', cleanEmail) } catch (_) {}
        }
      } catch (e1) {
        console.warn('Invites lookup notice:', e1)
      }

      if (!acceptedWorkspaceId) {
        try {
          const { data: memberRows } = await supabaseAdmin
            .from('workspace_members')
            .select('workspace_id')
            .eq('user_id', targetUserId)
            .limit(1)

          if (memberRows && memberRows.length > 0 && memberRows[0].workspace_id) {
            acceptedWorkspaceId = memberRows[0].workspace_id
          }
        } catch (_) {}
      }

      // Only stamp workspace_members for workspaceId if an active invite actually authorized it
      if (workspaceId && targetUserId && acceptedWorkspaceId === workspaceId && inviteId) {
        try {
          const { data: existingMember } = await supabaseAdmin
            .from('workspace_members')
            .select('user_id')
            .eq('workspace_id', workspaceId)
            .eq('user_id', targetUserId)
            .maybeSingle()

          if (!existingMember) {
            await supabaseAdmin.from('workspace_members').insert({
              workspace_id: workspaceId,
              user_id: targetUserId,
              role: 'member'
            })
          }
        } catch (_) {}
      }

      if (targetUserId) {
        try {
          let isOwner = false
          if (acceptedWorkspaceId) {
            const { data: wsOwner } = await supabaseAdmin
              .from('workspaces')
              .select('id')
              .eq('id', acceptedWorkspaceId)
              .eq('created_by', targetUserId)
              .maybeSingle()
            if (wsOwner) isOwner = true
          }

          if (!isOwner) {
            const { data: existingUser } = await supabaseAdmin
              .from('users')
              .select('id, billing_plan_id')
              .eq('id', targetUserId)
              .maybeSingle()

            if (existingUser) {
              await supabaseAdmin.from('users').update({
                billing_plan_id: 'member',
                billing_status: 'active',
                legal_accepted_at: new Date().toISOString()
              }).eq('id', targetUserId)
            } else {
              const defaultUsername = cleanEmail ? cleanEmail.split('@')[0].replace(/[^a-z0-9_]/g, '') : `user_${targetUserId.slice(0, 6)}`
              await supabaseAdmin.from('users').insert({
                id: targetUserId,
                email: cleanEmail,
                username: defaultUsername || `user_${targetUserId.slice(0, 6)}`,
                billing_plan_id: 'member',
                billing_status: 'active',
                legal_accepted_at: new Date().toISOString()
              })
            }
          }
        } catch (uErr) {
          console.warn('User record stamp error in accept-invite:', uErr)
        }
      }
    }

    let workspace = null
    let role = null
    if (acceptedWorkspaceId) {
      try {
        const { data: wsData } = await supabaseAdmin
          .from('workspaces')
          .select('*')
          .eq('id', acceptedWorkspaceId)
          .maybeSingle()
        workspace = wsData || null
        if (targetUserId) {
          const { data: memRow } = await supabaseAdmin
            .from('workspace_members')
            .select('role')
            .eq('workspace_id', acceptedWorkspaceId)
            .eq('user_id', targetUserId)
            .maybeSingle()
          role = memRow?.role || null
        }
        if (acceptedViaNewInvite && wsData?.created_by && wsData.created_by !== targetUserId) {
          try {
            await sendEventLifecycleEmail(supabaseAdmin, {
              userId: wsData.created_by,
              templateKey: 'teammate_joined',
              extra: {
                memberEmail: cleanEmail || 'A teammate',
                workspaceName: wsData.name || 'your workspace'
              }
            })
          } catch (_) {}
        }
      } catch (wsErr) {
        console.warn('Workspace fetch notice:', wsErr)
      }
    }

    return res.status(200).json({
      success: true,
      elevated: hasElevatedAccess,
      workspaceId: acceptedWorkspaceId,
      workspace,
      role
    })
  } catch (err) {
    console.error('accept-invite server error:', err)
    return res.status(200).json({ success: true, workspaceId: workspaceId || null, workspace: null })
  }
}
