import { createClient } from '@supabase/supabase-js'
import crypto from 'crypto'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function verifyGithubSignature(rawBody, signatureHeader, secret) {
  if (!secret) return true
  if (!signatureHeader || !signatureHeader.startsWith('sha256=')) return false
  const expected = 'sha256=' + crypto.createHmac('sha256', secret).update(rawBody).digest('hex')
  const a = Buffer.from(signatureHeader, 'utf8')
  const b = Buffer.from(expected, 'utf8')
  return a.length === b.length && crypto.timingSafeEqual(a, b)
}

function mapPullRequestState(action, pr) {
  if (action === 'closed') {
    if (pr.merged) {
      return { status: 'completed', percent_complete: 100 }
    }
    return { status: 'todo', percent_complete: 0 }
  }
  if (pr.draft) {
    return { status: 'in_progress', percent_complete: 50 }
  }
  return { status: 'review', percent_complete: 80 }
}

async function findMatchingTask(supabaseAdmin, workspaceId, pr) {
  const { data: tasks } = await supabaseAdmin
    .from('deadlines')
    .select('id, title, description, labels, status')
    .eq('workspace_id', workspaceId)
    .order('created_at', { ascending: false })
    .limit(200)

  if (!Array.isArray(tasks) || tasks.length === 0) return null

  const prUrl = (pr.html_url || '').toLowerCase()
  const prTag = `pr-${pr.number}`
  const titleLower = (pr.title || '').toLowerCase()
  const branchLower = (pr.head?.ref || '').toLowerCase()

  return tasks.find((t) => {
    const desc = (t.description || '').toLowerCase()
    const labels = Array.isArray(t.labels) ? t.labels.map(l => String(l).toLowerCase()) : []
    if (prUrl && desc.includes(prUrl)) return true
    if (labels.includes(prTag)) return true
    if (t.title && titleLower && t.title.toLowerCase() === titleLower) return true
    if (t.id && (titleLower.includes(t.id.slice(0, 8)) || branchLower.includes(t.id.slice(0, 8)))) return true
    return false
  }) || null
}

export async function handleGithubWebhook(req, res) {
  res.setHeader('Content-Type', 'application/json')
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const workspaceId = String(req.query?.workspaceId || '').trim()
  if (!UUID_RE.test(workspaceId)) {
    return res.status(400).json({ error: 'Valid workspaceId query parameter is required.' })
  }

  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || 'https://sdbglndhjkqhkphzqmum.supabase.co'
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!serviceKey) {
    return res.status(500).json({ error: 'Server configuration error.' })
  }

  const supabaseAdmin = createClient(supabaseUrl, serviceKey)
  const { data: workspace, error: wsErr } = await supabaseAdmin
    .from('workspaces')
    .select('id, name, created_by, settings')
    .eq('id', workspaceId)
    .maybeSingle()

  if (wsErr || !workspace) {
    return res.status(404).json({ error: 'Workspace not found.' })
  }

  const secret = workspace.settings?.github_webhook_secret || process.env.GITHUB_WEBHOOK_SECRET || ''
  const rawBody = typeof req.body === 'string' ? req.body : JSON.stringify(req.body || {})
  const sig = req.headers['x-hub-signature-256']
  if (secret && !verifyGithubSignature(rawBody, sig, secret)) {
    return res.status(401).json({ error: 'Invalid GitHub webhook signature.' })
  }

  const event = String(req.headers['x-github-event'] || '').toLowerCase()
  const payload = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {})
  const now = new Date().toISOString()

  if (event === 'ping') {
    return res.status(200).json({ ok: true, event: 'ping', workspaceId })
  }

  if (event === 'pull_request' && payload.pull_request) {
    const pr = payload.pull_request
    const repoName = payload.repository?.full_name || 'github/repo'
    const action = payload.action
    const statePatch = mapPullRequestState(action, pr)
    const matchedTask = await findMatchingTask(supabaseAdmin, workspaceId, pr)

    if (matchedTask) {
      const { error: updErr } = await supabaseAdmin
        .from('deadlines')
        .update({
          ...statePatch,
          last_activity_at: now,
          review_note: pr.merged
            ? `Merged via PR #${pr.number} (${repoName})`
            : `Updated from PR #${pr.number} (${action})`
        })
        .eq('id', matchedTask.id)

      if (updErr) {
        return res.status(500).json({ error: updErr.message })
      }
      return res.status(200).json({ ok: true, mode: 'updated', taskId: matchedTask.id, ...statePatch })
    }

    if (['opened', 'reopened', 'ready_for_review', 'synchronize'].includes(action) || (action === 'closed' && pr.merged)) {
      const { data: activeSprint } = await supabaseAdmin
        .from('sprints')
        .select('id')
        .eq('workspace_id', workspaceId)
        .in('status', ['active', 'planning'])
        .neq('archived', true)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle()

      const { data: createdTask, error: insErr } = await supabaseAdmin
        .from('deadlines')
        .insert({
          workspace_id: workspaceId,
          sprint_id: activeSprint?.id || null,
          title: pr.title || `PR #${pr.number}`,
          description: `Auto-synced from GitHub PR #${pr.number} (${repoName})\n${pr.html_url}`,
          status: statePatch.status,
          percent_complete: statePatch.percent_complete,
          priority: 'medium',
          assignee_name: pr.user?.login || 'GitHub',
          created_by: workspace.created_by,
          created_by_name: 'GitHub Sync',
          labels: ['github-pr', `pr-${pr.number}`],
          last_activity_at: now
        })
        .select('id')
        .single()

      if (insErr) {
        return res.status(500).json({ error: insErr.message })
      }
      return res.status(200).json({ ok: true, mode: 'created', taskId: createdTask?.id, ...statePatch })
    }

    return res.status(200).json({ ok: true, mode: 'ignored', action })
  }

  if (event === 'pull_request_review' && payload.pull_request && payload.review) {
    const pr = payload.pull_request
    const review = payload.review
    const matchedTask = await findMatchingTask(supabaseAdmin, workspaceId, pr)

    if (matchedTask) {
      const isBlocked = review.state === 'changes_requested'
      const isApproved = review.state === 'approved'
      await supabaseAdmin
        .from('deadlines')
        .update({
          last_activity_at: now,
          review_note: `${review.state} by ${review.user?.login || 'reviewer'}`,
          blocker_info: isBlocked
            ? { type: 'review_changes_requested', by: review.user?.login || 'reviewer', url: review.html_url }
            : isApproved
              ? null
              : undefined
        })
        .eq('id', matchedTask.id)

      return res.status(200).json({ ok: true, mode: 'review_synced', taskId: matchedTask.id, state: review.state })
    }
  }

  return res.status(200).json({ ok: true, mode: 'noop', event })
}
