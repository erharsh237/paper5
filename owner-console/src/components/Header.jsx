import React, { useState, useEffect, useRef } from 'react'
import {
  Search,
  RefreshCw,
  LogOut,
  ChevronDown,
  Users,
  Briefcase,
  Mail,
  CreditCard,
  TrendingUp,
  BarChart3,
  Database,
  Activity,
  LifeBuoy,
  Flag,
  Megaphone,
  ShieldAlert,
  KeyRound,
  Menu,
  X
} from 'lucide-react'
import { ThemeToggle } from './ThemeToggle'

const NAV_GROUPS = [
  { id: 'command-center', name: 'Home' },
  {
    id: 'customers',
    name: 'Customers',
    items: [
      { id: 'users', name: 'Users', desc: 'Accounts, overrides & bans', icon: Users },
      { id: 'workspaces', name: 'Workspaces', desc: 'Tenants, plans & quotas', icon: Briefcase },
      { id: 'onboarding', name: 'Onboarding Emails', desc: 'Automated 7-step Resend drip', icon: Mail },
      { id: 'billing', name: 'Billing', desc: 'Subscriptions, MRR & invoices', icon: CreditCard },
      { id: 'growth', name: 'Growth', desc: 'Conversion & ARPU', icon: TrendingUp }
    ]
  },
  {
    id: 'insights',
    name: 'Insights',
    items: [
      { id: 'analytics', name: 'Analytics', desc: 'Platform KPIs & GA4 traffic', icon: BarChart3 },
      { id: 'database', name: 'Database', desc: 'Tables & live records', icon: Database },
      { id: 'health', name: 'System Health', desc: 'Latency & runtime checks', icon: Activity }
    ]
  },
  {
    id: 'operations',
    name: 'Operations',
    items: [
      { id: 'support', name: 'Support', desc: 'Customer tickets & triage', icon: LifeBuoy },
      { id: 'flags', name: 'Feature Flags', desc: 'Rollout switches & rules', icon: Flag },
      { id: 'announcements', name: 'Announcements', desc: 'In-app platform banners', icon: Megaphone }
    ]
  },
  {
    id: 'security-group',
    name: 'Security',
    items: [
      { id: 'security', name: 'Security & Logs', desc: 'Rate limits & access blocks', icon: ShieldAlert },
      { id: 'rbac', name: 'Admins & Audit', desc: 'Roles, admins & audit trail', icon: KeyRound }
    ]
  },
  { id: 'paperclip', name: 'PaperMate AI' }
]

