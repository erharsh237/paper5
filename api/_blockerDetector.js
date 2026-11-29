import { createClient } from '@supabase/supabase-js'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const HOURS_48_MS = 48 * 60 * 60 * 1000
const HOURS_72_MS = 72 * 60 * 60 * 1000

function getSupabaseAdmin() {
  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || 'https://sdbglndhjkqhkphzqmum.supabase.co'
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!serviceKey) return null
  return createClient(supabaseUrl, serviceKey)
}

async function fetchOpenStalledGithubPrs({ owner, repo, token }, nowMs) {
  if (!owner || !repo) return []
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'Paper5-Blocker-Detector'
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  try {
    const res = await fetch(
      `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/pulls?state=open&per_page=30`,
      { headers, signal: AbortSignal.timeout(5000) }
    )
    if (!res.ok) return []
    const prs = await res.json()
    if (!Array.isArray(prs)) return []

    return prs
      .filter((pr) => {
        if (pr.draft) return false
        const createdMs = new Date(pr.created_at).getTime()
        const updatedMs = new Date(pr.updated_at || pr.created_at).getTime()
        return (nowMs - createdMs) > HOURS_48_MS && (nowMs - updatedMs) > HOURS_48_MS / 2
      })
      .map((pr) => ({
        number: pr.number,
        title: pr.title,
        url: pr.html_url,
        author: pr.user?.login || 'unknown',
        hoursOpen: Math.round((nowMs - new Date(pr.created_at).getTime()) / (60 * 60 * 1000)),
        reviewers: (pr.requested_reviewers || []).map((r) => r.login)
      }))
  } catch (_) {
    return []
  }
}

export async function scanWorkspaceBlockers(supabaseAdmin, workspaceId, { notify = true } = {}) {
  const { data: workspace, error: wsErr } = await supabaseAdmin
    .from('workspaces')
    .select('id, name, created_by, settings')
    .eq('id', workspaceId)
    .maybeSingle()

  if (wsErr || !workspace) return null

  const { data: activeSprint } = await supabaseAdmin
    .from('sprints')
    .select('id, name')
    .eq('workspace_id', workspaceId)
    .neq('archived', true)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  let tasksQuery = supabaseAdmin
    .from('deadlines')
    .select('id, title, status, due_date, priority, assignee_id, assignee_name, blocker_info, last_activity_at, created_at, sprint_id')
    .eq('workspace_id', workspaceId)
    .order('created_at', { ascending: false })
    .limit(200)

  if (activeSprint?.id) {
    tasksQuery = tasksQuery.eq('sprint_id', activeSprint.id)
  }

  const [{ data: tasks = [] }, { data: intCfg }] = await Promise.all([
    tasksQuery,
    supabaseAdmin
      .from('integrationConfig')
      .select('github_owner, github_repo, github_token, slackWebhookUrl')
      .eq('workspace_id', workspaceId)
      .maybeSingle()
  ])

  const now = new Date()
  const nowIso = now.toISOString()
  const nowMs = now.getTime()

  const stalledTasks = []
  const newlyFlagged = []

  for (const t of tasks || []) {
    const status = String(t.status || 'todo').toLowerCase()
    if (['completed', 'done', 'shipped'].includes(status)) continue

    const lastActiveMs = new Date(t.last_activity_at || t.created_at).getTime()
    const ageMs = nowMs - lastActiveMs
    const hoursStalled = Math.round(ageMs / (60 * 60 * 1000))

    let autoBlocker = null
    if (['review', 'in_review'].includes(status) && ageMs > HOURS_48_MS) {
      autoBlocker = {
        type: 'stalled_pr_review',
        reason: `Waiting in review for ${hoursStalled}h (>48h)`,
        detectedAt: nowIso,
        hoursStalled
      }
    } else if (['in_progress', 'doing'].includes(status) && ageMs > HOURS_72_MS) {
      autoBlocker = {
        type: 'stalled_in_progress',
        reason: `In progress for ${hoursStalled}h (>3d) with no recent activity`,
        detectedAt: nowIso,
        hoursStalled
      }
    }

    if (autoBlocker) {
      const hadBlocker = Boolean(t.blocker_info)
      if (!hadBlocker) {
        await supabaseAdmin
          .from('deadlines')
          .update({ blocker_info: autoBlocker })
          .eq('id', t.id)
        newlyFlagged.push({ ...t, blocker_info: autoBlocker })
      }
      stalledTasks.push({
        id: t.id,
        title: t.title,
        status,
        assigneeName: t.assignee_name || 'Unassigned',
        reason: t.blocker_info?.reason || autoBlocker.reason,
        hoursStalled
      })
    } else if (t.blocker_info) {
      stalledTasks.push({
        id: t.id,
        title: t.title,
        status,
        assigneeName: t.assignee_name || 'Unassigned',
        reason: t.blocker_info?.reason || t.blocker_info?.type || 'Blocked',
        hoursStalled
      })
    }
  }

  const stalledPrs = await fetchOpenStalledGithubPrs(
    {
      owner: intCfg?.github_owner,
      repo: intCfg?.github_repo,
      token: intCfg?.github_token
    },
    nowMs
  )

  let slackSent = false
  let discordSent = false

  if (notify && (newlyFlagged.length > 0 || stalledPrs.length > 0)) {
    const lines = [`*${workspace.name} — Blocker & Stalled-PR Alert*`]
    if (stalledPrs.length > 0) {
      lines.push(`• *${stalledPrs.length} Stalled PR(s) (>48h without review):*`)
      stalledPrs.slice(0, 5).forEach((pr) => {
        lines.push(`  - PR #${pr.number}: ${pr.title} (${pr.hoursOpen}h open) — ${pr.url}`)
      })
    }
    if (newlyFlagged.length > 0) {
      lines.push(`• *${newlyFlagged.length} Newly Stalled Task(s):*`)
      newlyFlagged.slice(0, 5).forEach((t) => {
        lines.push(`  - ${t.title} (${t.assignee_name || 'Unassigned'}) — ${t.blocker_info.reason}`)
      })
    }
    const alertText = lines.join('\n')

    if (intCfg?.slackWebhookUrl) {
      try {
        const sRes = await fetch(intCfg.slackWebhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: alertText })
        })
        slackSent = sRes.ok
      } catch (_) {}
    }

    const discordUrl = workspace.settings?.discordWebhookUrl
    if (discordUrl) {
      try {
        const dRes = await fetch(discordUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ content: alertText.replace(/\*/g, '**') })
        })
        discordSent = dRes.ok
      } catch (_) {}
    }

    // Best-effort in-app notification to workspace owner
    if (workspace.created_by) {
      try {
        await supabaseAdmin.from('notifications').insert({
          workspace_id: workspaceId,
          user_id: workspace.created_by,
          type: 'blocker_alert',
          title: 'Stalled Work Detected',
          message: `${stalledTasks.length} stalled task(s) and ${stalledPrs.length} stalled PR(s) need attention.`,
          read: false
        })
      } catch (_) {}
    }
  }

  return {
    workspace: { id: workspace.id, name: workspace.name },
    summary: {
      stalledTaskCount: stalledTasks.length,
      newlyFlaggedCount: newlyFlagged.length,
      stalledPrCount: stalledPrs.length,
      totalAtRisk: stalledTasks.length + stalledPrs.length
    },
    stalledTasks,
    stalledPrs,
    slackSent,
    discordSent
  }
}

