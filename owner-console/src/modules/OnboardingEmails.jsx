import React, { useState, useEffect, useCallback } from 'react'
import { createPortal } from 'react-dom'
import {
  Mail,
  RefreshCw,
  CheckCircle2,
  SkipForward,
  AlertCircle,
  Clock,
  Search,
  UserX,
  Sparkles,
  ListChecks,
  History,
  LayoutTemplate,
  Eye,
  X
} from 'lucide-react'
import { ownerApi } from '../lib/api'
import { useRealtimeRefresh } from '../lib/useRealtimeRefresh'

const STEP_SKIP_HINTS = {
  1: 'Always sent immediately on signup',
  2: 'Skipped if GitHub repo is already connected',
  3: 'Skipped if workspace already has >1 member or pending invite',
  4: 'Skipped if Slack or Discord webhook is configured',
  5: 'Skipped if a client sprint report token already exists',
  6: 'Sent to all eligible users on Day 10',
  7: 'Final founder check-in on Day 14'
}

const CATEGORY_META = {
  all: { label: 'All Templates', pill: 'bg-slate-100 text-slate-700' },
  onboarding: { label: 'Onboarding (7)', pill: 'bg-indigo-50 text-indigo-700' },
  lifecycle: { label: 'Lifecycle & Growth', pill: 'bg-blue-50 text-blue-700' },
  retention: { label: 'Retention & Win-Back', pill: 'bg-amber-50 text-amber-700' },
  security: { label: 'Security', pill: 'bg-emerald-50 text-emerald-700' },
  special: { label: 'Holiday Specials', pill: 'bg-rose-50 text-rose-700' },
  transactional: { label: 'Transactional (6)', pill: 'bg-slate-100 text-slate-700' }
}

function formatDateTime(val) {
  if (!val) return '—'
  try {
    return new Date(val).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  } catch (_) {
    return '—'
  }
}

function StepPill({ stepNum, entry }) {
  if (!entry) {
    return (
      <span
        title={`Step ${stepNum}: Pending`}
        className="w-7 h-7 inline-flex items-center justify-center rounded-lg text-xs font-semibold bg-slate-100 text-slate-400 border border-slate-200/80"
      >
        {stepNum}
      </span>
    )
  }

  if (entry.status === 'sent') {
    return (
      <span
        title={`Step ${stepNum}: Sent ${formatDateTime(entry.sentAt)}${entry.resendId ? ` (${entry.resendId})` : ''}`}
        className="w-7 h-7 inline-flex items-center justify-center rounded-lg text-xs font-semibold bg-emerald-600 text-white"
      >
        {stepNum}
      </span>
    )
  }

  if (entry.status === 'skipped') {
    return (
      <span
        title={`Step ${stepNum}: Skipped (${entry.skipReason || 'condition met'})`}
        className="w-7 h-7 inline-flex items-center justify-center rounded-lg text-xs font-semibold bg-slate-800 text-white"
      >
        {stepNum}
      </span>
    )
  }

  return (
    <span
      title={`Step ${stepNum}: Failed (${entry.skipReason || 'unknown error'})`}
      className="w-7 h-7 inline-flex items-center justify-center rounded-lg text-xs font-semibold bg-rose-600 text-white"
    >
      {stepNum}
    </span>
  )
}

function UserStatusBadge({ user }) {
  if (user.unsubscribed) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-600">
        <UserX className="w-3.5 h-3.5" /> Unsubscribed
      </span>
    )
  }
  if (user.nextAction === 'send' && user.nextStep) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-indigo-50 text-indigo-700 border border-indigo-200/70">
        <Clock className="w-3.5 h-3.5" /> Step {user.nextStep} queued
      </span>
    )
  }
  if (user.nextAction === 'cooldown') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200/70">
        <Clock className="w-3.5 h-3.5" /> 20h cooldown
      </span>
    )
  }
  if (user.completedSteps >= 7) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200/70">
        <CheckCircle2 className="w-3.5 h-3.5" /> Complete
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-600">
      <SkipForward className="w-3.5 h-3.5" /> Waiting schedule
    </span>
  )
}

