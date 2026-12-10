import { createClient } from '@supabase/supabase-js'
import crypto from 'crypto'

const TOTAL_STEPS = 7
const MIN_GAP_BETWEEN_EMAILS_MS = 20 * 60 * 60 * 1000
const TEST_EMAIL_RE = /(@paper5\.co$|@paper5\.test$|@example\.com$|\+loadtest|loadtest)/i

async function getExcludedOnboardingTargets(supabaseAdmin) {
  const excludedEmails = new Set()
  const excludedUserIds = new Set()

  const envLists = [
    process.env.ONBOARDING_EXCLUDED_EMAILS || '',
    process.env.OWNER_CONSOLE_ADMIN_EMAILS || ''
  ]
  for (const raw of envLists) {
    for (const item of raw.split(',')) {
      const clean = item.trim().toLowerCase()
      if (clean) excludedEmails.add(clean)
    }
  }

  try {
    const { data } = await supabaseAdmin.from('platform_admins').select('user_id, email')
    for (const row of data || []) {
      if (row?.email) excludedEmails.add(String(row.email).trim().toLowerCase())
      if (row?.user_id) excludedUserIds.add(String(row.user_id).trim())
    }
  } catch (_) {}

  return { excludedEmails, excludedUserIds }
}

export function isOnboardingEligibleUser(user, { excludedEmails = new Set(), excludedUserIds = new Set() } = {}) {
  if (!user?.id || !user?.email) return false
  if (user.onboarding_unsubscribed || user.billing_status === 'suspended') return false
  const cleanEmail = String(user.email).trim().toLowerCase()
  if (TEST_EMAIL_RE.test(cleanEmail)) return false
  if (excludedEmails.has(cleanEmail) || excludedUserIds.has(String(user.id).trim())) return false
  return true
}

export function escapeHtml(value) {
  if (value === null || value === undefined) return ''
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function getSupabaseAdmin() {
  const supabaseUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').replace(/["']/g, '').trim()
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_SERVICE_ROLE_KEY || '').replace(/["']/g, '').trim()
  if (!supabaseUrl || !serviceKey) return null
  return createClient(supabaseUrl, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false }
  })
}

function getUnsubscribeSecret() {
  return (
    process.env.ONBOARDING_UNSUBSCRIBE_SECRET ||
    process.env.CRON_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.VITE_SUPABASE_SERVICE_ROLE_KEY ||
    ''
  ).trim()
}

export function signUnsubscribeToken(userId, secret = getUnsubscribeSecret()) {
  if (!userId || !secret) return ''
  return crypto
    .createHmac('sha256', secret)
    .update(`paper5-onboarding-unsub:${String(userId)}`)
    .digest('hex')
}

export function verifyUnsubscribeToken(userId, sig, secret = getUnsubscribeSecret()) {
  if (!userId || !sig || !secret) return false
  const expected = signUnsubscribeToken(userId, secret)
  const a = Buffer.from(String(sig), 'utf8')
  const b = Buffer.from(expected, 'utf8')
  return a.length === b.length && crypto.timingSafeEqual(a, b)
}

function getAppBaseUrl() {
  const raw = (process.env.VITE_APP_SITE_URL || 'https://app.paper5.co').trim().replace(/\/+$/, '')
  return raw.startsWith('http') ? raw : 'https://app.paper5.co'
}

export function resolveFirstName(user = {}) {
  const raw = String(user.full_name || user.username || (user.email ? user.email.split('@')[0] : '') || '')
    .replace(/[._-]+/g, ' ')
    .trim()
  if (!raw) return 'there'
  const first = raw.split(/\s+/)[0]
  return first.charAt(0).toUpperCase() + first.slice(1)
}

function buildStepIndicatorHtml(activeStep) {
  const cells = []
  for (let i = 1; i <= TOTAL_STEPS; i += 1) {
    const isCurrent = i === activeStep
    const isCompleted = i < activeStep
    const bg = isCurrent ? '#4f46e5' : isCompleted ? '#0f172a' : '#f1f5f9'
    const color = isCurrent || isCompleted ? '#ffffff' : '#94a3b8'
    const border = isCurrent ? '#4f46e5' : isCompleted ? '#0f172a' : '#e2e8f0'
    cells.push(
      `<td style="padding-right:6px;">
        <div style="width:26px;height:26px;line-height:26px;text-align:center;border-radius:6px;background:${bg};color:${color};border:1px solid ${border};font-size:12px;font-weight:700;">${i}</div>
      </td>`
    )
  }
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 24px;"><tr>${cells.join('')}</tr></table>`
}