export function Header({
  currentModule,
  onSelectModule,
  adminProfile,
  onLogout,
  onRefresh,
  isRefreshing,
  onOpenCommandPalette,
  onOpenPasskeys,
  dbLatency
}) {
  const [openMenu, setOpenMenu] = useState(null)
  const [userDropdown, setUserDropdown] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const navRef = useRef(null)
  const userMenuRef = useRef(null)
  const navCloseTimerRef = useRef(null)
  const userCloseTimerRef = useRef(null)

  function openNavMenu(groupId) {
    if (navCloseTimerRef.current) {
      clearTimeout(navCloseTimerRef.current)
      navCloseTimerRef.current = null
    }
    setOpenMenu(groupId)
  }

  function scheduleCloseNavMenu() {
    if (navCloseTimerRef.current) clearTimeout(navCloseTimerRef.current)
    navCloseTimerRef.current = setTimeout(() => {
      setOpenMenu(null)
    }, 120)
  }

  function openUserDropdown() {
    if (userCloseTimerRef.current) {
      clearTimeout(userCloseTimerRef.current)
      userCloseTimerRef.current = null
    }
    setUserDropdown(true)
  }

  function scheduleCloseUserDropdown() {
    if (userCloseTimerRef.current) clearTimeout(userCloseTimerRef.current)
    userCloseTimerRef.current = setTimeout(() => {
      setUserDropdown(false)
    }, 120)
  }

  useEffect(() => {
    return () => {
      if (navCloseTimerRef.current) clearTimeout(navCloseTimerRef.current)
      if (userCloseTimerRef.current) clearTimeout(userCloseTimerRef.current)
    }
  }, [])

  useEffect(() => {
    function handleOutsideClick(e) {
      if (navRef.current && !navRef.current.contains(e.target)) {
        setOpenMenu(null)
      }
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setUserDropdown(false)
      }
    }
    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        setOpenMenu(null)
        setUserDropdown(false)
        setMobileMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutsideClick)
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [])

  function selectModule(moduleId) {
    onSelectModule(moduleId)
    setOpenMenu(null)
    setUserDropdown(false)
    setMobileMenuOpen(false)
  }

  return (
    <header className="h-16 px-4 sm:px-6 lg:px-8 border-b border-black/[0.06] bg-white sticky top-0 z-30">
      <div className="max-w-[1720px] mx-auto w-full h-full flex items-center justify-between gap-4">
        {/* Brand Logo */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            className="md:hidden p-1.5 rounded-lg text-slate-600 hover:bg-slate-100"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
          <div
            className="flex items-center cursor-pointer select-none"
            onClick={() => selectModule('command-center')}
          >
            <span className="font-bold text-base tracking-tight text-slate-900 hover:text-slate-700 transition-colors whitespace-nowrap">
              Paper5
            </span>
          </div>
        </div>

        {/* Center Floating Pill Navigation with Submenus */}
        <nav ref={navRef} className="hidden md:flex items-center justify-center min-w-0">
          <div className="pill-navbar">
            {NAV_GROUPS.map((group) => {
              const hasSubmenu = Array.isArray(group.items) && group.items.length > 0
              const isDirectActive = !hasSubmenu && currentModule === group.id
              const isGroupActive = hasSubmenu && group.items.some((item) => item.id === currentModule)
              const isActive = isDirectActive || isGroupActive
              const isOpen = openMenu === group.id

              if (!hasSubmenu) {
                return (
                  <button
                    key={group.id}
                    type="button"
                    onClick={() => selectModule(group.id)}
                    className={`pill-nav-item ${isActive ? 'active' : ''}`}
                  >
                    {group.name}
                  </button>
                )
              }

              const activeChild = group.items.find((item) => item.id === currentModule)

              return (
                <div
                  key={group.id}
                  className="relative"
                  onMouseEnter={() => openNavMenu(group.id)}
                  onMouseLeave={scheduleCloseNavMenu}
                >
                  <button
                    type="button"
                    onClick={() => (isOpen ? setOpenMenu(null) : openNavMenu(group.id))}
                    className={`pill-nav-item inline-flex items-center gap-1 ${isActive ? 'active' : ''}`}
                  >
                    <span>{group.name}</span>
                    {activeChild && (
                      <span className={`text-[10px] font-semibold px-1.5 py-0.2 rounded-full ${isActive ? 'bg-slate-900/10 text-slate-700' : 'bg-white/10 text-slate-300'}`}>
                        {activeChild.name.replace(' Emails', '')}
                      </span>
                    )}
                    <ChevronDown className={`w-3 h-3 transition-transform duration-150 ${isOpen ? 'rotate-180' : ''}`} />
                  </button>

                  {isOpen && (
                    <div className="absolute left-0 top-full pt-2.5 z-50">
                      <div className="w-64 rounded-2xl bg-white border border-slate-200/90 shadow-xl p-1.5">
                        <div className="px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          {group.name}
                        </div>
                        <div className="space-y-0.5">
                          {group.items.map((item) => {
                            const Icon = item.icon
                            const itemActive = currentModule === item.id
                            return (
                              <button
                                key={item.id}
                                type="button"
                                onClick={() => selectModule(item.id)}
                                className={`w-full flex items-start gap-2.5 px-2.5 py-2 rounded-xl text-left transition-colors ${
                                  itemActive
                                    ? 'bg-slate-900 text-white'
                                    : 'text-slate-700 hover:bg-slate-100/80'
                                }`}
                              >
                                <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${itemActive ? 'text-white' : 'text-slate-400'}`} />
                                <div className="min-w-0">
                                  <div className="text-xs font-semibold leading-tight">{item.name}</div>
                                  <div className={`text-[11px] mt-0.5 leading-snug ${itemActive ? 'text-slate-300' : 'text-slate-500'}`}>
                                    {item.desc}
                                  </div>
                                </div>
                              </button>
                            )
                          })}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </nav>

        {/* Right Controls: Search, Latency & User Profile */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenCommandPalette}
            className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-100 border border-slate-200/80 text-xs text-slate-500 hover:bg-slate-200/60 transition-colors whitespace-nowrap shrink-0"
          >
            <Search className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden xl:inline">Ask Paper5</span>
            <span className="xl:hidden">Search</span>
            <kbd className="px-1 py-0.2 rounded bg-white text-[10px] font-mono text-slate-500 shadow-2xs shrink-0">
              ⌘K
            </kbd>
          </button>

          {dbLatency !== null && (
            <span className="text-[11px] font-mono text-slate-500 hidden lg:inline">
              {dbLatency}ms
            </span>
          )}

          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            title="Refresh"
            className="p-1.5 rounded-full text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-blue-600' : ''}`} />
          </button>

          <ThemeToggle />

          {/* Profile Avatar & Dropdown */}
          <div
            className="relative"
            ref={userMenuRef}
            onMouseEnter={openUserDropdown}
            onMouseLeave={scheduleCloseUserDropdown}
          >
            <button
              type="button"
              onClick={() => (userDropdown ? setUserDropdown(false) : openUserDropdown())}
              className="flex items-center gap-2 p-1 rounded-full hover:bg-slate-100 transition-colors"
            >
              <div className="w-7 h-7 rounded-full bg-slate-900 text-white flex items-center justify-center text-xs font-semibold">
                {adminProfile?.email?.charAt(0).toUpperCase() || 'A'}
              </div>
              <ChevronDown className="w-3 h-3 text-slate-400" />
            </button>

            {userDropdown && (
              <div className="absolute right-0 top-full pt-2 z-50">
                <div className="w-52 rounded-xl bg-white border border-slate-200 shadow-xl py-1 text-xs text-slate-700">
                  <div className="px-3 py-2 border-b border-slate-100">
                    <div className="font-semibold text-slate-900 truncate">{adminProfile?.email || 'admin'}</div>
                    <div className="text-[11px] text-slate-500 capitalize">{adminProfile?.role || 'Owner'}</div>
                  </div>

                  <div className="py-1">
                    <button
                      type="button"
                      onClick={() => selectModule('onboarding')}
                      className="w-full px-3 py-1.5 text-left hover:bg-slate-50 text-slate-700"
                    >
                      Onboarding Emails
                    </button>
                    <button
                      type="button"
                      onClick={() => selectModule('health')}
                      className="w-full px-3 py-1.5 text-left hover:bg-slate-50 text-slate-700"
                    >
                      System Health
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setUserDropdown(false)
                        onOpenPasskeys && onOpenPasskeys()
                      }}
                      className="w-full px-3 py-1.5 text-left hover:bg-slate-50 text-slate-700 font-medium"
                    >
                      Passkey Security
                    </button>
                  </div>

                  <div className="border-t border-slate-100 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setUserDropdown(false)
                        onLogout()
                      }}
                      className="w-full px-3 py-1.5 text-left hover:bg-rose-50 text-rose-600 flex items-center gap-2"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Sign out</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Drawer Navigation */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-x-0 top-16 bottom-0 bg-white border-t border-slate-200 overflow-y-auto p-4 space-y-5 z-40">
          {NAV_GROUPS.map((group) => {
            if (!group.items) {
              const active = currentModule === group.id
              return (
                <button
                  key={group.id}
                  type="button"
                  onClick={() => selectModule(group.id)}
                  className={`w-full text-left px-3 py-2.5 rounded-xl text-sm font-semibold ${
                    active ? 'bg-slate-900 text-white' : 'text-slate-800 hover:bg-slate-100'
                  }`}
                >
                  {group.name}
                </button>
              )
            }
            return (
              <div key={group.id} className="space-y-1.5">
                <div className="px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  {group.name}
                </div>
                <div className="space-y-1">
                  {group.items.map((item) => {
                    const Icon = item.icon
                    const active = currentModule === item.id
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => selectModule(item.id)}
                        className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold ${
                          active ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        <span>{item.name}</span>
                      </button>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </header>
  )
}
