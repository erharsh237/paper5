import { useState, useEffect, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useWorkspace } from '../lib/WorkspaceContext'
import { useAuth } from '../lib/AuthContext'
import { useDeadlines } from '../lib/useDeadlines'
import { updateDeadlineStatus, subscribeMembers } from '../lib/deadlines'
import { subscribeSprints } from '../lib/sprints'
import { getUrgency } from '../lib/utils'
import { useWorkspaceBento } from './WorkspaceBentoLayout'
import NewDeadlineModal from './NewDeadlineModal'
import {
  CheckSquare,
  FolderGit2,
  Search,
  AlertTriangle,
  CheckCircle2,
  ArrowUpRight,
  Inbox,
  Kanban
} from 'lucide-react'
import './AdminCommandCenter.css'

const DONE_STATUSES = ['done', 'completed', 'shipped']

function isTaskDone(status) {
  return DONE_STATUSES.includes((status || '').toLowerCase())
}

function normalizeStatusOption(status) {
  const s = (status || '').toLowerCase()
  if (DONE_STATUSES.includes(s)) return 'done'
  if (s === 'in_review' || s === 'review') return 'review'
  if (s === 'in_progress' || s === 'doing') return 'in_progress'
  return 'todo'
}

export default function MemberDashboard() {
  const bentoLayout = useWorkspaceBento()
  const { workspaceId, canAddKanbanItems } = useWorkspace()
  const { user } = useAuth()
  const { deadlines, loading: deadlinesLoading } = useDeadlines(workspaceId, undefined)

  const [sprints, setSprints] = useState([])
  const [members, setMembers] = useState([])
  const [activeTab, setActiveTab] = useState('tasks') // 'tasks' | 'sprints'
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedSprintFilter, setSelectedSprintFilter] = useState('all')
  const [selectedStatusFilter, setSelectedStatusFilter] = useState('all')
  const [selectedPriorityFilter, setSelectedPriorityFilter] = useState('all')
  const [quickFilter, setQuickFilter] = useState('all') // 'all' | 'due_soon' | 'overdue' | 'in_progress' | 'review' | 'done' | 'urgent'
  const [isNewTaskOpen, setIsNewTaskOpen] = useState(false)
  const [actionSuccess, setActionSuccess] = useState('')
  const [actionError, setActionError] = useState('')

  useEffect(() => {
    if (!workspaceId) return
    const unsubSprints = subscribeSprints(workspaceId, undefined, setSprints)
    const unsubMembers = subscribeMembers(workspaceId, undefined, setMembers)
    return () => {
      unsubSprints()
      unsubMembers()
    }
  }, [workspaceId])

  useEffect(() => {
    if (!actionSuccess && !actionError) return
    const timer = setTimeout(() => {
      setActionSuccess('')
      setActionError('')
    }, 4500)
    return () => clearTimeout(timer)
  }, [actionSuccess, actionError])

  // Keyboard shortcuts (⌘1 My Tasks, ⌘2 My Sprints)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey) {
        if (e.key === '1') {
          e.preventDefault()
          setActiveTab('tasks')
        }
        if (e.key === '2') {
          e.preventDefault()
          setActiveTab('sprints')
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  const sprintNameMap = useMemo(() => {
    const map = new Map()
    for (const s of sprints) {
      map.set(s.id, s.name)
    }
    return map
  }, [sprints])

  // Member isolation: show only tasks assigned to or created by the signed-in member
  const myTasks = useMemo(() => {
    const myUid = user?.id || user?.uid
    const myEmail = (user?.email || '').trim().toLowerCase()
    const myName = (
      user?.displayName ||
      user?.user_metadata?.full_name ||
      user?.user_metadata?.name ||
      user?.email?.split('@')[0] ||
      ''
    )
      .trim()
      .toLowerCase()

    return (deadlines || [])
      .filter((d) => {
        const dEmail = (d.assigneeEmail || d.assignee_email || '').trim().toLowerCase()
        const dName = (d.assigneeName || d.assignee_name || '').trim().toLowerCase()
        const emailMatch = dEmail && myEmail && (dEmail === myEmail || dEmail.includes(myEmail) || myEmail.includes(dEmail))
        const idMatch = d.assigneeId && myUid && d.assigneeId === myUid
        const nameMatch = myName && dName && (dName === myName || (dName.includes(myName) && myName.length > 2))
        const creatorMatch = d.createdBy === myUid || (d.created_by && d.created_by === myUid)
        return emailMatch || idMatch || nameMatch || creatorMatch
      })
      .map((d) => {
        const done = isTaskDone(d.status)
        const urgency = d.dueDate ? getUrgency(d.dueDate, done ? 'done' : d.status) : 'clear'
        const isOverdue = !done && urgency === 'overdue'
        const isDueSoon = !done && (urgency === 'critical' || urgency === 'warn')
        return {
          ...d,
          isDone: done,
          isOverdue,
          isDueSoon,
          normalizedStatus: normalizeStatusOption(d.status),
          priorityLower: (d.priority || 'medium').toLowerCase(),
          sprintName: sprintNameMap.get(d.sprintId) || 'General Sprint'
        }
      })
  }, [deadlines, user, sprintNameMap])

  const metrics = useMemo(() => {
    const total = myTasks.length
    const completed = myTasks.filter((t) => t.isDone).length
    const inFlight = myTasks.filter((t) => t.normalizedStatus === 'in_progress').length
    const inReview = myTasks.filter((t) => t.normalizedStatus === 'review').length
    const todo = myTasks.filter((t) => t.normalizedStatus === 'todo').length
    const overdue = myTasks.filter((t) => t.isOverdue).length
    const dueSoon = myTasks.filter((t) => t.isDueSoon).length
    const pct = total > 0 ? Math.round((completed / total) * 100) : 0
    return { total, completed, inFlight, inReview, todo, overdue, dueSoon, pct }
  }, [myTasks])

  const activeSprints = useMemo(
    () => (sprints || []).filter((s) => !s.archived && (s.status === 'active' || s.status === 'planning')),
    [sprints]
  )

  const sprintCards = useMemo(() => {
    return activeSprints.map((s) => {
      const sprintTasks = myTasks.filter((t) => t.sprintId === s.id)
      const doneCount = sprintTasks.filter((t) => t.isDone).length
      const overdueCount = sprintTasks.filter((t) => t.isOverdue).length
      const progress = sprintTasks.length > 0 ? Math.round((doneCount / sprintTasks.length) * 100) : 0
      return {
        ...s,
        myTotal: sprintTasks.length,
        myDone: doneCount,
        myOverdue: overdueCount,
        progress
      }
    })
  }, [activeSprints, myTasks])

  const filteredTasks = useMemo(() => {
    return myTasks.filter((t) => {
      if (searchQuery) {
        const q = searchQuery.toLowerCase()
        const hit =
          (t.title || '').toLowerCase().includes(q) ||
          (t.sprintName || '').toLowerCase().includes(q)
        if (!hit) return false
      }
      if (selectedSprintFilter !== 'all' && t.sprintId !== selectedSprintFilter) return false
      if (selectedStatusFilter !== 'all' && t.normalizedStatus !== selectedStatusFilter) return false
      if (selectedPriorityFilter !== 'all' && t.priorityLower !== selectedPriorityFilter) return false

      if (quickFilter === 'due_soon' && !t.isDueSoon) return false
      if (quickFilter === 'overdue' && !t.isOverdue) return false
      if (quickFilter === 'in_progress' && t.normalizedStatus !== 'in_progress') return false
      if (quickFilter === 'review' && t.normalizedStatus !== 'review') return false
      if (quickFilter === 'done' && !t.isDone) return false
      if (quickFilter === 'urgent' && !['critical', 'urgent', 'high'].includes(t.priorityLower)) return false
      return true
    })
  }, [myTasks, searchQuery, selectedSprintFilter, selectedStatusFilter, selectedPriorityFilter, quickFilter])

  const handleStatusChange = async (taskId, nextStatus) => {
    try {
      const apiStatus = nextStatus === 'todo' ? 'not_started' : nextStatus
      await updateDeadlineStatus(workspaceId, taskId, apiStatus)
      setActionSuccess('Task status updated.')
      bentoLayout?.refreshWorkspace?.()
    } catch (err) {
      setActionError(err?.message || 'Failed to update task status.')
    }
  }

  const formatDate = (isoString) => {
    if (!isoString) return '—'
    try {
      return new Date(isoString).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    } catch {
      return '—'
    }
  }

  return (
    <div className="bento-overview-content" style={{ display: 'flex', flexDirection: 'column', gap: '16px', width: '100%' }}>
      {actionSuccess && (
        <div className="bento-alert success">
          <CheckCircle2 size={16} />
          <span>{actionSuccess}</span>
        </div>
      )}
      {actionError && (
        <div className="bento-alert error">
          <AlertTriangle size={16} />
          <span>{actionError}</span>
        </div>
      )}

      {/* Row 1: 4 Member Focus Telemetry Cards */}
      <section className="bento-kpi-row bento-kpi-row--member">
        {/* Card 1: Personal Velocity */}
        <div
          className="bento-card"
          onClick={() => { setActiveTab('tasks'); setQuickFilter('all') }}
          style={{ cursor: 'pointer' }}
          title="View all my assigned tasks"
        >
          <div className="bento-card-top">
            <span className="bento-card-title">My Tasks</span>
            <span className="bento-card-tag">Assigned</span>
          </div>
          <div className="bento-stat-hero-row">
            <span className="bento-stat-hero-number">{metrics.completed}</span>
            <span className="bento-stat-hero-label">/ {metrics.total} Tasks Done</span>
          </div>
          <div className="bento-task-meter-section">
            <div className="bento-meter-bar">
              <div className="bento-meter-fill" style={{ width: `${metrics.pct}%` }} />
            </div>
            <div className="bento-meter-labels">
              <span>{metrics.pct}% done</span>
              <span>{metrics.inFlight} in flight</span>
            </div>
          </div>
        </div>

        {/* Card 2: Active Sprints */}
        <div
          className="bento-card bento-card--emerald"
          onClick={() => setActiveTab('sprints')}
          style={{ cursor: 'pointer' }}
          title="View active workspace sprints"
        >
          <div className="bento-emerald-top">
            <div>
              <span className="bento-emerald-eyebrow">ACTIVE SPRINTS</span>
              <h3 className="bento-emerald-number">{activeSprints.length} {activeSprints.length === 1 ? 'Sprint' : 'Sprints'}</h3>
            </div>
            <div className="bento-emerald-icon-box">
              <FolderGit2 size={20} />
            </div>
          </div>
          <div className="bento-emerald-subrow">
            <span>{activeSprints[0]?.name || 'No active sprint'}</span>
            <span className="bento-emerald-badge">Collaborating</span>
          </div>
        </div>

        {/* Card 3: Personal Completion Gauge */}
        <div className="bento-card">
          <div className="bento-card-top">
            <span className="bento-card-title">Progress</span>
            <Link to={`/${workspaceId}/team`} className="bento-card-dots" title="Open Sprint Board">
              <ArrowUpRight size={15} />
            </Link>
          </div>
          <div className="bento-gauge-wrap">
            <div className="bento-gauge-semi">
              <div
                className="bento-gauge-arc"
                style={{ transform: `rotate(${-45 + Math.min(180, (metrics.pct / 100) * 180)}deg)` }}
              />
              <div className="bento-gauge-inner">
                <span className="bento-gauge-percent">{metrics.pct}%</span>
                <span className="bento-gauge-sub">Done</span>
              </div>
            </div>
            <div className="bento-gauge-legend">
              <div className="legend-item">
                <span className="legend-dot done" />
                <span>Done ({metrics.completed})</span>
              </div>
              <div className="legend-item">
                <span className="legend-dot in-progress" />
                <span>In Flight ({metrics.inFlight + metrics.inReview})</span>
              </div>
              <div className="legend-item">
                <span className="legend-dot todo" />
                <span>To do ({metrics.todo})</span>
              </div>
            </div>
          </div>
        </div>

        {/* Card 4: Personal Deadline Attention */}
        <div className={`bento-card bento-card--alert ${metrics.overdue > 0 ? 'has-overdue' : ''}`}>
          <div className="bento-card-top">
            <span className="bento-card-title">Overdue</span>
            <AlertTriangle size={16} color={metrics.overdue > 0 ? '#09090b' : '#71717a'} />
          </div>
          <div className="bento-stat-hero-row">
            <span className="bento-stat-hero-number">{metrics.overdue}</span>
            <span className="bento-stat-hero-label">Overdue</span>
          </div>
          <div className="bento-alert-tags-row">
            <button
              type="button"
              className={`bento-tag-btn ${metrics.dueSoon > 0 ? 'is-warning' : 'is-neutral'}`}
              onClick={() => { setActiveTab('tasks'); setQuickFilter('due_soon') }}
            >
              {metrics.dueSoon} Due Soon
            </button>
            <button
              type="button"
              className="bento-tag-btn is-neutral"
              onClick={() => { setActiveTab('tasks'); setQuickFilter('review') }}
            >
              {metrics.inReview} In Review
            </button>
          </div>
        </div>
      </section>

      {/* Row 2: Member Segmented Tabs */}
      <div className="bento-tab-strip">
        <div className="bento-tabs-left" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'tasks'}
            className={`bento-nav-tab ${activeTab === 'tasks' ? 'active' : ''}`}
            onClick={() => setActiveTab('tasks')}
          >
            <CheckSquare size={15} />
            <span>My Tasks</span>
            <span className="bento-tab-count">{myTasks.length}</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'sprints'}
            className={`bento-nav-tab ${activeTab === 'sprints' ? 'active' : ''}`}
            onClick={() => setActiveTab('sprints')}
          >
            <FolderGit2 size={15} />
            <span>My Sprints</span>
            <span className="bento-tab-count">{activeSprints.length}</span>
          </button>
        </div>
      </div>

      {/* Tab 1: My Tasks */}
      {activeTab === 'tasks' && (
        <section className="bento-stage-card">
          <div className="bento-filter-container">
            <div className="bento-filter-primary-tier">
              <div className="bento-search-box">
                <Search size={14} color="#94a3b8" />
                <input
                  type="text"
                  className="bento-search-field"
                  placeholder="Search my tasks or sprints..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>

              <select
                className="bento-select-pill"
                value={selectedSprintFilter}
                onChange={(e) => setSelectedSprintFilter(e.target.value)}
              >
                <option value="all">All Sprints</option>
                {sprints.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>

              <select
                className="bento-select-pill"
                value={selectedStatusFilter}
                onChange={(e) => setSelectedStatusFilter(e.target.value)}
              >
                <option value="all">All Statuses</option>
                <option value="todo">To Do</option>
                <option value="in_progress">In Progress</option>
                <option value="review">In Review</option>
                <option value="done">Completed</option>
              </select>

              <select
                className="bento-select-pill"
                value={selectedPriorityFilter}
                onChange={(e) => setSelectedPriorityFilter(e.target.value)}
              >
                <option value="all">All Priorities</option>
                <option value="critical">Critical</option>
                <option value="urgent">Urgent</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>

            <div className="bento-filter-chips-tier">
              <div className="bento-filter-pills-group">
                {[
                  { key: 'all', label: 'All' },
                  { key: 'due_soon', label: 'Due Soon' },
                  { key: 'overdue', label: 'Overdue' },
                  { key: 'in_progress', label: 'In Progress' },
                  { key: 'review', label: 'In Review' },
                  { key: 'done', label: 'Completed' }
                ].map((chip) => (
                  <button
                    key={chip.key}
                    type="button"
                    className={`bento-chip ${quickFilter === chip.key ? 'active' : ''}`}
                    onClick={() => setQuickFilter(chip.key)}
                  >
                    {chip.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="bento-table-wrap">
            <table className="bento-table">
              <thead>
                <tr>
                  <th style={{ width: '40%' }}>Task</th>
                  <th style={{ width: '18%' }}>Sprint</th>
                  <th style={{ width: '11%' }}>Priority</th>
                  <th style={{ width: '12%' }}>Due Date</th>
                  <th style={{ width: '12%' }}>Status</th>
                  <th style={{ width: '7%', textAlign: 'right' }}>Board</th>
                </tr>
              </thead>
              <tbody>
                {deadlinesLoading && myTasks.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="bento-empty-cell">
                      <p>Loading your assigned tasks...</p>
                    </td>
                  </tr>
                ) : filteredTasks.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="bento-empty-cell">
                      <Inbox size={32} color="#cbd5e1" style={{ margin: '0 auto 10px' }} />
                      <p>No personal tasks match your selected filters.</p>
                      {(searchQuery || selectedSprintFilter !== 'all' || selectedStatusFilter !== 'all' || selectedPriorityFilter !== 'all' || quickFilter !== 'all') ? (
                        <button
                          type="button"
                          className="bento-chip"
                          style={{ marginTop: '10px' }}
                          onClick={() => {
                            setSearchQuery('')
                            setSelectedSprintFilter('all')
                            setSelectedStatusFilter('all')
                            setSelectedPriorityFilter('all')
                            setQuickFilter('all')
                          }}
                        >
                          Reset filters
                        </button>
                      ) : canAddKanbanItems ? (
                        <button
                          type="button"
                          className="bento-chip active"
                          style={{ marginTop: '10px' }}
                          onClick={() => setIsNewTaskOpen(true)}
                        >
                          + Create task
                        </button>
                      ) : null}
                    </td>
                  </tr>
                ) : (
                  filteredTasks.map((t) => (
                    <tr key={t.id} className={t.isOverdue ? 'row-alert' : ''}>
                      <td>
                        <div className="bento-task-title-cell">
                          <span className="bento-task-title">{t.title}</span>
                          <div className="bento-task-tags">
                            {t.isOverdue && <span className="bento-micro-badge overdue">OVERDUE</span>}
                            {!t.isOverdue && t.isDueSoon && <span className="bento-micro-badge stalled">DUE SOON</span>}
                          </div>
                        </div>
                      </td>

                      <td>
                        <span className="bento-project-pill">{t.sprintName}</span>
                      </td>

                      <td>
                        <span className={`bento-priority-badge ${t.priorityLower}`}>
                          {t.priorityLower.toUpperCase()}
                        </span>
                      </td>

                      <td>
                        <span className={`bento-date-text ${t.isOverdue ? 'overdue' : ''}`}>
                          {formatDate(t.dueDate)}
                        </span>
                      </td>

                      <td>
                        <select
                          className={`bento-status-dropdown ${t.normalizedStatus}`}
                          value={t.normalizedStatus}
                          onChange={(e) => handleStatusChange(t.id, e.target.value)}
                        >
                          <option value="todo">To Do</option>
                          <option value="in_progress">In Progress</option>
                          <option value="review">In Review</option>
                          <option value="done">Completed</option>
                        </select>
                      </td>

                      <td style={{ textAlign: 'right' }}>
                        <Link
                          to={`/${workspaceId}/team`}
                          className="bento-icon-btn"
                          title="Open in Sprint Board"
                          style={{ display: 'inline-flex', textDecoration: 'none' }}
                        >
                          <Kanban size={14} />
                        </Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Tab 2: Active Sprints (Member Read-Only Overview) */}
      {activeTab === 'sprints' && (
        <section className="bento-stage-card">
          <div className="bento-stage-header">
            <div>
              <h2 className="bento-section-title">Active Sprints</h2>
            </div>
            <Link to={`/${workspaceId}/team`} className="bento-pill-action-btn primary" style={{ textDecoration: 'none' }}>
              <Kanban size={14} />
              <span>Open Sprint Board</span>
            </Link>
          </div>

          {sprintCards.length === 0 ? (
            <div className="bento-empty-cell" style={{ padding: '48px 24px' }}>
              <Inbox size={32} color="#cbd5e1" style={{ margin: '0 auto 10px' }} />
              <p>No active sprints in this workspace yet.</p>
            </div>
          ) : (
            <div className="bento-projects-grid">
              {sprintCards.map((s) => (
                <div key={s.id} className="bento-proj-card">
                  <div className="bento-proj-card-top">
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                        <h3 className="bento-proj-title">{s.name}</h3>
                        <span className={`bento-health-badge ${s.myOverdue > 0 ? 'at_risk' : 'on_track'}`}>
                          {s.myOverdue > 0 ? `${s.myOverdue} OVERDUE` : 'ON TRACK'}
                        </span>
                      </div>
                      {s.goal && <p className="bento-proj-goal">{s.goal}</p>}
                    </div>
                  </div>

                  <div className="bento-proj-meter-wrap">
                    <div className="bento-meter-bar">
                      <div
                        className="bento-meter-fill"
                        style={{
                          width: `${s.progress}%`,
                          background: s.myOverdue > 0 ? '#52525b' : '#09090b'
                        }}
                      />
                    </div>
                    <div className="bento-meter-labels">
                      <span><strong>{s.progress}%</strong> My Progress</span>
                      <span>{s.myDone} / {s.myTotal} my tasks</span>
                    </div>
                  </div>

                  <div className="bento-proj-meta-row">
                    <div>
                      <span className="bento-meta-lbl">Schedule</span>
                      <span className="bento-meta-val">
                        {formatDate(s.start_date || s.startDate)} &rarr; {formatDate(s.end_date || s.endDate)}
                      </span>
                    </div>
                    <div>
                      <span className="bento-meta-lbl">My Open</span>
                      <span className="bento-meta-val">
                        {Math.max(0, s.myTotal - s.myDone)} tasks
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {isNewTaskOpen && (
        <NewDeadlineModal
          members={members}
          currentUser={user}
          activeSprint={activeSprints[0] || sprints[0] || null}
          sprints={sprints}
          onClose={() => setIsNewTaskOpen(false)}
          onCreated={() => bentoLayout?.refreshWorkspace?.()}
        />
      )}
    </div>
  )
}