function buildFeatureCard(title, body) {
  return `
    <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:14px 16px;margin:0 0 10px;">
      <div style="font-size:14px;font-weight:700;color:#0f172a;margin:0 0 4px;">${escapeHtml(title)}</div>
      <div style="font-size:13.5px;line-height:1.55;color:#475569;margin:0;">${escapeHtml(body)}</div>
    </div>
  `
}

export const ONBOARDING_STEPS = [
  {
    step: 1,
    minAgeDays: 0,
    subject: 'Welcome to Paper5 — set up your first sprint in 2 minutes',
    headline: 'Your zero-input sprint workspace is ready',
    ctaLabel: 'Open your workspace',
    ctaPath: '/workspace',
    buildBody: ({ firstName }) => ({
      intro: `Welcome aboard! Most dev agencies spend hours every week dragging tickets across bloated boards and writing status updates. Paper5 replaces that with automated sprint visibility.`,
      cards: [
        {
          title: '1. Create your workspace & pick a workflow',
          body: 'Choose Kanban, Scrum, or any of our 8 agile workflows in under 30 seconds.'
        },
        {
          title: '2. Add 2–3 deliverables with single owners',
          body: 'Every deliverable has one clear owner so nothing stalls between multiple assignees.'
        },
        {
          title: '3. Watch Friday reports write themselves',
          body: 'Shipped work rolls up automatically into a clean, shareable client sprint report.'
        }
      ],
      closing: `Click below to launch your workspace—or reply directly to this email if you want help importing your current sprint, ${firstName}.`
    })
  },
  {
    step: 2,
    minAgeDays: 1,
    subject: 'Stop chasing developers for ticket updates (GitHub PR Auto-Sync)',
    headline: 'Let pull requests move your sprint board',
    ctaLabel: 'Connect GitHub PR Sync',
    ctaPath: '/workspace',
    shouldSkip: (ctx) => (ctx.hasGithub ? 'github_already_connected' : null),
    buildBody: () => ({
      intro: `Your developers already live in GitHub. With Paper5 PR Auto-Sync, deliverables update automatically as pull requests open, enter review, and merge—zero manual ticket dragging.`,
      cards: [
        {
          title: 'PR opened → In Progress',
          body: 'Linking a branch or PR moves the deliverable out of Todo without anyone touching a board.'
        },
        {
          title: 'Review requested → In Review',
          body: 'Leads immediately see which PRs are waiting on code review before deadlines slip.'
        },
        {
          title: 'PR merged → Shipped',
          body: 'Merged work flows straight into your Friday Shipped Digest and client report.'
        }
      ],
      closing: 'Takes about 60 seconds in Workspace Settings → Integrations.'
    })
  },
  {
    step: 3,
    minAgeDays: 3,
    subject: 'Invite your team — everyone sees live sprint progress',
    headline: 'Invite your team',
    ctaLabel: 'Invite teammates',
    ctaPath: '/workspace',
    shouldSkip: (ctx) => (ctx.hasTeamMembersOrInvites ? 'team_already_invited' : null),
    buildBody: () => ({
      intro: `The fastest-shipping dev agencies share one thing: everyone has direct visibility into sprint progress. No status meetings, no "can you send me an update?" pings.`,
      cards: [
        {
          title: 'Developers',
          body: 'See their owned deliverables and active PRs in one clean queue—without bloated Jira forms.'
        },
        {
          title: 'Tech leads',
          body: 'Spot stalled PRs, review bottlenecks, and sprint completion across every project.'
        },
        {
          title: 'Account & project managers',
          body: 'Share live, read-only client sprint reports without interrupting engineers.'
        }
      ],
      closing: 'Each teammate gets their own account with a single email invite. Takes 10 seconds.'
    })
  },
  {
    step: 4,
    minAgeDays: 5,
    subject: 'Catch stalled PRs (>48h) before Friday hits',
    headline: 'Spot silent blockers automatically',
    ctaLabel: 'Enable Slack / Discord alerts',
    ctaPath: '/workspace',
    shouldSkip: (ctx) => (ctx.hasNotificationChannel ? 'alerts_already_configured' : null),
    buildBody: () => ({
      intro: `Most sprint misses don't happen on Friday—they happen quietly on Tuesday when a PR sits in review for 48+ hours and nobody notices.`,
      cards: [
        {
          title: '48-hour stalled-PR detection',
          body: 'Paper5 flags deliverables and pull requests idle for over 48 hours automatically.'
        },
        {
          title: 'Instant Slack & Discord pings',
          body: 'Route blocker alerts and Friday digests straight into the channel your team already checks.'
        }
      ],
      closing: 'Paste a Slack or Discord webhook in Integrations to turn on automated alerts.'
    })
  },
  {
    step: 5,
    minAgeDays: 7,
    subject: 'Skip the Friday status call with Client Sprint Reports',
    headline: 'Share your first live Client Report',
    ctaLabel: 'Generate client report link',
    ctaPath: '/workspace',
    shouldSkip: (ctx) => (ctx.hasReportToken ? 'report_already_shared' : null),
    buildBody: () => ({
      intro: `Clients love transparency, but writing weekly summary emails eats up your Friday afternoon. Paper5 generates a read-only, tokenized sprint report you can send in one click.`,
      cards: [
        {
          title: 'What shipped this sprint',
          body: 'Clean list of completed deliverables, owners, and completion percentage.'
        },
        {
          title: 'Zero client login required',
          body: 'Clients open a secure read-only link—they never see internal blocker notes or raw code.'
        }
      ],
      closing: 'Open any workspace and click "Share Report" to copy your live client link.'
    })
  },
  {
    step: 6,
    minAgeDays: 10,
    subject: 'Protect your sprint commitments with Locked Scope',
    headline: 'Stop mid-sprint scope creep',
    ctaLabel: 'Review sprint settings',
    ctaPath: '/workspace',
    buildBody: () => ({
      intro: `When new "quick requests" sneak into an active sprint mid-week, original commitments slip. Paper5 helps you keep weekly promises intact.`,
      cards: [
        {
          title: 'Locked Sprint Scope',
          body: 'Lock your active sprint once kickoff finishes so extra work is tracked separately instead of quietly derailing velocity.'
        },
        {
          title: '8 Agile Workflows ready when you scale',
          body: 'Switch seamlessly across Kanban, Scrum, XP, Lean, Scrumban, Stage-Gate, Crystal, and FDD as your team grows.'
        }
      ],
      closing: 'Open your active sprint header to toggle scope protection anytime.'
    })
  },
  {
    step: 7,
    minAgeDays: 14,
    subject: 'Quick check-in — how is your first sprint on Paper5?',
    headline: 'Quick check-in from the founder',
    ctaLabel: 'Open Paper5',
    ctaPath: '/workspace',
    buildBody: ({ firstName }) => ({
      intro: `It's been two weeks since you created your Paper5 account, and I wanted to check in personally.`,
      cards: [
        {
          title: 'Hit reply if anything feels clunky',
          body: `Did you get your team or GitHub repo connected smoothly? If anything slowed you down—even something small—just reply to this email. I read every message.`
        }
      ],
      closing: `Thanks for giving Paper5 a spin, ${firstName}.`
    })
  }
]

