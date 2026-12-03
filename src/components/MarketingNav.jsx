import { useState, useEffect, useRef, useCallback } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ArrowRight, Menu, X, ChevronDown, LogOut } from 'lucide-react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import {
  faHouse,
  faLayerGroup,
  faPlug,
  faTag,
  faFolderOpen
} from '@fortawesome/free-solid-svg-icons'
import { useAuth } from '../lib/AuthContext'
import { getDomainConfig, getAppUrl, getMainUrl } from '../lib/domain'
import { prefetchRoute } from '../lib/routePrefetch'
import { smoothScrollTo, scrollToHome, scrollToPricing } from '../lib/smoothScroll'
import ThemeToggle from './ThemeToggle'
import Paper5Logo from './Paper5Logo'
import ContactModal from './ContactModal'
import '../pages/Landing.css'

const PRIMARY_NAV_LINKS = [
  { label: 'Home', path: '/', exact: true, icon: faHouse },
  { label: 'Features', path: '/features', icon: faLayerGroup },
  { label: 'Integrations', path: '/product-integrations', icon: faPlug },
  { label: 'Pricing', path: '/#pricing', isAnchor: true, anchorId: 'pricing', icon: faTag }
]

const RESOURCE_LINKS = [
  { label: 'Documentation', path: '/docs' },
  { label: 'About', path: '/about' },
  { label: 'Contact', path: '/contact' },
  { label: 'Privacy', path: '/privacy' }
]

const SCROLL_HIDE_THRESHOLD = 48
const SCROLL_DELTA_THRESHOLD = 6
const RESOURCES_CLOSE_DELAY_MS = 140

/**
 * Renders either an internal React Router Link or a cross-subdomain anchor,
 * with automatic route prefetching and optional anchor click interception.
 */
function NavDestinationLink({
  to,
  isAppSubdomain,
  isActive = false,
  className = '',
  ariaLabel,
  onClick,
  children
}) {
  const sharedProps = {
    className,
    'aria-label': ariaLabel,
    'aria-current': isActive ? 'page' : undefined
  }

  if (isAppSubdomain) {
    return (
      <a href={getMainUrl(to)} onClick={onClick} {...sharedProps}>
        {children}
      </a>
    )
  }

  return (
    <Link
      to={to}
      onClick={onClick}
      onMouseEnter={() => prefetchRoute(to)}
      onFocus={() => prefetchRoute(to)}
      onTouchStart={() => prefetchRoute(to)}
      {...sharedProps}
    >
      {children}
    </Link>
  )
}

