import React, { useState, useEffect, useMemo, useCallback, useRef, createContext, useContext } from 'react'
import { NavLink, useLocation, useNavigate, Link } from 'react-router-dom'
import { useWorkspace } from '../lib/WorkspaceContext'
import { useAuth } from '../lib/AuthContext'
import { formatPlanBadge, getPlanLimits } from '../lib/plans'
import { fetchWorkspaceOverview, getCachedWorkspaceOverview, invalidateWorkspaceOverview } from '../lib/workspaceDataCache'
import { subscribeWorkspaceMembers, subscribeUserWorkspaces, createWorkspace, setActiveWorkspace } from '../lib/workspaces'
import { supabase } from '../lib/supabase'
import Paper5Logo from './Paper5Logo'
import NotificationBell from './NotificationBell'
import UserMenu from './UserMenu'
import NewDeadlineModal from './NewDeadlineModal'
import CreateProjectModal from './CreateProjectModal'
import {
  LayoutGrid,
  Kanban,
  GitBranch,
  Calendar,
  TrendingUp,
  Settings,
  Plug,
  HelpCircle,
  RefreshCw,
  Plus,
  Download,
  ChevronRight,
  SlidersHorizontal,
  CheckSquare,
  ExternalLink,
  Sparkles,
  PanelLeftClose,
  PanelLeftOpen,
  Layers,
  ChevronDown,
  ArrowLeftRight
} from 'lucide-react'
import './AdminCommandCenter.css'
import './WorkspaceBentoLayout.css'

export const WorkspaceBentoContext = createContext(null)
export const useWorkspaceBento = () => useContext(WorkspaceBentoContext)