export function renderOnboardingEmail({ user, stepConfig, appBaseUrl = getAppBaseUrl(), unsubscribeUrl }) {
  const firstName = resolveFirstName(user)
  const founderSignoff = (process.env.ONBOARDING_FOUNDER_NAME || 'Team Paper5').trim()
  const content = stepConfig.buildBody({ firstName, user })
  const ctaUrl = `${appBaseUrl}${stepConfig.ctaPath || '/workspace'}`

  const cardsHtml = (content.cards || []).map((c) => buildFeatureCard(c.title, c.body)).join('')
  const stepPillsHtml = buildStepIndicatorHtml(stepConfig.step)

  const html = `<!DOCTYPE html>
<html>
  <body style="margin:0;padding:24px 16px;background:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
    <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:14px;padding:32px;">
      <div style="font-size:18px;font-weight:800;letter-spacing:-0.02em;color:#0f172a;margin:0 0 18px;">Paper5</div>
      <div style="font-size:11px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#64748b;margin:0 0 10px;">ONBOARDING</div>
      ${stepPillsHtml}
      <h1 style="font-size:24px;line-height:1.25;font-weight:800;color:#0f172a;margin:0 0 14px;">${escapeHtml(stepConfig.headline)}</h1>
      <p style="font-size:15px;line-height:1.6;color:#334155;margin:0 0 14px;">Hey ${escapeHtml(firstName)},</p>
      <p style="font-size:15px;line-height:1.6;color:#334155;margin:0 0 20px;">${escapeHtml(content.intro)}</p>
      ${cardsHtml}
      <p style="font-size:14.5px;line-height:1.6;color:#334155;margin:18px 0 22px;">${escapeHtml(content.closing)}</p>
      <div style="margin:0 0 24px;">
        <a href="${escapeHtml(ctaUrl)}" style="display:inline-block;background:#0f172a;color:#ffffff!important;text-decoration:none;padding:12px 22px;border-radius:9px;font-size:14px;font-weight:700;">${escapeHtml(stepConfig.ctaLabel)} &rarr;</a>
      </div>
      <p style="font-size:14px;color:#475569;margin:0;">&mdash; ${escapeHtml(founderSignoff)}</p>
      <hr style="border:none;border-top:1px solid #e2e8f0;margin:26px 0 16px;" />
      <p style="font-size:12px;line-height:1.5;color:#94a3b8;margin:0;">
        You're receiving this onboarding guide because you signed up for Paper5.
        ${unsubscribeUrl ? `<a href="${escapeHtml(unsubscribeUrl)}" style="color:#64748b;text-decoration:underline;">Unsubscribe from onboarding emails</a>.` : ''}
      </p>
    </div>
  </body>
</html>`

  const cardsText = (content.cards || []).map((c) => `- ${c.title}: ${c.body}`).join('\n')
  const text = [
    `Paper5 — Onboarding (${stepConfig.step}/${TOTAL_STEPS})`,
    stepConfig.headline,
    '',
    `Hey ${firstName},`,
    '',
    content.intro,
    '',
    cardsText,
    '',
    content.closing,
    '',
    `${stepConfig.ctaLabel}: ${ctaUrl}`,
    '',
    `— ${founderSignoff}`,
    unsubscribeUrl ? `\nUnsubscribe from onboarding emails: ${unsubscribeUrl}` : ''
  ]
    .filter((line) => line !== undefined)
    .join('\n')

  return { subject: stepConfig.subject, html, text }
}

