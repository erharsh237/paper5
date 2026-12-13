import React, { useState, useEffect, useCallback } from 'react'
import { createPortal } from 'react-dom'
import {
  Bot,
  RefreshCw,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  Users,
  Plus,
  X,
  Sparkles,
  PackageCheck,
  Loader2
} from 'lucide-react'

const ENV_PAPERCLIP_URL = (import.meta.env?.VITE_PAPERCLIP_URL || '').trim().replace(/\/+$/, '')
const IS_LOCALHOST =
  typeof window !== 'undefined' &&
  ['localhost', '127.0.0.1', '::1'].includes(window.location.hostname)
const PAPERCLIP_ORIGIN = ENV_PAPERCLIP_URL || (IS_LOCALHOST ? 'http://localhost:3100' : 'https://papermate.paper5.co')
const PAPERCLIP_API_BASE = ENV_PAPERCLIP_URL
  ? ENV_PAPERCLIP_URL
  : IS_LOCALHOST
    ? '/paperclip-api'
    : 'https://papermate.paper5.co'

const FULL_SAAS_TEAM_PRESET = [
  {
    name: 'CEO & Product Lead',
    role: 'ceo',
    title: 'Chief Executive Officer',
    capabilities: 'Product strategy, roadmap prioritization, OKRs, and delegating tasks across engineering, design, QA, and growth.',
    reportsToKey: null,
    canCreateAgents: true
  },
  {
    name: 'CTO & Architect',
    role: 'cto',
    title: 'Chief Technology Officer',
    capabilities: 'System architecture, database migrations, security audits, API design, and pull request review.',
    reportsToKey: 'ceo',
    canCreateAgents: true
  },
  {
    name: 'Full-Stack Engineer',
    role: 'engineer',
    title: 'Senior Full-Stack Engineer',
    capabilities: 'Frontend React/Tailwind UI, serverless API endpoints, Supabase queries, and end-to-end feature implementation.',
    reportsToKey: 'cto',
    canCreateAgents: false
  },
  {
    name: 'Product Designer',
    role: 'designer',
    title: 'Principal Product Designer',
    capabilities: 'UI/UX design, conversion copywriting, component consistency, and responsive dark/light polish.',
    reportsToKey: 'ceo',
    canCreateAgents: false
  },
  {
    name: 'QA & Security Reviewer',
    role: 'qa',
    title: 'QA & Security Engineer',
    capabilities: 'Verification, regression testing, auth/RBAC checks, and release readiness audits.',
    reportsToKey: 'cto',
    canCreateAgents: false
  },
  {
    name: 'Growth & Lifecycle Lead',
    role: 'cmo',
    title: 'Head of Growth',
    capabilities: 'Onboarding email sequences, activation funnels, SEO landing pages, and retention campaigns.',
    reportsToKey: 'ceo',
    canCreateAgents: false
  }
]

const ANTIGRAVITY_ADAPTER_CONFIG = {
  model: 'gemini-4-hydrogen-high',
  provider: 'acpx',
  acpxAgent: 'antigravity',
  lifecycleMode: 'per_turn',
  acpxPermissionMode: 'approve-all'
}

async function fetchPaperclipJson(path, options = {}) {
  const res = await fetch(`${PAPERCLIP_API_BASE}${path}`, {
    cache: 'no-store',
    credentials: PAPERCLIP_API_BASE.startsWith('http') ? 'include' : 'same-origin',
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(options.headers || {})
    }
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error(data?.error || data?.message || `Papermate returned HTTP ${res.status}`)
  }
  return data
}

