import { createClient } from '@supabase/supabase-js'
import crypto from 'crypto'
import {
  escapeHtml,
  resolveFirstName,
  LIFECYCLE_EMAIL_TEMPLATES,
  renderLifecycleTemplate,
  getTransactionalReferenceTemplates
} from './_emailTemplates.js'

export { escapeHtml, resolveFirstName }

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

async function dispatchResendPayload({ toEmail, subject, html, text, unsubscribeUrl }) {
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
        to: [toEmail],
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

async function dispatchResendOnboardingEmail({ user, stepConfig, unsubscribeUrl }) {
  const { subject, html, text } = renderOnboardingEmail({ user, stepConfig, unsubscribeUrl })
  return dispatchResendPayload({ toEmail: user.email, subject, html, text, unsubscribeUrl })
}

export function buildUserOnboardingContext({ user, workspaceIds = [], workspaces = [], memberCountsByWs = new Map(), inviteCountsByWs = new Map(), integrationByWs = new Map(), sprintCountsByWs = new Map() }) {
  let hasGithub = false
  let hasTeamMembersOrInvites = false
  let hasNotificationChannel = false
  let hasReportToken = false
  let sprintCount = 0

  for (const wsId of workspaceIds) {
    const intCfg = integrationByWs.get(wsId)
    if (intCfg?.github_repo) hasGithub = true
    if (intCfg?.slackWebhookUrl) hasNotificationChannel = true
    if ((memberCountsByWs.get(wsId) || 0) > 1 || (inviteCountsByWs.get(wsId) || 0) > 0) {
      hasTeamMembersOrInvites = true
    }
    sprintCount += sprintCountsByWs.get(wsId) || 0
  }

  for (const ws of workspaces) {
    if (ws.settings?.discordWebhookUrl) hasNotificationChannel = true
    if (ws.settings?.report_share_token) hasReportToken = true
  }

  return {
    userId: user.id,
    planId: String(user.billing_plan_id || 'starter').toLowerCase(),
    hasGithub,
    hasTeamMembersOrInvites,
    hasNotificationChannel,
    hasReportToken,
    sprintCount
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

export function pickNextLifecycleTemplate({ userCreatedAt, onboardingLogs = [], lifecycleLogs = [], userContext, nowMs = Date.now() }) {
  const nowDate = new Date(nowMs)
  const createdMs = userCreatedAt ? new Date(userCreatedAt).getTime() : nowMs
  const accountAgeDays = Math.max(0, (nowMs - createdMs) / (24 * 60 * 60 * 1000))

  const allSentLogs = [
    ...(onboardingLogs || []).filter((l) => l.status === 'sent' && l.sent_at),
    ...(lifecycleLogs || []).filter((l) => l.status === 'sent' && l.sent_at)
  ]
  const lastSentMs = allSentLogs.reduce((max, l) => Math.max(max, new Date(l.sent_at).getTime()), 0)
  if (lastSentMs > 0 && nowMs - lastSentMs < MIN_GAP_BETWEEN_EMAILS_MS) {
    return null
  }

  const completedKeys = new Set(
    (lifecycleLogs || [])
      .filter((l) => l.status === 'sent' || l.status === 'skipped')
      .map((l) => l.template_key)
  )

  // Prioritize active holiday specials (Christmas Dec 24-26, New Year Dec 31-Jan 2) before regular scheduled drips
  const prioritized = [
    ...LIFECYCLE_EMAIL_TEMPLATES.filter((t) => t.category === 'special'),
    ...LIFECYCLE_EMAIL_TEMPLATES.filter((t) => t.category !== 'special')
  ]

  for (const tpl of prioritized) {
    if (tpl.minAgeDays === null || tpl.minAgeDays === undefined) continue
    if (completedKeys.has(tpl.key)) continue
    if (accountAgeDays < tpl.minAgeDays) continue
    if (typeof tpl.isEligible === 'function' && !tpl.isEligible(userContext, nowDate)) continue
    return tpl
  }

  return null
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

async function loadOnboardingWorkspaceLookups(supabaseAdmin, userIds) {
  if (!userIds || userIds.length === 0) {
    return {
      wsIdsByUser: new Map(),
      wsById: new Map(),
      memberCountsByWs: new Map(),
      inviteCountsByWs: new Map(),
      integrationByWs: new Map()
    }
  }

  const { data: memberships = [] } = await supabaseAdmin
    .from('workspace_members')
    .select('workspace_id, user_id')
    .in('user_id', userIds)

  const workspaceIds = [...new Set((memberships || []).map((m) => m.workspace_id).filter(Boolean))]
  let workspaces = []
  let allWsMembers = []
  let allWsInvites = []
  let allIntegrations = []
  let allSprints = []

  if (workspaceIds.length > 0) {
    const [wsRes, memRes, invRes, intRes, spRes] = await Promise.all([
      supabaseAdmin.from('workspaces').select('id, settings').in('id', workspaceIds),
      supabaseAdmin.from('workspace_members').select('workspace_id').in('workspace_id', workspaceIds),
      supabaseAdmin.from('invites').select('workspace_id').in('workspace_id', workspaceIds),
      supabaseAdmin.from('integrationConfig').select('workspace_id, github_repo, slackWebhookUrl').in('workspace_id', workspaceIds),
      supabaseAdmin.from('sprints').select('workspace_id').in('workspace_id', workspaceIds)
    ])
    workspaces = wsRes.data || []
    allWsMembers = memRes.data || []
    allWsInvites = invRes.data || []
    allIntegrations = intRes.data || []
    allSprints = spRes.data || []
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
  const sprintCountsByWs = new Map()
  for (const s of allSprints) {
    sprintCountsByWs.set(s.workspace_id, (sprintCountsByWs.get(s.workspace_id) || 0) + 1)
  }

  return { wsIdsByUser, wsById, memberCountsByWs, inviteCountsByWs, integrationByWs, sprintCountsByWs }
}

function getUserContextFromLookups(user, lookups) {
  const userWsIds = lookups.wsIdsByUser.get(user.id) || []
  const userWorkspaces = userWsIds.map((id) => lookups.wsById.get(id)).filter(Boolean)
  return buildUserOnboardingContext({
    user,
    workspaceIds: userWsIds,
    workspaces: userWorkspaces,
    memberCountsByWs: lookups.memberCountsByWs,
    inviteCountsByWs: lookups.inviteCountsByWs,
    integrationByWs: lookups.integrationByWs,
    sprintCountsByWs: lookups.sprintCountsByWs
  })
}

async function fetchLifecycleLogsSafe(supabaseAdmin, userIds = null) {
  try {
    let q = supabaseAdmin
      .from('lifecycle_email_logs')
      .select('id, user_id, template_key, category, status, skip_reason, resend_id, sent_at')
      .order('sent_at', { ascending: false })
      .limit(1000)
    if (Array.isArray(userIds)) {
      if (userIds.length === 0) return { available: true, rows: [] }
      q = q.in('user_id', userIds)
    }
    const { data, error } = await q
    if (error) return { available: false, rows: [] }
    return { available: true, rows: data || [] }
  } catch (_) {
    return { available: false, rows: [] }
  }
}

export async function sendEventLifecycleEmail(supabaseAdmin, { userId, templateKey, extra = {} }) {
  if (!supabaseAdmin || !userId || !templateKey) return { sent: false, reason: 'missing_args' }
  const tpl = LIFECYCLE_EMAIL_TEMPLATES.find((t) => t.key === templateKey)
  if (!tpl) return { sent: false, reason: 'unknown_template' }

  try {
    const [{ data: user }, exclusions] = await Promise.all([
      supabaseAdmin
        .from('users')
        .select('id, email, full_name, username, billing_status, onboarding_unsubscribed')
        .eq('id', userId)
        .maybeSingle(),
      getExcludedOnboardingTargets(supabaseAdmin)
    ])

    if (!isOnboardingEligibleUser(user, exclusions)) {
      return { sent: false, reason: 'ineligible' }
    }

    const sig = signUnsubscribeToken(user.id)
    const appBaseUrl = getAppBaseUrl()
    const unsubscribeUrl = sig
      ? `${appBaseUrl}/api/unsubscribe-onboarding?uid=${encodeURIComponent(user.id)}&sig=${encodeURIComponent(sig)}`
      : ''

    const { subject, html, text } = renderLifecycleTemplate({ template: tpl, user, extra, appBaseUrl, unsubscribeUrl })
    const result = await dispatchResendPayload({ toEmail: user.email, subject, html, text, unsubscribeUrl })

    try {
      await supabaseAdmin.from('lifecycle_email_logs').upsert(
        {
          user_id: user.id,
          template_key: tpl.key,
          category: tpl.category,
          status: result.sent ? 'sent' : 'failed',
          skip_reason: result.sent ? null : String(result.error || 'send_failed').slice(0, 200),
          resend_id: result.resendId || null,
          sent_at: new Date().toISOString()
        },
        { onConflict: 'user_id,template_key' }
      )
    } catch (_) {}

    return result
  } catch (err) {
    return { sent: false, error: err?.message }
  }
}

export async function runOnboardingDrip(supabaseAdmin, { dryRun = false } = {}) {
  if (!supabaseAdmin) throw new Error('Supabase admin client is required.')

  const { data: users = [], error: usersErr } = await supabaseAdmin
    .from('users')
    .select('id, email, full_name, username, billing_plan_id, billing_status, onboarding_unsubscribed, created_at')
    .neq('onboarding_unsubscribed', true)
    .order('created_at', { ascending: true })
    .limit(500)

  if (usersErr) {
    throw new Error(usersErr.message)
  }

  const exclusions = await getExcludedOnboardingTargets(supabaseAdmin)
  const eligibleUsers = (users || []).filter((u) => isOnboardingEligibleUser(u, exclusions))
  if (eligibleUsers.length === 0) {
    return { ok: true, dryRun, eligible: 0, sent: 0, skipped: 0, failed: 0, details: [] }
  }

  const userIds = eligibleUsers.map((u) => u.id)

  const [{ data: allLogs = [] }, lifecycleRes, lookups] = await Promise.all([
    supabaseAdmin.from('onboarding_email_logs').select('user_id, step, status, sent_at').in('user_id', userIds),
    fetchLifecycleLogsSafe(supabaseAdmin, userIds),
    loadOnboardingWorkspaceLookups(supabaseAdmin, userIds)
  ])

  const logsByUser = new Map()
  for (const log of allLogs || []) {
    if (!logsByUser.has(log.user_id)) logsByUser.set(log.user_id, [])
    logsByUser.get(log.user_id).push(log)
  }

  const lifecycleLogsByUser = new Map()
  for (const log of lifecycleRes.rows || []) {
    if (!lifecycleLogsByUser.has(log.user_id)) lifecycleLogsByUser.set(log.user_id, [])
    lifecycleLogsByUser.get(log.user_id).push(log)
  }

  const nowMs = Date.now()
  const appBaseUrl = getAppBaseUrl()
  let sent = 0
  let skipped = 0
  let failed = 0
  const details = []

  for (const user of eligibleUsers) {
    const userContext = getUserContextFromLookups(user, lookups)
    const userOnboardingLogs = logsByUser.get(user.id) || []
    const userLifecycleLogs = lifecycleLogsByUser.get(user.id) || []

    const decision = pickNextOnboardingStep({
      userCreatedAt: user.created_at,
      logs: userOnboardingLogs,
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
      // Check extended lifecycle & holiday templates when core onboarding isn't sending in this run
      const nextLifecycle = lifecycleRes.available
        ? pickNextLifecycleTemplate({
            userCreatedAt: user.created_at,
            onboardingLogs: userOnboardingLogs,
            lifecycleLogs: userLifecycleLogs,
            userContext,
            nowMs
          })
        : null

      if (nextLifecycle) {
        if (dryRun) {
          sent += 1
          details.push({
            email: user.email,
            action: 'would_send_lifecycle',
            templateKey: nextLifecycle.key,
            subject: nextLifecycle.subject,
            skippedSteps: decision.skipsToRecord.map((s) => s.step)
          })
          continue
        }

        const sig = signUnsubscribeToken(user.id)
        const unsubscribeUrl = sig
          ? `${appBaseUrl}/api/unsubscribe-onboarding?uid=${encodeURIComponent(user.id)}&sig=${encodeURIComponent(sig)}`
          : ''
        const { subject, html, text } = renderLifecycleTemplate({
          template: nextLifecycle,
          user,
          appBaseUrl,
          unsubscribeUrl
        })
        const result = await dispatchResendPayload({ toEmail: user.email, subject, html, text, unsubscribeUrl })
        await supabaseAdmin.from('lifecycle_email_logs').upsert(
          {
            user_id: user.id,
            template_key: nextLifecycle.key,
            category: nextLifecycle.category,
            status: result.sent ? 'sent' : 'failed',
            skip_reason: result.sent ? null : String(result.error || 'send_failed').slice(0, 200),
            resend_id: result.resendId || null,
            sent_at: new Date().toISOString()
          },
          { onConflict: 'user_id,template_key' }
        )

        if (result.sent) sent += 1
        else failed += 1

        details.push({
          email: user.email,
          action: result.sent ? 'sent_lifecycle' : 'failed_lifecycle',
          templateKey: nextLifecycle.key,
          error: result.error || undefined
        })
        continue
      }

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

  return {
    ok: true,
    dryRun,
    eligible: eligibleUsers.length,
    sent,
    skipped,
    failed,
    details
  }
}

export async function sendOnboardingPreviewEmail({ step = 1, toEmail, firstName = 'there' }) {
  const stepNum = Number(step)
  const stepConfig = ONBOARDING_STEPS.find((s) => s.step === stepNum)
  if (!stepConfig) {
    return { sent: false, error: 'Invalid onboarding step (must be 1-7).' }
  }
  const cleanEmail = String(toEmail || '').trim().toLowerCase()
  if (!cleanEmail || !cleanEmail.includes('@')) {
    return { sent: false, error: 'Valid recipient email is required.' }
  }
  return dispatchResendOnboardingEmail({
    user: { id: 'preview', email: cleanEmail, full_name: firstName },
    stepConfig,
    unsubscribeUrl: ''
  })
}

export async function getOnboardingMonitorOverview(supabaseAdmin) {
  if (!supabaseAdmin) throw new Error('Supabase admin client is required.')

  const [exclusions, usersRes, logsRes, lifecycleRes] = await Promise.all([
    getExcludedOnboardingTargets(supabaseAdmin),
    supabaseAdmin
      .from('users')
      .select('id, email, full_name, username, billing_plan_id, billing_status, onboarding_unsubscribed, onboarding_unsubscribed_at, created_at')
      .order('created_at', { ascending: false })
      .limit(500),
    supabaseAdmin
      .from('onboarding_email_logs')
      .select('id, user_id, step, status, skip_reason, resend_id, sent_at')
      .order('sent_at', { ascending: false })
      .limit(1000),
    fetchLifecycleLogsSafe(supabaseAdmin)
  ])

  if (usersRes.error) throw new Error(usersRes.error.message)
  if (logsRes.error) throw new Error(logsRes.error.message)

  const allUsers = usersRes.data || []
  const logs = logsRes.data || []

  const externalUsers = allUsers.filter((u) => {
    if (!u?.id || !u?.email) return false
    const cleanEmail = String(u.email).trim().toLowerCase()
    if (TEST_EMAIL_RE.test(cleanEmail)) return false
    if (exclusions.excludedEmails.has(cleanEmail) || exclusions.excludedUserIds.has(String(u.id).trim())) return false
    return u.billing_status !== 'suspended'
  })

  const userById = new Map(allUsers.map((u) => [u.id, u]))
  const logsByUser = new Map()
  for (const l of logs) {
    if (!logsByUser.has(l.user_id)) logsByUser.set(l.user_id, [])
    logsByUser.get(l.user_id).push(l)
  }

  const externalUserIdsList = externalUsers.map((u) => u.id)
  const externalUserIds = new Set(externalUserIdsList)
  const lookups = await loadOnboardingWorkspaceLookups(supabaseAdmin, externalUserIdsList)
  const stepStatsMap = new Map(
    ONBOARDING_STEPS.map((s) => [
      s.step,
      {
        step: s.step,
        minAgeDays: s.minAgeDays,
        subject: s.subject,
        headline: s.headline,
        sentCount: 0,
        skippedCount: 0,
        failedCount: 0
      }
    ])
  )

  let totalSent = 0
  let totalSkipped = 0
  let totalFailed = 0

  for (const log of logs) {
    if (!externalUserIds.has(log.user_id)) continue
    const st = stepStatsMap.get(log.step)
    if (!st) continue
    if (log.status === 'sent') {
      st.sentCount += 1
      totalSent += 1
    } else if (log.status === 'skipped') {
      st.skippedCount += 1
      totalSkipped += 1
    } else if (log.status === 'failed') {
      st.failedCount += 1
      totalFailed += 1
    }
  }

  const nowMs = Date.now()
  const userRows = externalUsers.map((u) => {
    const userLogs = logsByUser.get(u.id) || []
    const steps = {}
    let completedSteps = 0
    let lastSentAt = null
    for (const l of userLogs) {
      steps[l.step] = {
        status: l.status,
        skipReason: l.skip_reason || null,
        resendId: l.resend_id || null,
        sentAt: l.sent_at
      }
      if (l.status === 'sent' || l.status === 'skipped') completedSteps += 1
      if (l.status === 'sent' && l.sent_at && (!lastSentAt || new Date(l.sent_at) > new Date(lastSentAt))) {
        lastSentAt = l.sent_at
      }
    }

    const userContext = getUserContextFromLookups(u, lookups)
    const decision = u.onboarding_unsubscribed
      ? { action: 'unsubscribed' }
      : pickNextOnboardingStep({
          userCreatedAt: u.created_at,
          logs: userLogs,
          userContext,
          nowMs
        })

    return {
      id: u.id,
      email: u.email,
      name: u.full_name || u.username || u.email.split('@')[0],
      createdAt: u.created_at,
      unsubscribed: Boolean(u.onboarding_unsubscribed),
      unsubscribedAt: u.onboarding_unsubscribed_at || null,
      completedSteps,
      totalSteps: TOTAL_STEPS,
      lastSentAt,
      nextAction: decision.action,
      nextStep: decision.stepConfig?.step || null,
      steps
    }
  })

  const unsubscribedCount = userRows.filter((u) => u.unsubscribed).length
  const eligibleActiveCount = userRows.length - unsubscribedCount
  const finishedCount = userRows.filter((u) => u.completedSteps >= TOTAL_STEPS).length
  const completionRate = userRows.length > 0 ? Math.round((finishedCount / userRows.length) * 100) : 0

  const lifecycleLogs = lifecycleRes.rows || []
  const lifecycleCountsByKey = new Map()
  for (const log of lifecycleLogs) {
    if (!externalUserIds.has(log.user_id)) continue
    if (!lifecycleCountsByKey.has(log.template_key)) {
      lifecycleCountsByKey.set(log.template_key, { sent: 0, skipped: 0, failed: 0 })
    }
    const counts = lifecycleCountsByKey.get(log.template_key)
    if (log.status === 'sent') {
      counts.sent += 1
      totalSent += 1
    } else if (log.status === 'skipped') {
      counts.skipped += 1
      totalSkipped += 1
    } else if (log.status === 'failed') {
      counts.failed += 1
      totalFailed += 1
    }
  }

  const appBaseUrl = getAppBaseUrl()
  const previewSampleUser = { id: 'preview', full_name: 'Harsh Pal', email: 'harsh@paper5.co' }

  const templateCatalog = [
    ...ONBOARDING_STEPS.map((s) => {
      const st = stepStatsMap.get(s.step)
      return {
        key: `onboarding_step_${s.step}`,
        category: 'onboarding',
        name: `Step ${s.step}: ${s.headline}`,
        triggerLabel: `Day ${s.minAgeDays} after signup`,
        subject: s.subject,
        sentCount: st?.sentCount || 0,
        skippedCount: st?.skippedCount || 0,
        failedCount: st?.failedCount || 0,
        previewHtml: renderOnboardingEmail({ user: previewSampleUser, stepConfig: s, appBaseUrl, unsubscribeUrl: '' }).html
      }
    }),
    ...LIFECYCLE_EMAIL_TEMPLATES.map((t) => {
      const counts = lifecycleCountsByKey.get(t.key) || { sent: 0, skipped: 0, failed: 0 }
      return {
        key: t.key,
        category: t.category,
        name: t.name,
        triggerLabel: t.triggerLabel,
        subject: t.subject,
        sentCount: counts.sent,
        skippedCount: counts.skipped,
        failedCount: counts.failed,
        previewHtml: renderLifecycleTemplate({ template: t, user: previewSampleUser, appBaseUrl, unsubscribeUrl: '' }).html
      }
    }),
    ...getTransactionalReferenceTemplates(appBaseUrl).map((t) => ({
      ...t,
      sentCount: null,
      skippedCount: null,
      failedCount: null
    }))
  ]

  const mergedLogs = [
    ...logs
      .filter((l) => externalUserIds.has(l.user_id))
      .map((l) => {
        const u = userById.get(l.user_id)
        const stepCfg = ONBOARDING_STEPS.find((s) => s.step === l.step)
        return {
          id: l.id,
          userId: l.user_id,
          email: u?.email || 'Unknown user',
          stepLabel: `Step ${l.step}`,
          subject: stepCfg?.subject || `Step ${l.step}`,
          status: l.status,
          skipReason: l.skip_reason || null,
          resendId: l.resend_id || null,
          sentAt: l.sent_at
        }
      }),
    ...lifecycleLogs
      .filter((l) => externalUserIds.has(l.user_id))
      .map((l) => {
        const u = userById.get(l.user_id)
        const tplCfg = LIFECYCLE_EMAIL_TEMPLATES.find((t) => t.key === l.template_key)
        return {
          id: l.id,
          userId: l.user_id,
          email: u?.email || 'Unknown user',
          stepLabel: tplCfg?.name || l.template_key,
          subject: tplCfg?.subject || l.template_key,
          status: l.status,
          skipReason: l.skip_reason || null,
          resendId: l.resend_id || null,
          sentAt: l.sent_at
        }
      })
  ]
    .sort((a, b) => new Date(b.sentAt || 0).getTime() - new Date(a.sentAt || 0).getTime())
    .slice(0, 50)

  return {
    config: {
      resendConfigured: Boolean((process.env.RESEND_API_KEY || process.env.VITE_RESEND_API_KEY || '').trim()),
      cronSecretConfigured: Boolean((process.env.CRON_SECRET || '').trim()),
      lifecycleTableReady: lifecycleRes.available,
      fromEmail: (
        process.env.ONBOARDING_FROM_EMAIL ||
        process.env.RESEND_FROM_EMAIL ||
        process.env.SENDER_EMAIL ||
        'Paper5 <hello@paper5.co>'
      ).trim(),
      replyTo: (process.env.ONBOARDING_REPLY_TO || process.env.REPLY_TO_EMAIL || 'support@paper5.co').trim(),
      founderName: (process.env.ONBOARDING_FOUNDER_NAME || 'Team Paper5').trim(),
      cronSchedule: '0 10 * * *'
    },
    kpis: {
      trackedUsers: userRows.length,
      eligibleActive: eligibleActiveCount,
      unsubscribedCount,
      totalSent,
      totalSkipped,
      totalFailed,
      completionRate,
      totalTemplates: templateCatalog.length
    },
    steps: Array.from(stepStatsMap.values()),
    users: userRows,
    recentLogs: mergedLogs,
    templateCatalog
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

  try {
    const result = await runOnboardingDrip(supabaseAdmin, { dryRun })
    return res.status(200).json(result)
  } catch (err) {
    return res.status(500).json({ error: err?.message || 'Onboarding cron execution failed.' })
  }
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