async function dispatchResendOnboardingEmail({ user, stepConfig, unsubscribeUrl }) {
  const resendApiKey = (process.env.RESEND_API_KEY || process.env.VITE_RESEND_API_KEY || '').trim()
  if (!resendApiKey) {
    return { sent: false, error: 'RESEND_API_KEY not configured' }
  }

  const fromEmail = (
    process.env.ONBOARDING_FROM_EMAIL ||
    process.env.RESEND_FROM_EMAIL ||
    process.env.SENDER_EMAIL ||
    'Paper5 <hello@paper5.co>'
  ).trim()
  const replyTo = (
    process.env.ONBOARDING_REPLY_TO ||
    process.env.REPLY_TO_EMAIL ||
    'support@paper5.co'
  ).trim()

  const { subject, html, text } = renderOnboardingEmail({ user, stepConfig, unsubscribeUrl })
  const headers = {}
  if (unsubscribeUrl) {
    headers['List-Unsubscribe'] = `<${unsubscribeUrl}>`
    headers['List-Unsubscribe-Post'] = 'List-Unsubscribe=One-Click'
  }

  try {
    const resp = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [user.email],
        reply_to: replyTo,
        subject,
        html,
        text,
        headers
      }),
      signal: AbortSignal.timeout(8000)
    })
    const json = await resp.json().catch(() => ({}))
    if (resp.ok && json?.id) {
      return { sent: true, resendId: json.id }
    }
    return { sent: false, error: json?.message || `Resend HTTP ${resp.status}` }
  } catch (err) {
    return { sent: false, error: err?.message || 'Resend request failed' }
  }
}