export function PaperclipStudio() {
  const [status, setStatus] = useState('checking') // checking | online | offline
  const [companies, setCompanies] = useState([])
  const [selectedCompanyId, setSelectedCompanyId] = useState('')
  const [agents, setAgents] = useState([])
  const [issues, setIssues] = useState([])
  const [routeKey, setRouteKey] = useState('home')
  const [iframeVersion, setIframeVersion] = useState(0)

  // Pre-made team modal state
  const [teamModalOpen, setTeamModalOpen] = useState(false)
  const [catalogTeams, setCatalogTeams] = useState([])
  const [installedCatalogIds, setInstalledCatalogIds] = useState(new Set())
  const [installingId, setInstallingId] = useState('')
  const [installNotice, setInstallNotice] = useState(null)

  const loadTelemetry = useCallback(async () => {
    try {
      const health = await fetchPaperclipJson('/api/health')
      if (health?.status !== 'ok') {
        setStatus('offline')
        return
      }
      setStatus('online')

      const companyList = await fetchPaperclipJson('/api/companies?scope=accessible').catch(() => [])
      const safeCompanies = Array.isArray(companyList) ? companyList : []
      setCompanies(safeCompanies)

      const activeId = (selectedCompanyId && safeCompanies.some((c) => c.id === selectedCompanyId))
        ? selectedCompanyId
        : (safeCompanies[0]?.id || '')
      if (activeId && activeId !== selectedCompanyId) {
        setSelectedCompanyId(activeId)
      }

      if (activeId) {
        const [agentList, issueList] = await Promise.all([
          fetchPaperclipJson(`/api/companies/${activeId}/agents`).catch(() => []),
          fetchPaperclipJson(`/api/companies/${activeId}/issues?limit=25`).catch(() => [])
        ])
        setAgents(Array.isArray(agentList) ? agentList : [])
        setIssues(Array.isArray(issueList) ? issueList : [])
      } else {
        setAgents([])
        setIssues([])
      }
    } catch {
      setStatus('offline')
    }
  }, [selectedCompanyId])

  const loadTeamsCatalog = useCallback(async () => {
    if (!selectedCompanyId) return
    try {
      const [cat, installed] = await Promise.all([
        fetchPaperclipJson('/api/teams/catalog').catch(() => []),
        fetchPaperclipJson(`/api/companies/${selectedCompanyId}/teams/catalog/installed`).catch(() => [])
      ])
      setCatalogTeams(Array.isArray(cat) ? cat : [])
      const installedSet = new Set(
        (Array.isArray(installed) ? installed : [])
          .map((item) => item.catalogTeamId || item.catalogId || item.id)
          .filter(Boolean)
      )
      setInstalledCatalogIds(installedSet)
    } catch (_) {}
  }, [selectedCompanyId])

  useEffect(() => {
    loadTelemetry()
  }, [loadTelemetry])

  useEffect(() => {
    const onMessage = (event) => {
      if (event?.origin && event.origin !== PAPERCLIP_ORIGIN) return
      const msgType = event?.data?.type
      if (msgType === 'papermate:open-team-modal') {
        setInstallNotice(null)
        setTeamModalOpen(true)
      } else if (msgType === 'papermate:reload') {
        loadTelemetry()
        setIframeVersion((v) => v + 1)
      }
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [loadTelemetry])

  useEffect(() => {
    if (teamModalOpen && status === 'online') {
      loadTeamsCatalog()
    }
  }, [teamModalOpen, status, loadTeamsCatalog])

  useEffect(() => {
    function onEsc(e) {
      if (e.key === 'Escape' && teamModalOpen) setTeamModalOpen(false)
    }
    window.addEventListener('keydown', onEsc)
    return () => window.removeEventListener('keydown', onEsc)
  }, [teamModalOpen])

  useEffect(() => {
    const intervalMs = status === 'online' ? 15000 : 5000
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        loadTelemetry()
      }
    }, intervalMs)
    return () => clearInterval(timer)
  }, [status, loadTelemetry])

  async function handleInstallFullSaasTeam() {
    if (!selectedCompanyId) return
    setInstallingId('full-saas-preset')
    setInstallNotice(null)
    try {
      const existingAgents = await fetchPaperclipJson(`/api/companies/${selectedCompanyId}/agents`).catch(() => [])
      const existingByName = new Map(
        (Array.isArray(existingAgents) ? existingAgents : []).map((a) => [String(a.name || '').trim().toLowerCase(), a])
      )
      const defaultEnvId = (Array.isArray(existingAgents) ? existingAgents : []).find((a) => a.defaultEnvironmentId)?.defaultEnvironmentId || null

      const createdIdsByRole = {}
      for (const a of Array.isArray(existingAgents) ? existingAgents : []) {
        if (a.role && !createdIdsByRole[a.role]) createdIdsByRole[a.role] = a.id
      }

      let createdCount = 0
      let skippedCount = 0

      for (const member of FULL_SAAS_TEAM_PRESET) {
        const existing = existingByName.get(member.name.toLowerCase())
        if (existing) {
          createdIdsByRole[member.role] = existing.id
          skippedCount += 1
          continue
        }

        const reportsTo = member.reportsToKey ? (createdIdsByRole[member.reportsToKey] || null) : null
        const created = await fetchPaperclipJson(`/api/companies/${selectedCompanyId}/agents`, {
          method: 'POST',
          body: JSON.stringify({
            name: member.name,
            role: member.role,
            title: member.title,
            capabilities: member.capabilities,
            reportsTo,
            adapterType: 'paperclip_runner',
            runner: 'paperclip',
            adapterConfig: ANTIGRAVITY_ADAPTER_CONFIG,
            runtimeConfig: {
              heartbeat: {
                enabled: false,
                cooldownSec: 10,
                intervalSec: 300,
                wakeOnDemand: true,
                maxConcurrentRuns: 20,
                skipTimerWhenNoActionableWork: true
              },
              aiConnection: {
                mode: 'responsible_user',
                method: 'subscription',
                provider: 'google'
              }
            },
            ...(defaultEnvId ? { defaultEnvironmentId: defaultEnvId } : {}),
            permissions: {
              canCreateAgents: member.canCreateAgents,
              canCreateSkills: member.canCreateAgents
            }
          })
        })
        if (created?.id) {
          createdIdsByRole[member.role] = created.id
        }
        createdCount += 1
      }

      setInstallNotice({
        type: 'success',
        text: `Full SaaS Team deployed: ${createdCount} agent${createdCount === 1 ? '' : 's'} created${skippedCount ? `, ${skippedCount} already existed` : ''}.`
      })
      setRouteKey('agents')
      setIframeVersion((v) => v + 1)
      await loadTelemetry()
    } catch (err) {
      setInstallNotice({ type: 'error', text: err?.message || 'Failed to deploy Full SaaS Team.' })
    } finally {
      setInstallingId('')
    }
  }

  async function handleInstallCatalogTeam(team) {
    if (!selectedCompanyId || !team?.id) return
    setInstallingId(team.id)
    setInstallNotice(null)
    try {
      const adapterOverrides = {}
      for (const slug of team.agentSlugs || []) {
        adapterOverrides[slug] = {
          runner: 'paperclip',
          adapterType: 'paperclip_runner',
          adapterConfig: ANTIGRAVITY_ADAPTER_CONFIG
        }
      }

      await fetchPaperclipJson(
        `/api/companies/${selectedCompanyId}/teams/catalog/${encodeURIComponent(team.id)}/install`,
        {
          method: 'POST',
          body: JSON.stringify({
            collisionStrategy: 'skip',
            adapterOverrides
          })
        }
      )

      setInstallNotice({
        type: 'success',
        text: `Installed "${team.name}" (${team.counts?.agents || 0} agents) configured for Antigravity.`
      })
      setRouteKey('agents')
      setIframeVersion((v) => v + 1)
      await Promise.all([loadTelemetry(), loadTeamsCatalog()])
    } catch (err) {
      setInstallNotice({ type: 'error', text: err?.message || `Failed to install ${team.name}.` })
    } finally {
      setInstallingId('')
    }
  }

  const selectedCompany = companies.find((c) => c.id === selectedCompanyId) || companies[0] || null
  const prefix = selectedCompany?.issuePrefix || ''

  const quickRoutes = [
    { id: 'home', label: 'Workspace', path: prefix ? `/${prefix}` : '/' },
    { id: 'agents', label: 'Agents', path: prefix ? `/${prefix}/agents` : '/agents' },
    { id: 'tasks', label: 'Tasks', path: prefix ? `/${prefix}/issues` : '/issues' },
    { id: 'approvals', label: 'Approvals', path: prefix ? `/${prefix}/approvals` : '/approvals' },
    { id: 'connectors', label: 'Connectors', path: prefix ? `/${prefix}/apps` : '/apps' },
    { id: 'onboarding', label: 'Onboarding', path: '/onboarding' }
  ]

  const currentRoute = quickRoutes.find((r) => r.id === routeKey) || quickRoutes[0]
  const iframeSrc = `${PAPERCLIP_ORIGIN}${currentRoute.path}`
  const activeIssuesCount = issues.filter((i) => i.status === 'in_progress').length

  return (
    <div className="flex flex-col h-[calc(100vh-5.5rem)] min-h-[700px]">
      {/* Maximized Embedded Workspace or Offline State */}
      <div className="flex-1 bg-white rounded-2xl border border-black/[0.06] shadow-sm overflow-hidden flex flex-col min-h-0">
        {status === 'offline' ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600">
              <AlertCircle className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-slate-900">
              {IS_LOCALHOST ? 'Papermate server is not running on port 3100' : `Papermate server is not reachable at ${PAPERCLIP_ORIGIN}`}
            </h3>
            <p className="text-xs text-slate-500 max-w-md">
              {IS_LOCALHOST ? (
                <>Start everything together in one terminal from <code className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-800">e:\sprintos</code> using:</>
              ) : (
                <>Ensure Papermate and its Cloudflare Tunnel are running locally with:</>
              )}
            </p>
            <code className="px-3 py-1.5 rounded-xl bg-slate-900 text-slate-100 text-xs font-mono">
              npm run start:all
            </code>
            <button
              type="button"
              onClick={loadTelemetry}
              className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Check again</span>
            </button>
          </div>
        ) : (
          <iframe
            key={`${currentRoute.id}-${selectedCompanyId}-${iframeVersion}`}
            src={iframeSrc}
            title="Papermate AI Workspace"
            className="w-full h-full border-0 flex-1 bg-[#090B10]"
            allow="clipboard-read; clipboard-write"
          />
        )}
      </div>

      {/* Pre-Made SaaS Teams Installer Modal (click outside to close) */}
      {teamModalOpen && typeof document !== 'undefined' && createPortal(
        <div
          className="fixed inset-0 z-[9999] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setTeamModalOpen(false)
          }}
        >
          <div
            className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200/80 overflow-hidden flex flex-col max-h-[88vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center">
                  <Users className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Pre-Made SaaS Teams for Papermate</h3>
                  <p className="text-xs text-slate-500">
                    Deploy coordinated agents straight into <strong>{selectedCompany?.name || 'paper5'}</strong> on Antigravity.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setTeamModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-6">
              {installNotice && (
                <div className={`p-3 rounded-xl text-xs font-medium border ${
                  installNotice.type === 'error'
                    ? 'bg-rose-50 border-rose-200 text-rose-700'
                    : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                }`}>
                  {installNotice.text}
                </div>
              )}

              {/* Recommended 1-Click Full SaaS Team */}
              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200/90 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-indigo-600">
                      <Sparkles className="w-3.5 h-3.5" />
                      Recommended • 6-Agent SaaS Org Chart
                    </div>
                    <h4 className="text-base font-bold text-slate-900 mt-1">Full SaaS Team (Antigravity Ready)</h4>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Creates a complete reporting hierarchy using your existing Antigravity runtime without duplicating existing agents.
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={Boolean(installingId)}
                    onClick={handleInstallFullSaasTeam}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 disabled:opacity-50 shrink-0"
                  >
                    {installingId === 'full-saas-preset' ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Deploying…</span>
                      </>
                    ) : (
                      <>
                        <Plus className="w-3.5 h-3.5" />
                        <span>Deploy 6-Agent Team</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                  {FULL_SAAS_TEAM_PRESET.map((m) => (
                    <div key={m.name} className="p-3 rounded-xl bg-white border border-slate-200/80">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-slate-900">{m.name}</span>
                        <span className="px-1.5 py-0.5 rounded bg-slate-100 text-[10px] font-mono uppercase text-slate-600">
                          {m.role}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 mt-1 line-clamp-2">{m.capabilities}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Paperclip Built-in Catalog Teams */}
              <div className="space-y-3">
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Papermate Built-in Catalog Teams ({catalogTeams.length})
                  </h4>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Includes starter projects, skills, and routines overridden to run on Antigravity.
                  </p>
                </div>

                <div className="space-y-2.5">
                  {catalogTeams.map((team) => {
                    const isInstalled = installedCatalogIds.has(team.id)
                    const isBusy = installingId === team.id
                    return (
                      <div
                        key={team.id}
                        className="p-4 rounded-xl bg-slate-50/80 border border-slate-200/80 flex flex-wrap items-center justify-between gap-3"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-bold text-slate-900">{team.name}</span>
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase bg-slate-200/70 text-slate-700">
                              {team.category}
                            </span>
                            {isInstalled && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700">
                                <PackageCheck className="w-3 h-3" /> Installed
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-500 mt-1">{team.description}</p>
                          <div className="text-[11px] font-mono text-slate-400 mt-1.5">
                            {team.counts?.agents || 0} agents · {team.counts?.projects || 0} projects · {team.counts?.routines || 0} routines
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={Boolean(installingId)}
                          onClick={() => handleInstallCatalogTeam(team)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-50 shrink-0"
                        >
                          {isBusy ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              <span>Installing…</span>
                            </>
                          ) : (
                            <span>{isInstalled ? 'Re-install / Sync' : 'Install Team'}</span>
                          )}
                        </button>
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  )
}