function ProfileMenu({ user, onLogout }) {
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef(null)

  useEffect(() => {
    if (!isOpen) return
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false)
      }
    }
    const handleEscape = (e) => {
      if (e.key === 'Escape') setIsOpen(false)
    }
    document.addEventListener('mousedown', handleOutside)
    window.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      window.removeEventListener('keydown', handleEscape)
    }
  }, [isOpen])

  const initial = (user.displayName || user.email || 'U')[0].toUpperCase()

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
      <a
        href={getAppUrl('/workspace')}
        className="btn-primary btn-sm"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '6px',
          padding: '6px 13px',
          fontSize: '12.5px',
          textDecoration: 'none'
        }}
      >
        <span>Go to Workspace</span>
        <ArrowRight size={13} aria-hidden="true" />
      </a>

      <div ref={containerRef} style={{ position: 'relative' }}>
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '5px',
            background: 'var(--bg-layer-2)',
            border: '1px solid var(--border)',
            padding: '3px 7px 3px 3px',
            borderRadius: '100px',
            cursor: 'pointer'
          }}
          aria-label="User profile menu"
          aria-expanded={isOpen}
          aria-haspopup="menu"
        >
          <span
            aria-hidden="true"
            style={{
              width: '22px',
              height: '22px',
              borderRadius: '50%',
              background: '#000000',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 700,
              fontSize: '11px'
            }}
          >
            {initial}
          </span>
          <ChevronDown size={14} color="var(--text-secondary)" aria-hidden="true" />
        </button>

        {isOpen && (
          <div
            role="menu"
            style={{
              position: 'absolute',
              top: '100%',
              right: 0,
              marginTop: '8px',
              background: 'var(--bg-panel)',
              border: '1px solid var(--border)',
              borderRadius: '10px',
              padding: '6px',
              minWidth: '180px',
              boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1)',
              zIndex: 100
            }}
          >
            <div style={{ padding: '8px 10px', borderBottom: '1px solid var(--border-subtle)', marginBottom: '4px' }}>
              <div
                style={{
                  fontSize: '12.5px',
                  fontWeight: 600,
                  color: 'var(--text-primary)',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap'
                }}
              >
                {user.displayName || user.email}
              </div>
              <div style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>Active User</div>
            </div>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setIsOpen(false)
                onLogout()
              }}
              style={{
                width: '100%',
                textAlign: 'left',
                padding: '8px 10px',
                background: 'transparent',
                border: 'none',
                color: 'var(--accent-critical)',
                fontSize: '13px',
                fontWeight: 500,
                cursor: 'pointer',
                borderRadius: '6px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}
            >
              <LogOut size={14} aria-hidden="true" />
              <span>Sign out</span>
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

function ResourcesMegaMenu({
  isAppSubdomain,
  pathname,
  onMouseEnter,
  onMouseLeave,
  onSelect
}) {
  return (
    <div
      id="resources-submenu"
      className="resources-submenu-panel"
      role="region"
      aria-label="Resources submenu"
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
    >
      <div className="resources-submenu-inner">
        <div className="resources-submenu-lead">
          <p>Everything you need to stay up-to-date and get help</p>
        </div>
        <ul className="resources-submenu-links" style={{ listStyle: 'none', margin: 0 }}>
          {RESOURCE_LINKS.map((subItem) => {
            const isActive = pathname.startsWith(subItem.path)
            return (
              <li key={subItem.path}>
                <NavDestinationLink
                  to={subItem.path}
                  isAppSubdomain={isAppSubdomain}
                  isActive={isActive}
                  onClick={onSelect}
                  className={`resources-submenu-link ${isActive ? 'active' : ''}`}
                >
                  <span>{subItem.label}</span>
                </NavDestinationLink>
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}

export default function MarketingNav() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const { isAppSubdomain } = getDomainConfig()

  const [isContactOpen, setIsContactOpen] = useState(false)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [isResourcesOpen, setIsResourcesOpen] = useState(false)
  const [isMobileResourcesOpen, setIsMobileResourcesOpen] = useState(false)
  const [isNavVisible, setIsNavVisible] = useState(true)

  const lastScrollYRef = useRef(0)
  const headerRef = useRef(null)
  const resourcesCloseTimerRef = useRef(null)

  const openResourcesMenu = useCallback(() => {
    if (resourcesCloseTimerRef.current) {
      clearTimeout(resourcesCloseTimerRef.current)
      resourcesCloseTimerRef.current = null
    }
    setIsResourcesOpen(true)
  }, [])

  const scheduleCloseResourcesMenu = useCallback(() => {
    if (resourcesCloseTimerRef.current) clearTimeout(resourcesCloseTimerRef.current)
    resourcesCloseTimerRef.current = setTimeout(() => {
      setIsResourcesOpen(false)
    }, RESOURCES_CLOSE_DELAY_MS)
  }, [])

  // Close menus on route change
  useEffect(() => {
    setIsResourcesOpen(false)
    setIsMobileResourcesOpen(false)
    setIsMobileMenuOpen(false)
  }, [location.pathname, location.hash])

  // Global keyboard (Escape) and outside-click dismissal
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsResourcesOpen(false)
        setIsMobileMenuOpen(false)
      }
    }
    const handleOutsideClick = (e) => {
      if (headerRef.current && !headerRef.current.contains(e.target)) {
        setIsResourcesOpen(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    document.addEventListener('mousedown', handleOutsideClick)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      document.removeEventListener('mousedown', handleOutsideClick)
      if (resourcesCloseTimerRef.current) clearTimeout(resourcesCloseTimerRef.current)
    }
  }, [])

  // Smart scroll-direction navbar visibility: hide on scroll down, show on scroll up
  useEffect(() => {
    lastScrollYRef.current = window.scrollY || 0
    const handleScroll = () => {
      const currentY = window.scrollY || 0
      const delta = currentY - lastScrollYRef.current

      if (currentY <= SCROLL_HIDE_THRESHOLD) {
        setIsNavVisible(true)
      } else if (delta > SCROLL_DELTA_THRESHOLD) {
        setIsNavVisible(false)
        setIsResourcesOpen(false)
      } else if (delta < -SCROLL_DELTA_THRESHOLD) {
        setIsNavVisible(true)
      }

      lastScrollYRef.current = currentY
    }
    window.addEventListener('scroll', handleScroll, { passive: true })
    handleScroll()
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  // Lock body scroll while mobile drawer is open
  useEffect(() => {
    document.body.style.overflow = isMobileMenuOpen ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [isMobileMenuOpen])

  const isLandingOrPricing =
    location.pathname === '/' || location.pathname === '' || location.pathname === '/pricing'

  const handleGetStarted = () => {
    window.location.href = getAppUrl('/signup')
  }

  const handleHomeClick = (e) => {
    if (isLandingOrPricing) {
      if (e) e.preventDefault()
      scrollToHome({ duration: 850 })
      if (window.location.hash || location.pathname === '/pricing') {
        window.history.pushState('', document.title, '/')
      }
    }
  }

  const handlePricingClick = (e, { deferForDrawer = false } = {}) => {
    if (isLandingOrPricing) {
      if (e) e.preventDefault()
      const runScroll = () => {
        scrollToPricing({ duration: 900 })
        if (window.location.hash !== '#pricing') {
          window.history.pushState('', document.title, '/#pricing')
          if (deferForDrawer) window.dispatchEvent(new Event('hashchange'))
        }
      }
      if (deferForDrawer) {
        setTimeout(runScroll, 80)
      } else {
        runScroll()
      }
    } else if (!isAppSubdomain) {
      if (e) e.preventDefault()
      navigate('/#pricing')
    }
  }

  const handleAnchorClick = (e, anchorId, options) => {
    if (anchorId === 'pricing') {
      handlePricingClick(e, options)
      return
    }
    if (isLandingOrPricing) {
      if (e) e.preventDefault()
      smoothScrollTo(anchorId, { offset: -84, duration: 850 })
      window.history.pushState('', document.title, `#${anchorId}`)
    } else if (!isAppSubdomain) {
      if (e) e.preventDefault()
      navigate(`/#${anchorId}`)
    }
  }

  const isLinkActive = (item) => {
    if (item.isAnchor) {
      return location.pathname === '/pricing' || location.hash === `#${item.anchorId || 'pricing'}`
    }
    if (item.exact) {
      return (location.pathname === '/' || location.pathname === '') && !location.hash
    }
    return location.pathname.startsWith(item.path)
  }

  const isResourcesActive = RESOURCE_LINKS.some((item) => location.pathname.startsWith(item.path))

  return (
    <>
      <header
        ref={headerRef}
        className={`landing-nav ${!isNavVisible && !isMobileMenuOpen ? 'nav-hidden' : ''}`}
      >
        <div className="nav-container">
          {/* Brand Logo + Wordmark */}
          <NavDestinationLink
            to="/"
            isAppSubdomain={isAppSubdomain}
            onClick={isAppSubdomain ? undefined : handleHomeClick}
            className="nav-brand"
            ariaLabel="Paper5 home"
          >
            <Paper5Logo size={22} decorative />
            <span className="nav-brand-text">PAPER5</span>
          </NavDestinationLink>

          {/* Desktop Icon Navigation */}
          <nav className="desktop-only" aria-label="Main Navigation">
            <ul className="nav-links desktop-only">
              {PRIMARY_NAV_LINKS.map((item) => {
                const active = isLinkActive(item)
                const destination = item.isAnchor && isAppSubdomain ? '/pricing' : item.path
                const clickHandler = item.isAnchor
                  ? (isAppSubdomain ? undefined : (e) => handleAnchorClick(e, item.anchorId))
                  : (item.path === '/' && !isAppSubdomain ? handleHomeClick : undefined)

                return (
                  <li key={item.label}>
                    <NavDestinationLink
                      to={destination}
                      isAppSubdomain={isAppSubdomain}
                      isActive={active}
                      onClick={clickHandler}
                      className={`nav-link-icon-wrap ${active ? 'active' : ''}`}
                      ariaLabel={item.label}
                    >
                      <FontAwesomeIcon icon={item.icon} className="nav-fa-icon" aria-hidden="true" />
                      <span className="nav-tooltip" aria-hidden="true">{item.label}</span>
                    </NavDestinationLink>
                  </li>
                )
              })}

              <li>
                <button
                  type="button"
                  className={`nav-link-icon-wrap ${isResourcesActive || isResourcesOpen ? 'active' : ''}`}
                  aria-label="Resources"
                  aria-expanded={isResourcesOpen}
                  aria-haspopup="true"
                  aria-controls="resources-submenu"
                  onClick={() => setIsResourcesOpen((prev) => !prev)}
                  onMouseEnter={openResourcesMenu}
                  onMouseLeave={scheduleCloseResourcesMenu}
                >
                  <FontAwesomeIcon icon={faFolderOpen} className="nav-fa-icon" aria-hidden="true" />
                  {!isResourcesOpen && (
                    <span className="nav-tooltip" aria-hidden="true">Resources</span>
                  )}
                </button>
              </li>
            </ul>
          </nav>

          {/* Desktop Right Actions */}
          <div className="nav-actions desktop-only">
            <ThemeToggle />
            {user ? (
              <ProfileMenu user={user} onLogout={logout} />
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <button
                  type="button"
                  className="btn-primary btn-sm nav-btn-signup"
                  onClick={handleGetStarted}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '6px 14px', fontSize: '12.5px' }}
                >
                  <span>Get Started</span>
                  <ArrowRight size={13} className="nav-arrow-icon" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>

          {/* Mobile Right Controls */}
          <div className="mobile-nav-controls mobile-only">
            <ThemeToggle />
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setIsMobileMenuOpen((prev) => !prev)}
              aria-label={isMobileMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={isMobileMenuOpen}
              aria-controls="mobile-nav-drawer"
            >
              {isMobileMenuOpen ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
            </button>
          </div>
        </div>

        {isResourcesOpen && (
          <ResourcesMegaMenu
            isAppSubdomain={isAppSubdomain}
            pathname={location.pathname}
            onMouseEnter={openResourcesMenu}
            onMouseLeave={scheduleCloseResourcesMenu}
            onSelect={() => setIsResourcesOpen(false)}
          />
        )}
      </header>

      {/* Contact Sales / Support Modal */}
      <ContactModal isOpen={isContactOpen} onClose={() => setIsContactOpen(false)} />

      {/* Responsive Mobile Navigation Drawer */}
      {isMobileMenuOpen && (
        <div
          id="mobile-nav-drawer"
          className="mobile-drawer"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile Navigation"
          style={{ paddingTop: '64px' }}
        >
          <nav className="mobile-drawer-links" aria-label="Mobile Navigation Links">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '10px 16px 16px 16px',
                borderBottom: '1px solid var(--border)'
              }}
            >
              <span style={{ fontSize: '14px', fontWeight: 600 }}>Theme Mode</span>
              <ThemeToggle />
            </div>

            {PRIMARY_NAV_LINKS.map((item) => {
              const active = isLinkActive(item)
              const destination = item.isAnchor && isAppSubdomain ? '/pricing' : item.path
              const clickHandler = (e) => {
                if (item.isAnchor && !isAppSubdomain) {
                  handleAnchorClick(e, item.anchorId, { deferForDrawer: true })
                } else if (item.path === '/' && !isAppSubdomain) {
                  handleHomeClick(e)
                }
                setIsMobileMenuOpen(false)
              }

              return (
                <NavDestinationLink
                  key={item.label}
                  to={destination}
                  isAppSubdomain={isAppSubdomain}
                  isActive={active}
                  onClick={clickHandler}
                  className={`mobile-drawer-link ${active ? 'active' : ''}`}
                >
                  <span>{item.label}</span>
                </NavDestinationLink>
              )
            })}

            <div className="mobile-resources-group">
              <button
                type="button"
                className={`mobile-drawer-link mobile-resources-trigger ${isResourcesActive ? 'active' : ''}`}
                onClick={() => setIsMobileResourcesOpen((prev) => !prev)}
                aria-expanded={isMobileResourcesOpen}
                aria-controls="mobile-resources-submenu"
              >
                <span>Resources</span>
                <ChevronDown
                  size={18}
                  aria-hidden="true"
                  style={{
                    transform: isMobileResourcesOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                    transition: 'transform 0.2s ease'
                  }}
                />
              </button>

              {isMobileResourcesOpen && (
                <div id="mobile-resources-submenu" className="mobile-resources-submenu">
                  {RESOURCE_LINKS.map((subItem) => {
                    const active = location.pathname.startsWith(subItem.path)
                    return (
                      <NavDestinationLink
                        key={subItem.path}
                        to={subItem.path}
                        isAppSubdomain={isAppSubdomain}
                        isActive={active}
                        onClick={() => setIsMobileMenuOpen(false)}
                        className={`mobile-drawer-sublink ${active ? 'active' : ''}`}
                      >
                        <span>{subItem.label}</span>
                      </NavDestinationLink>
                    )
                  })}
                </div>
              )}
            </div>

            <button
              type="button"
              className="mobile-drawer-link"
              style={{ background: 'none', border: 'none', textAlign: 'left', width: '100%', cursor: 'pointer' }}
              onClick={() => {
                setIsContactOpen(true)
                setIsMobileMenuOpen(false)
              }}
            >
              <span>Contact Support</span>
            </button>
          </nav>

          <div className="mobile-drawer-footer">
            {user ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <a
                  href={getAppUrl('/workspace')}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="btn-primary w-full center-text"
                  style={{ justifyContent: 'center', textDecoration: 'none', padding: '12px' }}
                >
                  Go to Workspace &rarr;
                </a>
                <button
                  type="button"
                  className="btn-secondary w-full center-text"
                  style={{
                    justifyContent: 'center',
                    background: 'transparent',
                    border: '1px solid var(--border)',
                    color: 'var(--text-secondary)',
                    padding: '10px'
                  }}
                  onClick={() => {
                    logout()
                    setIsMobileMenuOpen(false)
                  }}
                >
                  Sign out ({user.displayName || user.email})
                </button>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <button
                  type="button"
                  className="btn-primary w-full center-text"
                  style={{ justifyContent: 'center', padding: '12px' }}
                  onClick={() => {
                    handleGetStarted()
                    setIsMobileMenuOpen(false)
                  }}
                >
                  Get Started &rarr;
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  )
}