export function buildUserOnboardingContext({ user, workspaceIds = [], workspaces = [], memberCountsByWs = new Map(), inviteCountsByWs = new Map(), integrationByWs = new Map() }) {
  let hasGithub = false
  let hasTeamMembersOrInvites = false
  let hasNotificationChannel = false
  let hasReportToken = false

  for (const wsId of workspaceIds) {
    const intCfg = integrationByWs.get(wsId)
    if (intCfg?.github_repo) hasGithub = true
    if (intCfg?.slackWebhookUrl) hasNotificationChannel = true
    if ((memberCountsByWs.get(wsId) || 0) > 1 || (inviteCountsByWs.get(wsId) || 0) > 0) {
      hasTeamMembersOrInvites = true
    }
  }

  for (const ws of workspaces) {
    if (ws.settings?.discordWebhookUrl) hasNotificationChannel = true
    if (ws.settings?.report_share_token) hasReportToken = true
  }

  return {
    userId: user.id,
    hasGithub,
    hasTeamMembersOrInvites,
    hasNotificationChannel,
    hasReportToken
  }
}

export function pickNextOnboardingStep({ userCreatedAt, logs = [], userContext, nowMs = Date.now() }) {
  const createdMs = userCreatedAt ? new Date(userCreatedAt).getTime() : nowMs
  const accountAgeDays = Math.max(0, (nowMs - createdMs) / (24 * 60 * 60 * 1000))

  const loggedSteps = new Set(logs.filter((l) => l.status === 'sent' || l.status === 'skipped').map((l) => l.step))
  const lastSentMs = logs
    .filter((l) => l.status === 'sent' && l.sent_at)
    .reduce((max, l) => Math.max(max, new Date(l.sent_at).getTime()), 0)

  if (lastSentMs > 0 && nowMs - lastSentMs < MIN_GAP_BETWEEN_EMAILS_MS) {
    return { action: 'cooldown', skipsToRecord: [] }
  }

  const skipsToRecord = []
  for (const stepCfg of ONBOARDING_STEPS) {
    if (loggedSteps.has(stepCfg.step)) continue
    if (accountAgeDays < stepCfg.minAgeDays) continue

    const skipReason = typeof stepCfg.shouldSkip === 'function' ? stepCfg.shouldSkip(userContext) : null
    if (skipReason) {
      skipsToRecord.push({ step: stepCfg.step, skipReason })
      continue
    }

    return { action: 'send', stepConfig: stepCfg, skipsToRecord }
  }

  return { action: 'none', skipsToRecord }
}

/**
 * Triggers Step 1 (Welcome) immediately when a brand-new user is created via ensure_user.
 * Safe to call without failing the parent request.
 */
export async function sendImmediateWelcomeEmail(supabaseAdmin, user) {
  if (!supabaseAdmin || !user?.id || !user?.email) return { sent: false, reason: 'missing_user' }
  const exclusions = await getExcludedOnboardingTargets(supabaseAdmin)
  if (!isOnboardingEligibleUser(user, exclusions)) {
    return { sent: false, reason: 'ineligible' }
  }

  try {
    const { data: existingLog } = await supabaseAdmin
      .from('onboarding_email_logs')
      .select('id')
      .eq('user_id', user.id)
      .eq('step', 1)
      .maybeSingle()

    if (existingLog) return { sent: false, reason: 'already_logged' }

    const sig = signUnsubscribeToken(user.id)
    const unsubscribeUrl = sig
      ? `${getAppBaseUrl()}/api/unsubscribe-onboarding?uid=${encodeURIComponent(user.id)}&sig=${encodeURIComponent(sig)}`
      : ''

    const stepConfig = ONBOARDING_STEPS[0]
    const result = await dispatchResendOnboardingEmail({ user, stepConfig, unsubscribeUrl })

    await supabaseAdmin.from('onboarding_email_logs').upsert(
      {
        user_id: user.id,
        step: 1,
        status: result.sent ? 'sent' : 'failed',
        skip_reason: result.sent ? null : String(result.error || 'send_failed').slice(0, 200),
        resend_id: result.resendId || null,
        sent_at: new Date().toISOString()
      },
      { onConflict: 'user_id,step' }
    )

    return result
  } catch (err) {
    console.warn('[onboarding welcome warning]', err?.message)
    return { sent: false, error: err?.message }
  }
}