export function OnboardingEmails() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [activeTab, setActiveTab] = useState('users')
  const [search, setSearch] = useState('')
  const [tplCategory, setTplCategory] = useState('all')
  const [tplSearch, setTplSearch] = useState('')
  const [previewTpl, setPreviewTpl] = useState(null)

  const loadOverview = useCallback(async (silent = false) => {
    if (!silent) setLoading(true)
    setError('')
    try {
      const res = await ownerApi('onboarding.overview')
      setData(res)
    } catch (err) {
      setError(err?.message || 'Failed to load onboarding email telemetry.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadOverview()
  }, [loadOverview])

  useEffect(() => {
    function onEsc(e) {
      if (e.key === 'Escape' && previewTpl) setPreviewTpl(null)
    }
    window.addEventListener('keydown', onEsc)
    return () => window.removeEventListener('keydown', onEsc)
  }, [previewTpl])

  useRealtimeRefresh(() => {
    loadOverview(true)
  }, ['onboarding_email_logs', 'lifecycle_email_logs', 'users'])

  const config = data?.config || {}
  const kpis = data?.kpis || {}
  const steps = data?.steps || []
  const users = data?.users || []
  const recentLogs = data?.recentLogs || []
  const templateCatalog = data?.templateCatalog || []

  const filteredUsers = users.filter((u) => {
    const q = search.trim().toLowerCase()
    if (!q) return true
    return (
      String(u.email || '').toLowerCase().includes(q) ||
      String(u.name || '').toLowerCase().includes(q)
    )
  })

  const filteredTemplates = templateCatalog.filter((t) => {
    if (tplCategory !== 'all' && t.category !== tplCategory) return false
    const q = tplSearch.trim().toLowerCase()
    if (!q) return true
    return (
      String(t.name || '').toLowerCase().includes(q) ||
      String(t.subject || '').toLowerCase().includes(q) ||
      String(t.triggerLabel || '').toLowerCase().includes(q)
    )
  })

  if (loading && !data) {
    return (
      <div className="py-20 flex items-center justify-center">
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <RefreshCw className="w-4 h-4 animate-spin text-slate-900" />
          <span>Loading email automation telemetry...</span>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => loadOverview(false)}
            className="px-3 py-1 rounded-lg bg-white border border-rose-200 text-rose-700 font-semibold hover:bg-rose-100/50"
          >
            Retry
          </button>
        </div>
      )}

      {/* Top Bento Row: Dark Automation Hero + Sender Config Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 bg-[#0D111A] text-white p-6 sm:p-7 rounded-2xl border border-white/[0.08] shadow-sm flex flex-col justify-between relative overflow-hidden">
          <div className="absolute right-0 top-0 w-72 h-72 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

          <div className="flex items-start justify-between gap-4 relative">
            <div>
              <div className="inline-flex items-center gap-1.5 text-[10px] uppercase font-mono tracking-wider text-emerald-400 font-semibold mb-2">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                Automated Mailer • {kpis.totalTemplates || templateCatalog.length || 30} Templates Active
              </div>
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                {kpis.totalSent || 0} lifecycle emails delivered automatically
              </h2>
              <p className="text-xs text-slate-400 mt-1.5 max-w-lg leading-relaxed">
                Welcome fires on signup. Onboarding, retention, plan nudges, and Christmas / New Year specials run automatically daily at 10:00 UTC.
              </p>
            </div>

            <button
              type="button"
              onClick={() => loadOverview(false)}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/15 text-xs font-medium text-white transition-colors shrink-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>

          <div className="grid grid-cols-3 gap-4 mt-8 pt-6 border-t border-white/[0.08] relative">
            <div>
              <div className="text-2xl sm:text-3xl font-extrabold font-mono text-white">
                {kpis.eligibleActive || 0}
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                Active tracked ({kpis.unsubscribedCount || 0} opted out)
              </div>
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-extrabold font-mono text-white">
                {kpis.totalSkipped || 0}
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">Smart skipped</div>
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-extrabold font-mono text-white">
                {kpis.completionRate || 0}%
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                Core 7-step done · {kpis.totalFailed || 0} failed
              </div>
            </div>
          </div>
        </div>

        {/* Right Card: Pipeline & Sender Status */}
        <div className="lg:col-span-5 bg-white p-6 rounded-2xl border border-black/[0.06] shadow-xs flex flex-col justify-between gap-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-slate-900 text-white flex items-center justify-center">
                <Mail className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Automation Health</h3>
                <p className="text-[11px] text-slate-500">Runtime sender &amp; schedule configuration</p>
              </div>
            </div>

            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold ${
              config.resendConfigured && config.cronSecretConfigured
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                : 'bg-amber-50 text-amber-700 border border-amber-200'
            }`}>
              <span className={`w-1.5 h-1.5 rounded-full ${
                config.resendConfigured && config.cronSecretConfigured ? 'bg-emerald-500' : 'bg-amber-500'
              }`} />
              {config.resendConfigured && config.cronSecretConfigured ? 'Healthy' : 'Check Env'}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
              <div className="text-[11px] text-slate-400 font-medium">Resend API</div>
              <div className={`font-semibold mt-0.5 ${config.resendConfigured ? 'text-emerald-700' : 'text-rose-600'}`}>
                {config.resendConfigured ? 'Configured' : 'Missing key'}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
              <div className="text-[11px] text-slate-400 font-medium">Cron Auth</div>
              <div className={`font-semibold mt-0.5 ${config.cronSecretConfigured ? 'text-emerald-700' : 'text-amber-700'}`}>
                {config.cronSecretConfigured ? 'CRON_SECRET set' : 'Missing in env'}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
              <div className="text-[11px] text-slate-400 font-medium">From Address</div>
              <div className="font-semibold text-slate-900 mt-0.5 truncate" title={config.fromEmail}>
                {config.fromEmail || '—'}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
              <div className="text-[11px] text-slate-400 font-medium">Lifecycle Log Table</div>
              <div className={`font-semibold mt-0.5 ${config.lifecycleTableReady ? 'text-emerald-700' : 'text-amber-700'}`}>
                {config.lifecycleTableReady ? 'Ready (30 templates)' : 'Run SQL migration'}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="bg-white rounded-2xl border border-black/[0.06] shadow-xs overflow-hidden">
        <div className="px-6 pt-4 pb-3 border-b border-slate-100 flex flex-wrap items-center justify-between gap-4">
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100/90 flex-wrap">
            <button
              type="button"
              onClick={() => setActiveTab('users')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'users'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <ListChecks className="w-3.5 h-3.5" />
              <span>Users &amp; Progress ({users.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('templates')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'templates'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <LayoutTemplate className="w-3.5 h-3.5" />
              <span>Template Library ({templateCatalog.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('sequence')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'sequence'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Core 7-Step Funnel</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('logs')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'logs'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <History className="w-3.5 h-3.5" />
              <span>Delivery Log ({recentLogs.length})</span>
            </button>
          </div>

          {activeTab === 'users' && (
            <div className="flex items-center gap-4 flex-wrap">
              <div className="hidden sm:flex items-center gap-3 text-[11px] text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-emerald-600" />Sent
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-slate-800" />Skipped
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-rose-600" />Failed
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-slate-200" />Pending
                </span>
              </div>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search user email..."
                  className="pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-900 w-56 focus:outline-none focus:border-slate-400"
                />
              </div>
            </div>
          )}

          {activeTab === 'templates' && (
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={tplSearch}
                onChange={(e) => setTplSearch(e.target.value)}
                placeholder="Search templates or subjects..."
                className="pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-900 w-60 focus:outline-none focus:border-slate-400"
              />
            </div>
          )}
        </div>

        {/* Tab 1: Users & Progress */}
        {activeTab === 'users' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] uppercase tracking-wider text-slate-400 bg-slate-50/50">
                  <th className="py-3 px-6 font-semibold">User</th>
                  <th className="py-3 px-4 font-semibold">Signed Up</th>
                  <th className="py-3 px-4 font-semibold">Onboarding (1–7)</th>
                  <th className="py-3 px-4 font-semibold">Last Sent</th>
                  <th className="py-3 px-6 font-semibold text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-slate-400">
                      No tracked users match your filter.
                    </td>
                  </tr>
                ) : (
                  filteredUsers.map((u) => (
                    <tr key={u.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-6">
                        <div className="font-semibold text-slate-900">{u.email}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">{u.name}</div>
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 whitespace-nowrap">
                        {formatDateTime(u.createdAt)}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-1.5">
                          {[1, 2, 3, 4, 5, 6, 7].map((stepNum) => (
                            <StepPill key={stepNum} stepNum={stepNum} entry={u.steps?.[stepNum]} />
                          ))}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 whitespace-nowrap">
                        {formatDateTime(u.lastSentAt)}
                      </td>
                      <td className="py-3.5 px-6 text-right whitespace-nowrap">
                        <UserStatusBadge user={u} />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Tab 2: Template Library (All 30 Templates + Visual HTML Preview) */}
        {activeTab === 'templates' && (
          <div className="p-6 space-y-5">
            <div className="flex items-center gap-2 flex-wrap">
              {[
                { id: 'all', label: `All (${templateCatalog.length})` },
                { id: 'onboarding', label: 'Onboarding (7)' },
                { id: 'lifecycle', label: 'Lifecycle & Growth' },
                { id: 'retention', label: 'Retention & Win-Back' },
                { id: 'security', label: 'Security' },
                { id: 'special', label: 'Holiday Specials (Christmas & NY)' },
                { id: 'transactional', label: 'Transactional (6)' }
              ].map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setTplCategory(cat.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                    tplCategory === cat.id
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredTemplates.map((t) => {
                const catMeta = CATEGORY_META[t.category] || CATEGORY_META.lifecycle
                return (
                  <div
                    key={t.key}
                    className="p-4 rounded-xl bg-slate-50/70 border border-slate-200/80 flex flex-col justify-between gap-3 hover:border-slate-300 transition-colors"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${catMeta.pill}`}>
                          {t.category === 'special' ? 'Holiday Special' : t.category}
                        </span>
                        <span className="text-[11px] font-mono text-slate-500">{t.triggerLabel}</span>
                      </div>
                      <div className="text-sm font-bold text-slate-900">{t.name}</div>
                      <div className="text-xs text-slate-600 line-clamp-2">{t.subject}</div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-slate-200/70">
                      <div className="text-[11px] font-mono text-slate-500">
                        {t.sentCount !== null ? (
                          <span>
                            <strong className="text-emerald-700">{t.sentCount}</strong> sent · {t.skippedCount} skip
                          </span>
                        ) : (
                          <span>Event-triggered</span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => setPreviewTpl(t)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Preview</span>
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* Tab 3: Core 7-Step Sequence */}
        {activeTab === 'sequence' && (
          <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
            {steps.map((s) => (
              <div
                key={s.step}
                className="p-4 rounded-xl bg-slate-50/80 border border-slate-200/80 flex items-start justify-between gap-4"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="inline-flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-md bg-slate-900 text-white text-[10px] font-bold uppercase tracking-wider">
                      Step {s.step}
                    </span>
                    <span className="text-[11px] font-semibold text-indigo-600 font-mono">
                      Day {s.minAgeDays}
                    </span>
                  </div>
                  <div className="text-sm font-bold text-slate-900 leading-snug">{s.subject}</div>
                  <div className="text-xs text-slate-500">{STEP_SKIP_HINTS[s.step] || s.headline}</div>
                </div>

                <div className="flex flex-col items-end gap-1 shrink-0 text-xs font-mono">
                  <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 font-semibold">
                    {s.sentCount} sent
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-slate-200/70 text-slate-600">
                    {s.skippedCount} skipped
                  </span>
                  {s.failedCount > 0 && (
                    <span className="px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 font-semibold">
                      {s.failedCount} failed
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Tab 4: Delivery Log */}
        {activeTab === 'logs' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] uppercase tracking-wider text-slate-400 bg-slate-50/50">
                  <th className="py-3 px-6 font-semibold">Time</th>
                  <th className="py-3 px-4 font-semibold">Recipient</th>
                  <th className="py-3 px-4 font-semibold">Template</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-6 font-semibold">Resend ID / Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentLogs.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-slate-400">
                      No email deliveries recorded yet.
                    </td>
                  </tr>
                ) : (
                  recentLogs.map((l) => (
                    <tr key={l.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-6 text-slate-500 whitespace-nowrap">{formatDateTime(l.sentAt)}</td>
                      <td className="py-3 px-4 font-medium text-slate-900">{l.email}</td>
                      <td className="py-3 px-4 text-slate-700">{l.stepLabel || `Step ${l.step}`}</td>
                      <td className="py-3 px-4">
                        <span className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                          l.status === 'sent'
                            ? 'bg-emerald-50 text-emerald-700'
                            : l.status === 'skipped'
                              ? 'bg-slate-100 text-slate-700'
                              : 'bg-rose-50 text-rose-700'
                        }`}>
                          {l.status}
                        </span>
                      </td>
                      <td className="py-3 px-6 font-mono text-[11px] text-slate-500">
                        {l.resendId || l.skipReason || '—'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Read-Only HTML Template Preview Modal (click outside to close) */}
      {previewTpl && typeof document !== 'undefined' && createPortal(
        <div
          className="fixed inset-0 z-[9999] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPreviewTpl(null)
          }}
        >
          <div
            className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-sm font-bold text-slate-900 truncate">{previewTpl.name}</div>
                <div className="text-xs text-slate-500 truncate">
                  Subject: <strong className="text-slate-700">{previewTpl.subject}</strong> · {previewTpl.triggerLabel}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPreviewTpl(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-slate-100 flex-1 overflow-hidden">
              <iframe
                title={`Preview ${previewTpl.name}`}
                srcDoc={previewTpl.previewHtml || ''}
                sandbox=""
                className="w-full h-[65vh] border-0 bg-slate-50"
              />
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  )
}