export default function WorkspaceBentoLayout({ children }) {
  const {
    workspaceId,
    workspace,
    workspaceRole,
    isAdmin,
    isOwner,
    canAddKanbanItems,
    canManageSettings,
    hasPermission,
    planId,
    planBadge,
    onlineUsers: contextOnlineUsers = [],
    onlineUserIds: contextOnlineUserIds,
    onlineCount: contextOnlineCount
  } = useWorkspace()
  const { user, userData } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()

  const isPrivilegedRole = Boolean(isAdmin || isOwner)
  const canCreateProject = isPrivilegedRole || (typeof hasPermission === 'function' && hasPermission('sprints.manage'))
  const canCreateTask = isPrivilegedRole || Boolean(canAddKanbanItems)
  const canOpenSettings = isPrivilegedRole || Boolean(canManageSettings)

  // Modals, Popovers & Collapsible Sidebar
  const [isNewTaskOpen, setIsNewTaskOpen] = useState(false)
  const [isNewProjectOpen, setIsNewProjectOpen] = useState(false)
  const [isOnlinePopoverOpen, setIsOnlinePopoverOpen] = useState(false)
  const [userWorkspaces, setUserWorkspaces] = useState([])
  const [isWsMenuOpen, setIsWsMenuOpen] = useState(false)
  const [showInlineCreateWs, setShowInlineCreateWs] = useState(false)
  const [newWsName, setNewWsName] = useState('')
  const [isCreatingWs, setIsCreatingWs] = useState(false)
  const [createWsError, setCreateWsError] = useState('')
  const wsMenuRef = useRef(null)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try {
      return localStorage.getItem('p5_sidebar_collapsed') === 'true'
    } catch {
      return false
    }
  })

  const userId = user?.id || user?.uid

  useEffect(() => {
    if (!userId) return
    return subscribeUserWorkspaces(userId, setUserWorkspaces)
  }, [userId])

  useEffect(() => {
    if (!isWsMenuOpen) return
    const handleOutside = (e) => {
      if (wsMenuRef.current && !wsMenuRef.current.contains(e.target)) {
        setIsWsMenuOpen(false)
        setShowInlineCreateWs(false)
        setCreateWsError('')
      }
    }
    const handleEsc = (e) => {
      if (e.key === 'Escape') {
        setIsWsMenuOpen(false)
        setShowInlineCreateWs(false)
        setCreateWsError('')
      }
    }
    document.addEventListener('mousedown', handleOutside)
    window.addEventListener('keydown', handleEsc)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      window.removeEventListener('keydown', handleEsc)
    }
  }, [isWsMenuOpen])

  const additionalWorkspaces = useMemo(
    () => (userWorkspaces || []).filter((w) => w.workspaceId !== workspaceId && w.id !== workspaceId),
    [userWorkspaces, workspaceId]
  )

  const handleSwitchWorkspace = async (targetWsId) => {
    if (!targetWsId || targetWsId === workspaceId) return
    setIsWsMenuOpen(false)
    setShowInlineCreateWs(false)
    try {
      if (userId) await setActiveWorkspace(userId, targetWsId).catch(() => {})
      localStorage.setItem('current_workspace_id', targetWsId)
    } catch {}
    navigate(`/${targetWsId}`)
  }

  const handleCreateWorkspaceInline = async (e) => {
    e.preventDefault()
    const trimmed = newWsName.trim()
    if (!trimmed || !userId || isCreatingWs) return
    const activeTier = (userData?.subscription_tier || planId || 'starter').toLowerCase()
    const limits = getPlanLimits(activeTier)
    const ownedCount = (userWorkspaces || []).filter((w) => w.role === 'owner' || w.role === 'admin').length
    if (ownedCount >= limits.maxWorkspaces) {
      setCreateWsError(`Workspace limit (${limits.maxWorkspaces}) reached on ${activeTier.toUpperCase()} plan.`)
      return
    }
    setCreateWsError('')
    setIsCreatingWs(true)
    try {
      const cycle = userData?.billing_interval || 'monthly'
      const newId = await createWorkspace(userId, user.email, trimmed, '2-5', 'kanban', false, activeTier, cycle)
      setNewWsName('')
      setShowInlineCreateWs(false)
      setIsWsMenuOpen(false)
      navigate(`/${newId}`)
    } catch (err) {
      setCreateWsError(err?.message || 'Could not create workspace.')
    } finally {
      setIsCreatingWs(false)
    }
  }

  const toggleSidebar = useCallback(() => {
    setSidebarCollapsed((prev) => {
      const next = !prev
      try {
        localStorage.setItem('p5_sidebar_collapsed', String(next))
      } catch {}
      return next
    })
  }, [])

  // Real-time Presence
  const onlineUserIds = contextOnlineUserIds || new Set()

  // Workspace cached data for topbar modals, presence, and child views
  const [overviewData, setOverviewData] = useState(() => getCachedWorkspaceOverview(workspaceId))
  const [teamMembers, setTeamMembers] = useState(() => getCachedWorkspaceOverview(workspaceId)?.members || [])
  const [projects, setProjects] = useState(() => getCachedWorkspaceOverview(workspaceId)?.sprints || [])

  const fetchWorkspaceData = useCallback(async (force = false) => {
    if (!workspaceId) return
    try {
      if (isPrivilegedRole) {
        const json = await fetchWorkspaceOverview(workspaceId, { force })
        if (json) {
          setOverviewData(json)
          setTeamMembers(json.members || [])
          setProjects(json.sprints || [])
        }
      } else {
        // Member role: fetch only member-accessible sprints via Supabase RLS (no /api/admin 403)
        const { data: sprintsData } = await supabase
          .from('sprints')
          .select('id, workspace_id, name, status, start_date, end_date, goal, archived')
          .eq('workspace_id', workspaceId)
          .order('created_at', { ascending: false })
        if (Array.isArray(sprintsData)) setProjects(sprintsData)
      }
    } catch (_) {}
  }, [workspaceId, isPrivilegedRole])

  useEffect(() => {
    fetchWorkspaceData()
  }, [fetchWorkspaceData])

  useEffect(() => {
    if (!workspaceId || isPrivilegedRole) return
    return subscribeWorkspaceMembers(workspaceId, (members) => {
      if (Array.isArray(members)) setTeamMembers(members)
    })
  }, [workspaceId, isPrivilegedRole])

  // Listen for cross-component workspace updates
  useEffect(() => {
    const handleWorkspaceUpdated = () => {
      invalidateWorkspaceOverview(workspaceId)
      fetchWorkspaceData(true)
    }
    window.addEventListener('p5:workspace-updated', handleWorkspaceUpdated)
    window.addEventListener('sprintos:data-sync', handleWorkspaceUpdated)
    window.addEventListener('sprintos:deadlines-updated', handleWorkspaceUpdated)
    return () => {
      window.removeEventListener('p5:workspace-updated', handleWorkspaceUpdated)
      window.removeEventListener('sprintos:data-sync', handleWorkspaceUpdated)
      window.removeEventListener('sprintos:deadlines-updated', handleWorkspaceUpdated)
    }
  }, [fetchWorkspaceData, workspaceId])

  // Real-time Supabase sync across all team members in this workspace
  useEffect(() => {
    if (!workspaceId) return
    let timer = null
    const triggerSync = () => {
      if (timer) clearTimeout(timer)
      timer = setTimeout(() => {
        invalidateWorkspaceOverview(workspaceId)
        fetchWorkspaceData(true)
      }, 350)
    }

    const channel = supabase
      .channel(`ws-live-${workspaceId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'deadlines', filter: `workspace_id=eq.${workspaceId}` }, triggerSync)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'sprints', filter: `workspace_id=eq.${workspaceId}` }, triggerSync)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'workspace_members', filter: `workspace_id=eq.${workspaceId}` }, triggerSync)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'workspaces', filter: `id=eq.${workspaceId}` }, triggerSync)
      .subscribe()

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') triggerSync()
    }
    document.addEventListener('visibilitychange', handleVisibility)

    return () => {
      if (timer) clearTimeout(timer)
      document.removeEventListener('visibilitychange', handleVisibility)
      supabase.removeChannel(channel)
    }
  }, [workspaceId, fetchWorkspaceData])

  // Member online check
  const isMemberOnline = useCallback((member) => {
    if (!member) return false
    const memberId = member.userId || member.id
    const memberEmail = (member.email || '').toLowerCase().trim()
    const currentUserId = user?.id
    const currentUserEmail = (user?.email || '').toLowerCase().trim()

    if (currentUserId && (memberId === currentUserId || memberEmail === currentUserEmail)) return true
    return onlineUserIds.has(memberId) || onlineUserIds.has(memberEmail)
  }, [onlineUserIds, user])

  const onlineList = useMemo(() => {
    if (contextOnlineUsers && contextOnlineUsers.length > 0) return contextOnlineUsers
    if (user) {
      return [{
        userId: user.id,
        email: user.email,
        name: user.displayName || user.email?.split('@')[0] || 'You',
        role: workspace?.role || 'Owner',
        isCurrent: true
      }]
    }
    return []
  }, [contextOnlineUsers, user, workspace])

  const onlineCount = onlineList.length

  // Keyboard navigation shortcuts (⌘1 - ⌘5, ⌘B sidebar toggle)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey) {
        if (e.key === 'b' || e.key === 'B') { e.preventDefault(); toggleSidebar(); return }
        if (e.key === '1') { e.preventDefault(); navigate(`/${workspaceId}`) }
        if (e.key === '2') { e.preventDefault(); navigate(`/${workspaceId}/team`) }
        if (e.key === '3') { e.preventDefault(); navigate(`/${workspaceId}/workflow`) }
        if (e.key === '4') { e.preventDefault(); navigate(`/${workspaceId}/meeting`) }
        if (e.key === '5' && isPrivilegedRole) { e.preventDefault(); navigate(`/${workspaceId}/analytics`) }
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [workspaceId, navigate, toggleSidebar, isPrivilegedRole])

  // Dynamic header metadata based on current sub-path
  const headerMeta = useMemo(() => {
    const p = location.pathname.replace(new RegExp(`^/${workspaceId}`), '') || '/'
    if (p === '/' || p === '') {
      const fullName = (user?.user_metadata?.full_name || user?.user_metadata?.name || '').trim()
      const fallback = user?.user_metadata?.first_name || (user?.email ? user.email.split('@')[0] : 'Admin')
      const formatted = fullName || (fallback.charAt(0).toUpperCase() + fallback.slice(1))
      return { isOverview: true, title: `Hello, ${formatted}` }
    }
    if (p.startsWith('/team')) return { isOverview: false, title: 'Sprint Board' }
    if (p.startsWith('/workflow')) return { isOverview: false, title: 'Workflows' }
    if (p.startsWith('/meeting')) return { isOverview: false, title: 'Meetings' }
    if (p.startsWith('/analytics')) return { isOverview: false, title: 'Analytics' }
    if (p.startsWith('/settings')) return { isOverview: false, title: 'Settings' }
    if (p.startsWith('/integrations')) return { isOverview: false, title: 'Integrations' }
    if (p.startsWith('/profile')) return { isOverview: false, title: 'Profile' }
    return { isOverview: false, title: workspace?.name || 'Workspace' }
  }, [location.pathname, workspaceId, user, workspace])

  const [digestBanner, setDigestBanner] = useState('')
  const [reportsMenuOpen, setReportsMenuOpen] = useState(false)

  const handleShareReport = async () => {
    try {
      const { data: sess } = await supabase.auth.getSession()
      const token = sess?.session?.access_token
      if (!token || !workspaceId) return
      const res = await fetch('/api/send-digest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ workspaceId, mode: 'share_link' })
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok || !json.reportUrl) throw new Error(json.error || 'Could not generate report link.')
      await navigator.clipboard?.writeText(json.reportUrl).catch(() => {})
      setDigestBanner(`Live report link copied: ${json.reportUrl}`)
      setTimeout(() => setDigestBanner(''), 6000)
    } catch (err) {
      setDigestBanner(err?.message || 'Failed to generate live report link.')
      setTimeout(() => setDigestBanner(''), 5000)
    }
  }

  const handleSendDigestNow = async () => {
    try {
      const { data: sess } = await supabase.auth.getSession()
      const token = sess?.session?.access_token
      if (!token || !workspaceId) return
      const res = await fetch('/api/send-digest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ workspaceId, postToChannels: true })
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(json.error || 'Failed to send digest.')
      setDigestBanner(json.emailSent ? `Shipped Digest sent to ${json.recipient}!` : `Digest ready! Report: ${json.reportUrl}`)
      setTimeout(() => setDigestBanner(''), 6000)
    } catch (err) {
      setDigestBanner(err?.message || 'Failed to send Shipped Digest.')
      setTimeout(() => setDigestBanner(''), 5000)
    }
  }

  const handleExportCSV = async () => {
    try {
      const { data: sess } = await supabase.auth.getSession()
      const token = sess?.session?.access_token
      const res = await fetch(
        `/api/admin?workspaceId=${encodeURIComponent(workspaceId)}&action=export&type=tasks`,
        {
          credentials: 'include',
          headers: token ? { Authorization: `Bearer ${token}` } : {}
        }
      )
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.error || 'Failed to export tasks CSV.')
      }
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `paper5-workspace-tasks-${new Date().toISOString().slice(0, 10)}.csv`
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
    } catch (err) {
      setDigestBanner(err?.message || 'Failed to export tasks CSV.')
      setTimeout(() => setDigestBanner(''), 5000)
    }
  }

  const contextValue = useMemo(() => ({
    openNewTask: () => setIsNewTaskOpen(true),
    openNewProject: () => setIsNewProjectOpen(true),
    refreshWorkspace: () => {
      invalidateWorkspaceOverview(workspaceId)
      return fetchWorkspaceData(true)
    },
    overviewData,
    teamMembers,
    projects
  }), [fetchWorkspaceData, workspaceId, overviewData, teamMembers, projects])

  return (
    <WorkspaceBentoContext.Provider value={contextValue}>
      <div className="bento-canvas">
        <div className={`bento-shell ${sidebarCollapsed ? 'sidebar-collapsed' : 'sidebar-expanded'}`}>
          {/* ─────────────────────────────────────────────────────────────
               COLLAPSIBLE LEFT SIDEBAR NAVIGATION
          ───────────────────────────────────────────────────────────── */}
          <aside className={`bento-left-dock ${sidebarCollapsed ? 'collapsed' : 'expanded'}`}>
            <div className="dock-top-group">
              <div className="dock-brand-row">
                <Link to={`/${workspaceId}`} className="dock-brand-link" title="Paper5 Workspace">
                  <span className="dock-brand-icon">
                    <Paper5Logo size={17} decorative />
                  </span>
                  <span className="dock-brand-text">Paper5</span>
                </Link>
                <button
                  type="button"
                  className="dock-collapse-btn"
                  onClick={toggleSidebar}
                  aria-label={sidebarCollapsed ? 'Expand sidebar (Ctrl+B)' : 'Collapse sidebar (Ctrl+B)'}
                  title={sidebarCollapsed ? 'Expand sidebar (⌘B)' : 'Collapse sidebar (⌘B)'}
                >
                  {sidebarCollapsed ? <PanelLeftOpen size={15} /> : <PanelLeftClose size={15} />}
                </button>
              </div>

              <nav className="dock-nav-items">
                {/* Switch / Create Workspace anchored at top of sidebar */}
                <div className={`dock-ws-switcher ${isWsMenuOpen ? 'open' : ''}`} ref={wsMenuRef}>
                  <button
                    type="button"
                    className={`dock-btn dock-ws-trigger ${isWsMenuOpen ? 'active' : ''}`}
                    onClick={() => {
                      setIsWsMenuOpen((prev) => !prev)
                      setShowInlineCreateWs(false)
                      setCreateWsError('')
                    }}
                    aria-expanded={isWsMenuOpen}
                    aria-label="Switch or Create Workspace"
                  >
                    <ArrowLeftRight size={17} />
                    <span className="dock-label">Switch / Create</span>
                    <ChevronDown size={13} className={`dock-ws-chevron ${isWsMenuOpen ? 'rotated' : ''}`} />
                    <span className="dock-tooltip">Switch / Create Workspace</span>
                  </button>

                  {isWsMenuOpen && (
                    <div className="dock-ws-submenu" role="menu">
                      <div className="dock-ws-list">
                        {additionalWorkspaces.length === 0 ? (
                          <div className="dock-ws-empty">No other workspaces</div>
                        ) : (
                          additionalWorkspaces.map((ws) => (
                            <button
                              key={ws.workspaceId || ws.id}
                              type="button"
                              role="menuitem"
                              className="dock-ws-item"
                              onClick={() => handleSwitchWorkspace(ws.workspaceId || ws.id)}
                              title={ws.name || 'Workspace'}
                            >
                              <span className="dock-ws-avatar">
                                {(ws.name || 'W').charAt(0).toUpperCase()}
                              </span>
                              <span className="dock-ws-name">{ws.name || 'Workspace'}</span>
                            </button>
                          ))
                        )}
                      </div>

                      <div className="dock-ws-divider" />

                      {!showInlineCreateWs ? (
                        <button
                          type="button"
                          className="dock-ws-create-btn"
                          onClick={() => {
                            setShowInlineCreateWs(true)
                            setCreateWsError('')
                          }}
                        >
                          <Plus size={13} />
                          <span>Create Workspace</span>
                        </button>
                      ) : (
                        <form className="dock-ws-create-form" onSubmit={handleCreateWorkspaceInline}>
                          <input
                            type="text"
                            className="dock-ws-input"
                            placeholder="Workspace name..."
                            value={newWsName}
                            onChange={(e) => setNewWsName(e.target.value)}
                            autoFocus
                            disabled={isCreatingWs}
                            maxLength={60}
                          />
                          {createWsError && (
                            <div className="dock-ws-error">
                              <span>{createWsError}</span>
                              {createWsError.includes('limit') && (
                                <Link to={`/${workspaceId}/settings`} className="dock-ws-upgrade-link" onClick={() => setIsWsMenuOpen(false)}>
                                  Upgrade
                                </Link>
                              )}
                            </div>
                          )}
                          <div className="dock-ws-form-actions">
                            <button
                              type="button"
                              className="dock-ws-cancel"
                              onClick={() => {
                                setShowInlineCreateWs(false)
                                setNewWsName('')
                                setCreateWsError('')
                              }}
                              disabled={isCreatingWs}
                            >
                              Cancel
                            </button>
                            <button
                              type="submit"
                              className="dock-ws-submit"
                              disabled={!newWsName.trim() || isCreatingWs}
                            >
                              {isCreatingWs ? 'Creating...' : 'Create'}
                            </button>
                          </div>
                        </form>
                      )}
                    </div>
                  )}
                </div>

                <div className="dock-nav-divider" />

                <NavLink
                  to={`/${workspaceId}`}
                  end
                  className={({ isActive }) => `dock-btn ${isActive ? 'active' : ''}`}
                  aria-label={isPrivilegedRole ? 'Admin Overview & Telemetry' : 'My Focus Dashboard'}
                >
                  <LayoutGrid size={19} />
                  <span className="dock-label">Overview</span>
                  <span className="dock-tooltip">{isPrivilegedRole ? 'Overview (⌘1)' : 'My Dashboard (⌘1)'}</span>
                </NavLink>

                <NavLink
                  to={`/${workspaceId}/team`}
                  className={({ isActive }) => `dock-btn ${isActive ? 'active' : ''}`}
                  aria-label="Sprint Board & Tasks"
                >
                  <Kanban size={19} />
                  <span className="dock-label">Sprint Board</span>
                  <span className="dock-tooltip">Sprint Board (⌘2)</span>
                </NavLink>

                <NavLink
                  to={`/${workspaceId}/workflow`}
                  className={({ isActive }) => `dock-btn ${isActive ? 'active' : ''}`}
                  aria-label="Agile Workflows"
                >
                  <GitBranch size={19} />
                  <span className="dock-label">Workflows</span>
                  <span className="dock-tooltip">Workflows (⌘3)</span>
                </NavLink>

                <NavLink
                  to={`/${workspaceId}/meeting`}
                  className={({ isActive }) => `dock-btn ${isActive ? 'active' : ''}`}
                  aria-label="Sync Meetings"
                >
                  <Calendar size={19} />
                  <span className="dock-label">Meetings</span>
                  <span className="dock-tooltip">Meetings (⌘4)</span>
                </NavLink>

                {isPrivilegedRole && (
                  <NavLink
                    to={`/${workspaceId}/analytics`}
                    className={({ isActive }) => `dock-btn ${isActive ? 'active' : ''}`}
                    aria-label="Velocity & Analytics"
                  >
                    <TrendingUp size={19} />
                    <span className="dock-label">Velocity</span>
                    <span className="dock-tooltip">Analytics (⌘5)</span>
                  </NavLink>
                )}

                <div className="dock-nav-divider" />

                <NavLink
                  to={`/${workspaceId}/integrations`}
                  className={({ isActive }) => `dock-btn ${isActive ? 'active' : ''}`}
                  aria-label="API Studio & Integrations"
                >
                  <Plug size={19} />
                  <span className="dock-label">API Studio</span>
                  <span className="dock-tooltip">Integrations</span>
                </NavLink>

                {canOpenSettings && (
                  <NavLink
                    to={`/${workspaceId}/settings`}
                    className={({ isActive }) => `dock-btn ${isActive ? 'active' : ''}`}
                    aria-label="Workspace Settings"
                  >
                    <Settings size={19} />
                    <span className="dock-label">Settings</span>
                    <span className="dock-tooltip">Settings</span>
                  </NavLink>
                )}
              </nav>
            </div>

            <div className="dock-bottom-group">
              <button
                type="button"
                className="dock-btn"
                onClick={() => {
                  fetchWorkspaceData()
                  window.dispatchEvent(new CustomEvent('p5:workspace-updated'))
                }}
                aria-label="Refresh Workspace"
              >
                <RefreshCw size={18} />
                <span className="dock-label">Refresh</span>
                <span className="dock-tooltip">Refresh Workspace</span>
              </button>

              <Link
                to="/docs/api"
                className="dock-btn"
                aria-label="Help & Documentation"
              >
                <HelpCircle size={19} />
                <span className="dock-label">Docs &amp; Help</span>
                <span className="dock-tooltip">Docs &amp; Help</span>
              </Link>
            </div>
          </aside>

          {/* ─────────────────────────────────────────────────────────────
               MAIN STAGE
          ───────────────────────────────────────────────────────────── */}
          <main className="bento-main-stage">
            {/* ── TOP HEADER ── */}
            <header className="bento-top-header">
              <div>
                <div className="bento-header-title-row">
                  <h1 className="bento-greeting">
                    {headerMeta.title}
                  </h1>
                  <span className="bento-workspace-badge">
                    <Layers size={12} strokeWidth={2.1} />
                    <span>{workspace?.name || 'Workspace'}</span>
                  </span>
                  {workspace?.is_active === false && (
                    <span className="bento-plan-badge" style={{ background: '#fee2e2', color: '#991b1b', border: '1px solid #fca5a5' }}>
                      INACTIVE
                    </span>
                  )}
                </div>
                {workspace?.is_active === false && (
                  <div style={{
                    background: '#fffbeb',
                    border: '1px solid #fde68a',
                    borderRadius: '8px',
                    padding: '6px 10px',
                    margin: '6px 0 0',
                    color: '#92400e',
                    fontSize: '12px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px'
                  }}>
                    <span><strong>Read-Only Mode:</strong> This workspace is currently inactive under your plan limits. Data is preserved.</span>
                    {isOwner && (
                      <Link to="/workspaces?picker=true" style={{ color: '#4f46e5', fontWeight: 700, textDecoration: 'underline', marginLeft: 'auto' }}>
                        Manage Workspaces
                      </Link>
                    )}
                  </div>
                )}
              </div>

              {/* Right Topbar Tools: Team Capsule, Actions, User */}
              <div className="bento-topbar-right">
                {/* Team Members Horizontal Capsule with Interactive Popover */}
                <div style={{ position: 'relative' }}>
                  <div
                    className="bento-team-capsule"
                    onClick={() => setIsOnlinePopoverOpen(prev => !prev)}
                    title="Click to view online team members"
                  >
                    <span className="bento-live-pulse-dot" />
                    <span className="bento-online-count-lbl">{onlineCount} Online</span>
                    <div className="bento-team-avatars-row">
                      {onlineList.slice(0, 6).map((m, idx) => (
                        <div
                          key={m.userId || m.email || idx}
                          className="bento-member-circle-avatar online"
                          title={`${m.name || m.email} (${m.role || 'Member'}) — Online now`}
                          style={{
                            background: m.avatarUrl ? `url(${m.avatarUrl}) center/cover` : ['#09090b', '#27272a', '#52525b'][idx % 3]
                          }}
                        >
                          {!m.avatarUrl && (m.name || m.email || 'M').charAt(0).toUpperCase()}
                        </div>
                      ))}
                      {onlineList.length > 6 && (
                        <span className="bento-team-overflow">+{onlineList.length - 6}</span>
                      )}
                    </div>
                    <ChevronRight size={14} color="#71717a" />
                  </div>

                  {/* Dropdown Scrollable Bento Card */}
                  {isOnlinePopoverOpen && (
                    <div className="bento-online-popover-card">
                      <div className="bento-online-popover-header">
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span className="bento-live-pulse-dot" />
                          <span className="bento-online-popover-title" style={{ fontSize: '13px', fontWeight: 700 }}>
                            Online Team ({onlineCount})
                          </span>
                        </div>
                        <button
                          type="button"
                          className="bento-popover-close-btn"
                          onClick={(e) => { e.stopPropagation(); setIsOnlinePopoverOpen(false); }}
                        >
                          &times;
                        </button>
                      </div>

                      <div className="bento-online-popover-scroll">
                        {onlineList.map((m) => (
                          <div key={m.userId || m.email} className="bento-presence-user-row">
                            <div className="bento-presence-avatar-wrap">
                              <div
                                className="bento-presence-avatar"
                                style={{
                                  background: m.avatarUrl ? `url(${m.avatarUrl}) center/cover` : '#18181b'
                                }}
                              >
                                {!m.avatarUrl && (m.name || m.email || 'U').charAt(0).toUpperCase()}
                              </div>
                              <span className="bento-presence-dot" />
                            </div>
                            <div className="bento-presence-meta">
                              <div className="bento-presence-name-row">
                                <span className="bento-presence-name">
                                  {m.name || m.email} {m.userId === user?.id ? '(You)' : ''}
                                </span>
                                <span className="bento-presence-role">{m.role || 'Member'}</span>
                              </div>
                              <span className="bento-presence-status">Online now</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Admin Governance Reports & Export Dropdown */}
                {isPrivilegedRole && (
                  <div style={{ position: 'relative' }}>
                    <button
                      type="button"
                      className="bento-pill-action-btn"
                      onClick={() => setReportsMenuOpen((v) => !v)}
                      title="Reports, Digest & Export"
                    >
                      <Download size={14} />
                      <span>Reports</span>
                    </button>

                    {reportsMenuOpen && (
                      <div
                        onClick={() => setReportsMenuOpen(false)}
                        style={{
                          position: 'absolute',
                          right: 0,
                          top: 'calc(100% + 8px)',
                          width: '220px',
                          background: 'var(--surface-1, #FFFFFF)',
                          border: '1px solid var(--border-soft, #E2E8F0)',
                          borderRadius: '14px',
                          boxShadow: '0 12px 32px rgba(15, 23, 42, 0.12)',
                          padding: '6px',
                          zIndex: 60,
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '2px'
                        }}
                      >
                        <button
                          type="button"
                          className="bento-reports-menu-item"
                          onClick={handleSendDigestNow}
                          style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 10px', borderRadius: '8px', border: 'none', background: 'transparent', cursor: 'pointer', fontSize: '12.5px', fontWeight: 600, color: 'var(--text, #09090b)', textAlign: 'left' }}
                        >
                          <Sparkles size={14} color="#18181b" />
                          <span>Send Shipped Digest</span>
                        </button>
                        <button
                          type="button"
                          className="bento-reports-menu-item"
                          onClick={handleShareReport}
                          style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 10px', borderRadius: '8px', border: 'none', background: 'transparent', cursor: 'pointer', fontSize: '12.5px', fontWeight: 600, color: 'var(--text, #09090b)', textAlign: 'left' }}
                        >
                          <ExternalLink size={14} color="#18181b" />
                          <span>Copy Live Sprint Link</span>
                        </button>
                        <div style={{ height: '1px', background: 'var(--border-soft, #e4e4e7)', margin: '2px 4px' }} />
                        <button
                          type="button"
                          className="bento-reports-menu-item"
                          onClick={handleExportCSV}
                          style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 10px', borderRadius: '8px', border: 'none', background: 'transparent', cursor: 'pointer', fontSize: '12.5px', fontWeight: 600, color: 'var(--text, #09090b)', textAlign: 'left' }}
                        >
                          <Download size={14} color="#52525b" />
                          <span>Export Tasks CSV</span>
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {canCreateProject && (
                  <button
                    type="button"
                    className="bento-pill-action-btn secondary"
                    onClick={() => setIsNewProjectOpen(true)}
                  >
                    <Plus size={14} />
                    <span>New Project</span>
                  </button>
                )}

                {canCreateTask ? (
                  <button
                    type="button"
                    className="bento-pill-action-btn primary"
                    onClick={() => setIsNewTaskOpen(true)}
                  >
                    <CheckSquare size={14} />
                    <span>New Task</span>
                  </button>
                ) : (
                  <Link
                    to={`/${workspaceId}/team`}
                    className="bento-pill-action-btn primary"
                    style={{ textDecoration: 'none' }}
                  >
                    <Kanban size={14} />
                    <span>Sprint Board</span>
                  </Link>
                )}

                {/* Notifications & User Menu */}
                <span className="bento-topbar-divider" aria-hidden="true" />
                <div className="bento-topbar-user-group">
                  <NotificationBell currentUser={user} />
                  <UserMenu compact />
                </div>
              </div>
            </header>

            {digestBanner && (
              <div style={{ marginBottom: '12px', padding: '10px 14px', borderRadius: '10px', background: '#fafafa', border: '1px solid #e4e4e7', color: '#09090b', fontSize: '12.5px', fontWeight: 600 }}>
                {digestBanner}
              </div>
            )}

            {/* ── ROUTE BODY ── */}
            <div className="bento-route-body">
              {children}
            </div>
          </main>
        </div>

        {/* Global Modals */}
        {isNewTaskOpen && (
          <NewDeadlineModal
            members={teamMembers}
            currentUser={user}
            activeSprint={projects.find((p) => p.status === 'active') || projects[0] || null}
            sprints={projects}
            onClose={() => setIsNewTaskOpen(false)}
            onCreated={() => {
              fetchWorkspaceData()
              window.dispatchEvent(new CustomEvent('p5:workspace-updated'))
            }}
          />
        )}

        {isNewProjectOpen && (
          <CreateProjectModal
            existingCount={projects.length}
            members={teamMembers}
            onClose={() => setIsNewProjectOpen(false)}
            onCreated={() => {
              fetchWorkspaceData()
              window.dispatchEvent(new CustomEvent('p5:workspace-updated'))
            }}
          />
        )}
      </div>
    </WorkspaceBentoContext.Provider>
  )
}