export async function handleCronOnboarding(req, res) {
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

  const body = typeof req.body === 'string' ? (() => { try { return JSON.parse(req.body || '{}') } catch (_) { return {} } })() : (req.body || {})
  const dryRun = req.query?.dryRun === 'true' || body?.dryRun === true

  const { data: users = [], error: usersErr } = await supabaseAdmin
    .from('users')
    .select('id, email, full_name, username, billing_status, onboarding_unsubscribed, created_at')
    .neq('onboarding_unsubscribed', true)
    .order('created_at', { ascending: true })
    .limit(500)

  if (usersErr) {
    return res.status(500).json({ error: usersErr.message })
  }

  const exclusions = await getExcludedOnboardingTargets(supabaseAdmin)
  const eligibleUsers = (users || []).filter((u) => isOnboardingEligibleUser(u, exclusions))
  if (eligibleUsers.length === 0) {
    return res.status(200).json({ ok: true, dryRun, eligible: 0, sent: 0, skipped: 0, details: [] })
  }

  const userIds = eligibleUsers.map((u) => u.id)

  const [{ data: allLogs = [] }, { data: memberships = [] }] = await Promise.all([
    supabaseAdmin.from('onboarding_email_logs').select('user_id, step, status, sent_at').in('user_id', userIds),
    supabaseAdmin.from('workspace_members').select('workspace_id, user_id').in('user_id', userIds)
  ])

  const workspaceIds = [...new Set((memberships || []).map((m) => m.workspace_id).filter(Boolean))]
  let workspaces = []
  let allWsMembers = []
  let allWsInvites = []
  let allIntegrations = []

  if (workspaceIds.length > 0) {
    const [wsRes, memRes, invRes, intRes] = await Promise.all([
      supabaseAdmin.from('workspaces').select('id, settings').in('id', workspaceIds),
      supabaseAdmin.from('workspace_members').select('workspace_id').in('workspace_id', workspaceIds),
      supabaseAdmin.from('invites').select('workspace_id').in('workspace_id', workspaceIds),
      supabaseAdmin.from('integrationConfig').select('workspace_id, github_repo, slackWebhookUrl').in('workspace_id', workspaceIds)
    ])
    workspaces = wsRes.data || []
    allWsMembers = memRes.data || []
    allWsInvites = invRes.data || []
    allIntegrations = intRes.data || []
  }

  const logsByUser = new Map()
  for (const log of allLogs || []) {
    if (!logsByUser.has(log.user_id)) logsByUser.set(log.user_id, [])
    logsByUser.get(log.user_id).push(log)
  }

  const wsIdsByUser = new Map()
  for (const m of memberships || []) {
    if (!wsIdsByUser.has(m.user_id)) wsIdsByUser.set(m.user_id, [])
    wsIdsByUser.get(m.user_id).push(m.workspace_id)
  }

  const wsById = new Map(workspaces.map((w) => [w.id, w]))
  const memberCountsByWs = new Map()
  for (const m of allWsMembers) {
    memberCountsByWs.set(m.workspace_id, (memberCountsByWs.get(m.workspace_id) || 0) + 1)
  }
  const inviteCountsByWs = new Map()
  for (const inv of allWsInvites) {
    inviteCountsByWs.set(inv.workspace_id, (inviteCountsByWs.get(inv.workspace_id) || 0) + 1)
  }
  const integrationByWs = new Map(allIntegrations.map((i) => [i.workspace_id, i]))

  const nowMs = Date.now()
  const appBaseUrl = getAppBaseUrl()
  let sent = 0
  let skipped = 0
  let failed = 0
  const details = []

  for (const user of eligibleUsers) {
    const userWsIds = wsIdsByUser.get(user.id) || []
    const userWorkspaces = userWsIds.map((id) => wsById.get(id)).filter(Boolean)
    const userContext = buildUserOnboardingContext({
      user,
      workspaceIds: userWsIds,
      workspaces: userWorkspaces,
      memberCountsByWs,
      inviteCountsByWs,
      integrationByWs
    })

    const decision = pickNextOnboardingStep({
      userCreatedAt: user.created_at,
      logs: logsByUser.get(user.id) || [],
      userContext,
      nowMs
    })

    if (!dryRun && decision.skipsToRecord.length > 0) {
      await supabaseAdmin.from('onboarding_email_logs').upsert(
        decision.skipsToRecord.map((s) => ({
          user_id: user.id,
          step: s.step,
          status: 'skipped',
          skip_reason: s.skipReason
        })),
        { onConflict: 'user_id,step' }
      )
    }
    skipped += decision.skipsToRecord.length

    if (decision.action !== 'send') {
      details.push({
        email: user.email,
        action: decision.action,
        skippedSteps: decision.skipsToRecord.map((s) => s.step)
      })
      continue
    }

    const stepConfig = decision.stepConfig
    if (dryRun) {
      sent += 1
      details.push({
        email: user.email,
        action: 'would_send',
        step: stepConfig.step,
        subject: stepConfig.subject,
        skippedSteps: decision.skipsToRecord.map((s) => s.step)
      })
      continue
    }

    const sig = signUnsubscribeToken(user.id)
    const unsubscribeUrl = sig
      ? `${appBaseUrl}/api/unsubscribe-onboarding?uid=${encodeURIComponent(user.id)}&sig=${encodeURIComponent(sig)}`
      : ''

    const result = await dispatchResendOnboardingEmail({ user, stepConfig, unsubscribeUrl })
    await supabaseAdmin.from('onboarding_email_logs').upsert(
      {
        user_id: user.id,
        step: stepConfig.step,
        status: result.sent ? 'sent' : 'failed',
        skip_reason: result.sent ? null : String(result.error || 'send_failed').slice(0, 200),
        resend_id: result.resendId || null,
        sent_at: new Date().toISOString()
      },
      { onConflict: 'user_id,step' }
    )

    if (result.sent) sent += 1
    else failed += 1

    details.push({
      email: user.email,
      action: result.sent ? 'sent' : 'failed',
      step: stepConfig.step,
      error: result.error || undefined
    })
  }

  return res.status(200).json({
    ok: true,
    dryRun,
    eligible: eligibleUsers.length,
    sent,
    skipped,
    failed,
    details
  })
}