export async function handleScanBlockers(req, res) {
  res.setHeader('Content-Type', 'application/json')
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const supabaseAdmin = getSupabaseAdmin()
  if (!supabaseAdmin) return res.status(500).json({ error: 'Server configuration error.' })

  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {})
  const workspaceId = String(body.workspaceId || req.query?.workspaceId || '').trim()
  if (!UUID_RE.test(workspaceId)) {
    return res.status(400).json({ error: 'Valid workspaceId is required.' })
  }

  const authHeader = req.headers.authorization || ''
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : ''
  const cronSecret = process.env.CRON_SECRET
  const isCron = Boolean(cronSecret && bearer && bearer === cronSecret)

  if (!isCron) {
    if (!bearer) return res.status(401).json({ error: 'Authentication required.' })
    const { data: userData, error: userErr } = await supabaseAdmin.auth.getUser(bearer)
    if (userErr || !userData?.user) return res.status(401).json({ error: 'Invalid session.' })

    const { data: member } = await supabaseAdmin
      .from('workspace_members')
      .select('role')
      .eq('workspace_id', workspaceId)
      .eq('user_id', userData.user.id)
      .maybeSingle()
    if (!member) return res.status(403).json({ error: 'Not a member of this workspace.' })
  }

  const result = await scanWorkspaceBlockers(supabaseAdmin, workspaceId, {
    notify: body.notify !== false
  })
  if (!result) return res.status(404).json({ error: 'Workspace not found.' })

  return res.status(200).json({ ok: true, ...result })
}

export async function handleCronBlockerScan(req, res) {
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
    .select('id')
    .eq('is_active', true)
    .limit(100)

  let scanned = 0
  let flagged = 0

  for (const ws of workspaces) {
    const resScan = await scanWorkspaceBlockers(supabaseAdmin, ws.id, { notify: true })
    if (!resScan) continue
    scanned += 1
    flagged += resScan.summary.totalAtRisk
  }

  return res.status(200).json({ ok: true, scanned, flagged })
}