export async function handleUnsubscribeOnboarding(req, res) {
  const uid = String(req.query?.uid || '').trim()
  const sig = String(req.query?.sig || '').trim()

  if (!verifyUnsubscribeToken(uid, sig)) {
    res.setHeader('Content-Type', 'text/html; charset=utf-8')
    return res.status(400).send(
      '<!DOCTYPE html><html><body style="font-family:sans-serif;padding:48px;text-align:center;color:#0f172a;"><h2>Invalid unsubscribe link</h2><p>This link is invalid or expired. Contact support@paper5.co if you need help.</p></body></html>'
    )
  }

  const supabaseAdmin = getSupabaseAdmin()
  if (!supabaseAdmin) {
    return res.status(500).json({ error: 'Server configuration error.' })
  }

  await supabaseAdmin
    .from('users')
    .update({
      onboarding_unsubscribed: true,
      onboarding_unsubscribed_at: new Date().toISOString()
    })
    .eq('id', uid)

  if (req.method === 'POST') {
    res.setHeader('Content-Type', 'application/json')
    return res.status(200).json({ ok: true, unsubscribed: true })
  }

  res.setHeader('Content-Type', 'text/html; charset=utf-8')
  return res.status(200).send(
    `<!DOCTYPE html><html><body style="margin:0;padding:48px 16px;background:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#0f172a;">
      <div style="max-width:460px;margin:0 auto;background:#fff;border:1px solid #e2e8f0;border-radius:14px;padding:32px;text-align:center;">
        <h2 style="margin:0 0 10px;font-size:20px;">You're unsubscribed</h2>
        <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#475569;">You will no longer receive Paper5 onboarding emails. You'll still receive important workspace invites and account security notices.</p>
        <a href="${escapeHtml(getAppBaseUrl())}/workspace" style="display:inline-block;background:#0f172a;color:#fff;text-decoration:none;padding:10px 18px;border-radius:8px;font-size:13px;font-weight:600;">Back to Paper5</a>
      </div>
    </body></html>`
  )
}
