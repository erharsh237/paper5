import React, { useState, useEffect, useRef } from 'react'
import { useScrollReveal } from '../hooks/useScrollReveal'
import { useNavigate, useLocation, Link } from 'react-router-dom'
import { useAuth } from '../lib/AuthContext'
import MarketingNav from '../components/MarketingNav'
import MarketingFooter from '../components/MarketingFooter'
import { motion, AnimatePresence } from 'framer-motion'
import {
  MotionProvider,
  FadeUp,
  FadeLeft,
  FadeRight,
  ScaleReveal,
  ClipReveal,
  FadeIn,
  StaggerContainer,
  StaggerItem,
  AnimatedCard,
  ScrollParallax,
  AmbientGlow,
  MOTION_EASE
} from '../components/MotionSystem'
import AetherFlowHero from '../components/AetherFlowHero'
import PricingConfetti from '../components/PricingConfetti'
import SEOHead from '../components/SEOHead'
import AlertModal from '../components/ui/AlertModal'
import ContactModal from '../components/ContactModal'
import { getAppUrl } from '../lib/domain'
import { trackEvent } from '../lib/metrics'
import { smoothScrollTo, scrollToHome, scrollToPricing } from '../lib/smoothScroll'
import { useLenis } from '../hooks/useLenis'
import {
  MARKETING_PLANS as PLANS,
  CURRENCY_META,
  CURRENCY_STORAGE_KEY,
  detectDefaultCurrency
} from '../lib/marketingPricing'
import { 
  ArrowRight, 
  Check, 
  X,
  Layers, 
  Clock, 
  AlertTriangle, 
  GitPullRequest, 
  Calendar, 
  Users, 
  ShieldCheck, 
  Zap,
  Rocket, 
  CheckCircle2, 
  Lock, 
  ChevronDown, 
  AlertCircle, 
  Eye, 
  Terminal, 
  HelpCircle, 
  Download, 
  Shield, 
  Database, 
  Activity, 
  Sliders, 
  TrendingUp,
  MessageSquare
} from 'lucide-react'
import './Landing.css'

export default function Landing() {
  useLenis()
  useScrollReveal()
  const [alertMessage, setAlertMessage] = useState(null)
  const [isContactOpen, setIsContactOpen] = useState(false)
  const [openFaq, setOpenFaq] = useState(0)
  const [activeFeatureTab, setActiveFeatureTab] = useState('github')
  const [mobileActivePillar, setMobileActivePillar] = useState(0)
  const [activeOriginIndex, setActiveOriginIndex] = useState(0)
  const [billingCycle, setBillingCycle] = useState('monthly')
  const [displayCurrency, setDisplayCurrency] = useState(() => detectDefaultCurrency())

  const handleCurrencyChange = (next) => {
    setDisplayCurrency(next)
    try {
      window.localStorage.setItem(CURRENCY_STORAGE_KEY, next)
    } catch {
      // Ignore storage errors
    }
  }
  const [claimedNotice, setClaimedNotice] = useState(null)
  const { user } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const pricingTrackedRef = useRef(false)

  useEffect(() => {
    if (pricingTrackedRef.current) return
    const firePricingView = () => {
      if (pricingTrackedRef.current) return
      const pricingEl = document.getElementById('pricing')
      if (pricingEl) {
        const rect = pricingEl.getBoundingClientRect()
        if (rect.top < window.innerHeight && rect.bottom >= 0) {
          trackEvent('pricing_view', { source: 'landing_scroll' })
          pricingTrackedRef.current = true
        }
      }
    }
    window.addEventListener('scroll', firePricingView, { passive: true })
    firePricingView()
    return () => window.removeEventListener('scroll', firePricingView)
  }, [])

  const handleGetStarted = (planId = 'team') => {
    trackEvent('get_started_click', { plan: planId, source: 'landing_hero' })
    window.location.href = getAppUrl('/signup')
  }

  const handlePlanClick = (planId) => {
    trackEvent('pricing_plan_click', { plan: planId, cycle: billingCycle, source: 'landing_pricing' })
    const pTitle = planId === 'starter' ? 'Starter Plan (Free)' : (planId === 'team' ? `Team Plan (${billingCycle === 'annual' ? 'Annual' : 'Monthly'})` : `Pro Plan (${billingCycle === 'annual' ? 'Annual' : 'Monthly'})`)
    setClaimedNotice(`✓ Claimed ${pTitle}! Opening registration...`)
    setTimeout(() => {
      setClaimedNotice(null)
    }, 4500)
    window.location.href = getAppUrl(`/signup?plan=${planId}&cycle=${billingCycle}`)
  }

  const scrollToSection = (e, sectionId) => {
    if (e) e.preventDefault()
    smoothScrollTo(sectionId, { offset: -84, duration: 850 })
    window.history.pushState('', document.title, `#${sectionId}`)
  }

  useEffect(() => {
    const isPricingTarget = location.pathname === '/pricing' || location.hash === '#pricing'
    const targetId = isPricingTarget ? 'pricing' : (location.hash ? location.hash.replace('#', '') : null)

    if (targetId) {
      const timer = setTimeout(() => {
        smoothScrollTo(targetId, { offset: -84, duration: 900 })
      }, 120)
      return () => clearTimeout(timer)
    }
  }, [location.pathname, location.hash])

  const toggleFaq = (index) => {
    setOpenFaq(prev => (prev === index ? -1 : index))
  }

  const featureTabs = [
    { id: 'github', label: 'GitHub Auto-Sync', icon: GitPullRequest },
    { id: 'scope', label: 'Sprint Boundary Control', icon: Lock },
    { id: 'owner', label: 'Single Ownership', icon: ShieldCheck },
    { id: 'radar', label: 'Roadblock Radar', icon: Activity }
  ]

  const faqs = [
    {
      question: "What is Paper5?",
      answer: "Paper5 is a zero-input sprint and client delivery platform built for software dev agencies and studios (5–30 people). It unites weekly client sprints, single-owner deliverables, automated Friday Shipped Digests, and native GitHub PR auto-sync into one workspace."
    },
    {
      question: "How does GitHub synchronization work?",
      answer: "Paper5 connects directly to your GitHub repositories. When pull requests merge, linked sprint deliverables automatically advance to completed status with test logs and deploy staging links attached."
    },
    {
      question: "Why does Paper5 enforce single-owner deliverables?",
      answer: "Shared tickets with multiple assignees create bystander apathy and missed deadlines. Paper5 requires exactly one engineer per deliverable, ensuring unambiguous ownership and direct responsibility for shipping."
    },
    {
      question: "What happens when the public launch period ends?",
      answer: "All accounts created during the public launch will receive at least 30 days advance notice before any pricing changes take effect, with the option to remain on a grandfathered free tier."
    },
    {
      question: "How is our team data secured?",
      answer: "Your projects are stored in PostgreSQL protected by Row-Level Security (RLS) policies at the database layer. All data is encrypted with AES-256 at rest and TLS 1.3 in transit, with optional TOTP two-factor authentication."
    }
  ]

  const landingJsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'SoftwareApplication',
        '@id': 'https://paper5.co/#software',
        name: 'Paper5',
        operatingSystem: 'Web, Cloud, Windows, macOS, Linux, iOS, Android',
        applicationCategory: 'BusinessApplication',
        applicationSubCategory: 'Project Management Software',
        url: 'https://paper5.co',
        installUrl: 'https://app.paper5.co/signup',
        publisher: { '@id': 'https://paper5.co/#organization' },
        description: 'Paper5 is the zero-input sprint and client delivery workspace built for software dev agencies and studios (5–30 people) to auto-sync GitHub PRs, lock weekly client sprints, and send automated Friday Shipped Digests.',
        featureList: [
          'Real-time GitHub Pull Request Auto-Sync & State Machine',
          'Automated Friday Shipped Digest Emails & Slack/Discord Alerts',
          'Automatic Stalled-PR (>48h) & Blocker Detection',
          'Shareable Read-Only Client Sprint Reports',
          'Single-Owner Task Assignment for Clear Accountability',
          'Multi-Workspace Management with Cryptographic Tenant Isolation'
        ],
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: displayCurrency,
          availability: 'https://schema.org/InStock',
          description: 'Starter Plan is free forever; Team and Pro tiers are $0 during public launch.'
        }
      },
      {
        '@type': 'FAQPage',
        '@id': 'https://paper5.co/#faq',
        mainEntity: faqs.map((faq) => ({
          '@type': 'Question',
          name: faq.question,
          acceptedAnswer: { '@type': 'Answer', text: faq.answer }
        }))
      }
    ]
  }

  return (
    <MotionProvider>
    <div className="landing-page">
      <SEOHead 
        title="Paper5 | Sprint & Client Delivery Workspace for Dev Agencies & Studios" 
        description="Paper5 is the zero-input sprint and client delivery workspace for software dev agencies and studios (5–30 people). Auto-sync GitHub PRs, run weekly client sprints, and send automated Friday Shipped Digests."
        canonicalUrl="https://paper5.co/"
        jsonLd={landingJsonLd}
      />
      <MarketingNav />

      <main>
        {/* ════════════════════════════════════════════════════════════════
            1. HERO SECTION (DARK)
            Aether Flow Interactive Constellation Particle Mesh
            ════════════════════════════════════════════════════════════════ */}
        <AetherFlowHero 
          onGetStarted={() => handleGetStarted('team')}
          onExplore={(e) => scrollToSection(e, 'origin')}
        />

        

        {/* ════════════════════════════════════════════════════════════════
            3. PROBLEM & OUTCOME SECTION (DARK)
            "Less Chasing. More Building." — Operational Shift Comparison
            ════════════════════════════════════════════════════════════════ */}
        
        {/* ════════════════════════════════════════════════════════════════
            2. THE ORIGIN & PURPOSE SECTION (DARK)
            "Why We Built Paper5"
            ════════════════════════════════════════════════════════════════ */}
        <section id="origin" className="origin-purpose-section" aria-label="Origin and Purpose" style={{ position: 'relative', overflow: 'hidden' }}>
          <ScrollParallax yRange={[-35, 35]} style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
            <AmbientGlow color="rgba(59, 130, 246, 0.1)" size="520px" top="-160px" left="22%" />
          </ScrollParallax>
          <div className="section-container" style={{ position: 'relative', zIndex: 1 }}>
            <div className="origin-header">
              <ClipReveal>
                <span className="origin-kicker">THE ORIGIN AND PURPOSE</span>
              </ClipReveal>
              <FadeUp delay={0.1}>
                <h2 className="origin-title">Why We Built Paper5</h2>
              </FadeUp>
            </div>

            {/* Mobile Tab Switcher */}
            <div className="origin-mobile-tabs mobile-only" role="tablist" aria-label="Origin Story Beats">
              <button 
                type="button"
                role="tab"
                aria-selected={activeOriginIndex === 0}
                className={`origin-tab-btn ${activeOriginIndex === 0 ? 'active' : ''}`}
                onClick={() => setActiveOriginIndex(0)}
              >
                <span className="origin-tab-dot disconnect-dot" />
                <span>The Disconnect</span>
              </button>
              <button 
                type="button"
                role="tab"
                aria-selected={activeOriginIndex === 1}
                className={`origin-tab-btn ${activeOriginIndex === 1 ? 'active' : ''}`}
                onClick={() => setActiveOriginIndex(1)}
              >
                <span className="origin-tab-dot breaking-dot" />
                <span>The Breaking Point</span>
              </button>
              <button 
                type="button"
                role="tab"
                aria-selected={activeOriginIndex === 2}
                className={`origin-tab-btn ${activeOriginIndex === 2 ? 'active' : ''}`}
                onClick={() => setActiveOriginIndex(2)}
              >
                <span className="origin-tab-dot resolution-dot" />
                <span>The Resolution</span>
              </button>
            </div>

            <StaggerContainer className="origin-narrative-grid" staggerDelay={0.15}>
              {/* Column 1: The Disconnect */}
              <StaggerItem className={`origin-column disconnect ${activeOriginIndex === 0 ? 'mobile-visible' : 'mobile-hidden'}`} y={55} scale={0.93} whileHover={{ y: -4 }}>
                <div className="origin-column-rule disconnect-rule" />
                <span className="origin-column-kicker disconnect-kicker">THE DISCONNECT</span>
                <h3 className="origin-column-title">Work was scattered across disconnected tools</h3>
                <p className="origin-column-text">
                  Our sprints lived in spreadsheets, architecture debates in chat threads, and pull request links in direct messages. Every handoff lost vital context and slowed team velocity.
                </p>
              </StaggerItem>

              {/* Column 2: The Breaking Point */}
              <StaggerItem className={`origin-column breaking-point ${activeOriginIndex === 1 ? 'mobile-visible' : 'mobile-hidden'}`} y={55} scale={0.93} whileHover={{ y: -4 }}>
                <div className="origin-column-rule breaking-point-rule" />
                <span className="origin-column-kicker breaking-point-kicker">THE BREAKING POINT</span>
                <h3 className="origin-column-title">Diffuse ownership caused silent deadline slips</h3>
                <p className="origin-column-text">
                  Deliverables were vaguely assigned to the whole squad, so nobody took personal accountability. Sprints slipped quietly while daily status meetings drained engineering focus.
                </p>
              </StaggerItem>

              {/* Column 3: The Resolution */}
              <StaggerItem className={`origin-column resolution ${activeOriginIndex === 2 ? 'mobile-visible' : 'mobile-hidden'}`} y={55} scale={0.93} whileHover={{ y: -4 }}>
                <div className="origin-column-rule resolution-rule" />
                <span className="origin-column-kicker resolution-kicker">THE RESOLUTION</span>
                <h3 className="origin-column-title">One synchronized workspace with single ownership</h3>
                <p className="origin-column-text">
                  We created Paper5 to bring task planning, meeting decisions, and GitHub development into one unified system with strict single owner clarity and instant blocker visibility.
                </p>
              </StaggerItem>
            </StaggerContainer>

            {/* Mobile Swipe / Step Dots */}
            <div className="origin-mobile-dots mobile-only" aria-hidden="true">
              <button type="button" aria-label="Step 1" className={`origin-dot ${activeOriginIndex === 0 ? 'active' : ''}`} onClick={() => setActiveOriginIndex(0)} />
              <button type="button" aria-label="Step 2" className={`origin-dot ${activeOriginIndex === 1 ? 'active' : ''}`} onClick={() => setActiveOriginIndex(1)} />
              <button type="button" aria-label="Step 3" className={`origin-dot ${activeOriginIndex === 2 ? 'active' : ''}`} onClick={() => setActiveOriginIndex(2)} />
            </div>
          </div>
        </section>

        <section id="problem" className="editorial-pillars-section outcome-section" aria-label="Core Operational Shift">
          <div className="section-container">
            <div className="outcome-editorial-header">
              <FadeLeft className="outcome-header-left">
                <span className="section-kicker">PROBLEM &amp; OUTCOME</span>
                <h2 className="section-title">Less Chasing. More Building.</h2>
              </FadeLeft>
              <FadeRight delay={0.12} className="outcome-header-desc">
                Eliminate status roundtables, manual ticket triage, and diffuse accountability. Replace coordination drag with direct single ownership and automated visibility.
              </FadeRight>
            </div>

            <div className="outcome-editorial-grid">
              {/* Left Sticky Contrast Ledger */}
              <FadeLeft delay={0.08} className="outcome-ledger" aria-label="Operational Shift Comparison">
                <div className="outcome-ledger-head">
                  <span className="outcome-ledger-kicker">OPERATIONAL SHIFT</span>
                  <h3 className="outcome-ledger-title">Know the score without asking.</h3>
                </div>

                <StaggerContainer className="outcome-ledger-rows" staggerDelay={0.12}>
                  <StaggerItem className="outcome-ledger-row" x={-20} y={14}>
                    <span className="outcome-old">30-min status roundtables</span>
                    <span className="outcome-arrow" aria-hidden="true">-&gt;</span>
                    <span className="outcome-new">Live roster visibility</span>
                  </StaggerItem>
                  <StaggerItem className="outcome-ledger-row" x={-20} y={14}>
                    <span className="outcome-old">Chasing status in chat</span>
                    <span className="outcome-arrow" aria-hidden="true">-&gt;</span>
                    <span className="outcome-new">Verified proof of work</span>
                  </StaggerItem>
                  <StaggerItem className="outcome-ledger-row" x={-20} y={14}>
                    <span className="outcome-old">Late release surprises</span>
                    <span className="outcome-arrow" aria-hidden="true">-&gt;</span>
                    <span className="outcome-new">Early blocker broadcast</span>
                  </StaggerItem>
                  <StaggerItem className="outcome-ledger-row" x={-20} y={14}>
                    <span className="outcome-old">Split specs &amp; PR threads</span>
                    <span className="outcome-arrow" aria-hidden="true">-&gt;</span>
                    <span className="outcome-new">Unified tasks &amp; GitHub</span>
                  </StaggerItem>
                </StaggerContainer>

                <div className="outcome-ledger-foot">
                  Clarity &amp; Alignment · Execution &amp; Speed
                </div>
              </FadeLeft>

              {/* Right 01–06 Hairline Architectural Grid */}
              <StaggerContainer className="outcome-spec-grid" staggerDelay={0.15}>
                <StaggerItem className="outcome-spec-cell" y={50} scale={0.94} whileHover={{ y: -3 }}>
                  <div className="outcome-cell-top">
                    <span className="outcome-index">01</span>
                    <span className="outcome-pillar-label">CLARITY</span>
                  </div>
                  <h3>Instant Roster Visibility</h3>
                  <p>See live active tasks, verified deliverables, and owners across the squad without interrupting engineers with status questions.</p>
                </StaggerItem>

                <StaggerItem className="outcome-spec-cell" y={50} scale={0.94} whileHover={{ y: -3 }}>
                  <div className="outcome-cell-top">
                    <span className="outcome-index">02</span>
                    <span className="outcome-pillar-label">CLARITY</span>
                  </div>
                  <h3>Eliminate Coordination Roundtables</h3>
                  <p>Replace 30-minute status roundtables and daily standup roll-calls with a transparent command center that always mirrors reality.</p>
                </StaggerItem>

                <StaggerItem className="outcome-spec-cell" y={50} scale={0.94} whileHover={{ y: -3 }}>
                  <div className="outcome-cell-top">
                    <span className="outcome-index">03</span>
                    <span className="outcome-pillar-label">CLARITY</span>
                  </div>
                  <h3>True Ownership &amp; Pride in Shipping</h3>
                  <p>Every deliverable has one explicit owner who feels pride and clear responsibility for submitting verified proof of work.</p>
                </StaggerItem>

                <StaggerItem className="outcome-spec-cell" y={50} scale={0.94} whileHover={{ y: -3 }}>
                  <div className="outcome-cell-top">
                    <span className="outcome-index">04</span>
                    <span className="outcome-pillar-label">EXECUTION</span>
                  </div>
                  <h3>Identify Bottlenecks Days Earlier</h3>
                  <p>Flagged blockers broadcast instant notifications so teammates can swarm and resolve obstacles days before release deadlines.</p>
                </StaggerItem>

                <StaggerItem className="outcome-spec-cell" y={50} scale={0.94} whileHover={{ y: -3 }}>
                  <div className="outcome-cell-top">
                    <span className="outcome-index">05</span>
                    <span className="outcome-pillar-label">EXECUTION</span>
                  </div>
                  <h3>Unified Tasks, Specs &amp; GitHub Code</h3>
                  <p>Architecture decisions, standup digests, and GitHub pull requests live together so vital context is never lost across disjointed tools.</p>
                </StaggerItem>

                <StaggerItem className="outcome-spec-cell" y={50} scale={0.94} whileHover={{ y: -3 }}>
                  <div className="outcome-cell-top">
                    <span className="outcome-index">06</span>
                    <span className="outcome-pillar-label">EXECUTION</span>
                  </div>
                  <h3>Spend Time Executing, Not Managing</h3>
                  <p>Reclaim hours every week to build, design, test, and ship software that delivers real customer value.</p>
                </StaggerItem>
              </StaggerContainer>
            </div>
          </div>
        </section>

        {/* ════════════════════════════════════════════════════════════════
            4. CORE CAPABILITIES SECTION (LIGHT)
            "Code Merges. Tasks Close." — Tabbed Platform Showcase (No Carousel)
            ════════════════════════════════════════════════════════════════ */}
        <section id="features" className="features-showcase-section ">
          <div className="section-container">
            <FadeUp className="section-header features-compact-header">
              <span className="section-kicker">CORE PLATFORM CAPABILITIES</span>
              <h2 className="section-title">
                Code Merges. Tasks Close.
              </h2>
              <p className="section-description">
                Engineers work in their terminal and Git branches. Pull requests advance sprint deliverables automatically with staging proof attached.
              </p>
            </FadeUp>

            {/* Animated Tab Navigation */}
            <ScaleReveal delay={0.1} y={24} scale={0.95} className="features-tab-nav" role="tablist" aria-label="Feature Tabs">
              {featureTabs.map((tab) => {
                const IconComponent = tab.icon
                const isActive = activeFeatureTab === tab.id
                return (
                  <button
                    key={tab.id}
                    role="tab"
                    id={`tab-${tab.id}`}
                    aria-selected={isActive}
                    aria-controls={`panel-${tab.id}`}
                    className={`feature-tab-btn ${isActive ? 'active' : ''}`}
                    onClick={() => setActiveFeatureTab(tab.id)}
                    style={{ position: 'relative' }}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="featureTabPill"
                        aria-hidden="true"
                        style={{
                          position: 'absolute',
                          inset: 0,
                          borderRadius: 'inherit',
                          background: 'rgba(15, 23, 42, 0.06)',
                          border: '1px solid rgba(15, 23, 42, 0.1)',
                          zIndex: 0
                        }}
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      />
                    )}
                    <IconComponent size={16} style={{ position: 'relative', zIndex: 1 }} />
                    <span style={{ position: 'relative', zIndex: 1 }}>{tab.label}</span>
                  </button>
                )
              })}
            </ScaleReveal>

            {/* Tabbed Interactive Feature Viewport */}
            <ScaleReveal delay={0.12} y={45} scale={0.94} className="features-tab-content">
              <AnimatePresence mode="wait">
              {/* Tab 1: GitHub Auto-Sync */}
              {activeFeatureTab === 'github' && (
                <motion.div
                  key="github"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.25, ease: MOTION_EASE }}
                  className="feature-panel-card"
                  role="tabpanel"
                  id="panel-github"
                  aria-labelledby="tab-github"
                >
                  <div className="panel-narrative">
                    <span className="panel-kicker">GITHUB NATIVE SYNCHRONIZATION</span>
                    <h3 className="panel-title">Your Code is the Source of Truth.</h3>
                    <p className="panel-desc">
                      Link branch commits and pull requests directly to sprint goals so deliverables close the moment code merges into staging.
                    </p>
                    <div className="panel-benefits-list">
                      <div className="panel-benefit-row">
                        <Check size={16} className="text-accent" />
                        <span>Automatic deliverable state changes when PRs are approved and merged.</span>
                      </div>
                      <div className="panel-benefit-row">
                        <Check size={16} className="text-accent" />
                        <span>Staging preview links and CI test summaries recorded automatically.</span>
                      </div>
                    </div>
                  </div>

                  <div className="panel-preview-visual">
                    <motion.div
                      className="visual-terminal-box"
                      initial={{ opacity: 0, scale: 0.97 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ duration: 0.35, ease: MOTION_EASE }}
                      whileHover={{ y: -2 }}
                    >
                      <div className="terminal-header">
                        <div className="terminal-dots">
                          <span className="dot red" />
                          <span className="dot yellow" />
                          <span className="dot green" />
                        </div>
                        <span className="terminal-title">git status & paper5 webhook</span>
                      </div>
                      <StaggerContainer className="terminal-body" staggerDelay={0.12} delayChildren={0.08}>
                        <StaggerItem className="term-line" y={6}><span className="term-cmd">$ git checkout</span> -b feat/payment-webhooks</StaggerItem>
                        <StaggerItem className="term-line" y={6}><span className="term-cmd">$ git commit</span> -m "feat: handle stripe webhook idempotency"</StaggerItem>
                        <StaggerItem className="term-line term-success" y={6}><Check size={12} /> Pull Request #142 opened: Ready for review</StaggerItem>
                        <StaggerItem className="term-line term-highlight" y={6}>
                          <span className="term-badge">PAPER5 SYNC</span> Deliverable #del_pay_42 linked & updated<span className="term-cursor" aria-hidden="true">_</span>
                        </StaggerItem>
                      </StaggerContainer>
                    </motion.div>
                  </div>
                </motion.div>
              )}

              {/* Tab 2: Sprint Scope Control */}
              {activeFeatureTab === 'scope' && (
                <motion.div
                  key="scope"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.25, ease: MOTION_EASE }}
                  className="feature-panel-card"
                  role="tabpanel"
                  id="panel-scope"
                  aria-labelledby="tab-scope"
                >
                  <div className="panel-narrative">
                    <span className="panel-kicker">SPRINT BOUNDARY CONTROL</span>
                    <h3 className="panel-title">Lock Sprint Scope. Defend Engineering Focus.</h3>
                    <p className="panel-desc">
                      Committed deliverables lock once a sprint kicks off. New requests automatically queue for the next cycle instead of interrupting active development.
                    </p>
                    <div className="panel-benefits-list">
                      <div className="panel-benefit-row">
                        <Check size={16} className="text-accent" />
                        <span>Prevent mid-cycle scope expansion and unplanned interruptions.</span>
                      </div>
                      <div className="panel-benefit-row">
                        <Check size={16} className="text-accent" />
                        <span>Dedicated backlog intake keeps active sprint velocity predictable.</span>
                      </div>
                    </div>
                  </div>

                  <div className="panel-preview-visual">
                    <motion.div className="visual-surface-box" whileHover={{ y: -2 }}>
                      <div className="surface-header">
                        <div className="surface-title"><Lock size={14} /> Active Sprint Boundary</div>
                        <span className="surface-status-tag">Locked</span>
                      </div>
                      <div className="surface-body">
                        <div className="surface-task-item">
                          <span className="task-dot active" />
                          <span className="task-name">Payment Webhook Processing</span>
                          <span className="task-owner">Alex Chen</span>
                        </div>
                        <div className="surface-task-item">
                          <span className="task-dot" />
                          <span className="task-name">Database Index Optimization</span>
                          <span className="task-owner">Sarah Lin</span>
                        </div>
                        <div className="surface-queue-alert">
                          <AlertCircle size={14} />
                          <span>Mid-cycle stakeholder request automatically queued for Sprint 14</span>
                        </div>
                      </div>
                    </motion.div>
                  </div>
                </motion.div>
              )}

              {/* Tab 3: Single Ownership */}
              {activeFeatureTab === 'owner' && (
                <motion.div
                  key="owner"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.25, ease: MOTION_EASE }}
                  className="feature-panel-card"
                  role="tabpanel"
                  id="panel-owner"
                  aria-labelledby="tab-owner"
                >
                  <div className="panel-narrative">
                    <span className="panel-kicker">ACCOUNTABLE EXECUTION</span>
                    <h3 className="panel-title">One Accountable Owner Per Deliverable.</h3>
                    <p className="panel-desc">
                      Diffuse multi-assignee tickets are eliminated. Every deliverable specifies a single responsible engineer who attaches staging test proof.
                    </p>
                    <div className="panel-benefits-list">
                      <div className="panel-benefit-row">
                        <Check size={16} className="text-accent" />
                        <span>Clear personal responsibility prevents bystander apathy.</span>
                      </div>
                      <div className="panel-benefit-row">
                        <Check size={16} className="text-accent" />
                        <span>Definition of done requires verified test and preview evidence.</span>
                      </div>
                    </div>
                  </div>

                  <div className="panel-preview-visual">
                    <motion.div className="visual-surface-box" whileHover={{ y: -2 }}>
                      <div className="surface-header">
                        <div className="surface-title"><ShieldCheck size={14} /> Deliverable Sign-Off</div>
                        <span className="surface-status-tag green">Ready to Close</span>
                      </div>
                      <div className="surface-body">
                        <div className="surface-owner-row">
                          <span className="owner-label">Single Owner:</span>
                          <span className="owner-val">Elena Rostova</span>
                        </div>
                        <div className="surface-checklist">
                          <div className="check-row"><Check size={13} color="#16a34a" /> CI Automated test suite passing (14/14)</div>
                          <div className="check-row"><Check size={13} color="#16a34a" /> Staging environment preview verified</div>
                          <div className="check-row"><Check size={13} color="#16a34a" /> Architecture PR merged by tech lead</div>
                        </div>
                      </div>
                    </motion.div>
                  </div>
                </motion.div>
              )}

              {/* Tab 4: Roadblock Radar */}
              {activeFeatureTab === 'radar' && (
                <motion.div
                  key="radar"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.25, ease: MOTION_EASE }}
                  className="feature-panel-card"
                  role="tabpanel"
                  id="panel-radar"
                  aria-labelledby="tab-radar"
                >
                  <div className="panel-narrative">
                    <span className="panel-kicker">PROACTIVE RISK DETECTION</span>
                    <h3 className="panel-title">Spot Roadblocks Days Ahead. Predictable Releases.</h3>
                    <p className="panel-desc">
                      Flagged blockers immediately broadcast notifications across the squad so teammates swarm and resolve obstacles long before release deadlines.
                    </p>
                    <div className="panel-benefits-list">
                      <div className="panel-benefit-row">
                        <Check size={16} className="text-accent" />
                        <span>Elevate stalled dependencies and third-party API issues instantly.</span>
                      </div>
                      <div className="panel-benefit-row">
                        <Check size={16} className="text-accent" />
                        <span>Maintain release confidence without surprising stakeholders on launch day.</span>
                      </div>
                    </div>
                  </div>

                  <div className="panel-preview-visual">
                    <motion.div className="visual-surface-box" whileHover={{ y: -2 }}>
                      <div className="surface-header">
                        <div className="surface-title"><Activity size={14} /> Sprint Health Radar</div>
                        <span className="surface-status-tag amber">1 Blocked Item</span>
                      </div>
                      <div className="surface-body">
                        <div className="surface-radar-alert">
                          <div className="alert-head">
                            <AlertTriangle size={14} color="#d97706" />
                            <strong>Stripe Webhook Rate Limit Dependency</strong>
                          </div>
                          <p>Alex Chen flagged a rate limit block. Squad teammates notified to swarm API credentials.</p>
                        </div>
                        <div className="surface-metric-pills">
                          <div className="metric-pill"><span className="label">Pace</span> <span className="val">On Track</span></div>
                          <div className="metric-pill"><span className="label">Confidence</span> <span className="val">High</span></div>
                        </div>
                      </div>
                    </motion.div>
                  </div>
                </motion.div>
              )}
              </AnimatePresence>
            </ScaleReveal>
          </div>
        </section>

        {/* ════════════════════════════════════════════════════════════════
            5. ONBOARDING WORKFLOW SECTION (DARK)
            "Up and Running in Under Two Minutes." — The ONE setup-time claim
            ════════════════════════════════════════════════════════════════ */}
        <section id="how-it-works" className="how-it-works-section ">
          <div className="section-container">
            <FadeUp className="section-header">
              <span className="section-kicker">ONBOARDING PIPELINE</span>
              <h2 className="section-title">
                Up and Running in Under Two Minutes.
              </h2>
              <p className="section-description">
                A streamlined, friction-free deployment built for software dev agencies and studios that prioritize shipping client deliverables over tool maintenance.
              </p>
            </FadeUp>

            <ScrollParallax yRange={[-16, 16]}>
            <StaggerContainer className="workflow-cards-grid " staggerDelay={0.15}>
              {/* Card 1: Workspace & Agile Cadence */}
              <StaggerItem className="workflow-card" y={60} scale={0.92} whileHover={{ y: -5 }}>
                <div className="workflow-card-top">
                  <div className="workflow-card-icon">
                    <Sliders size={17} />
                  </div>
                  <span className="workflow-card-phase">WORKSPACE CONFIGURATION</span>
                </div>
                <div className="workflow-card-content">
                  <h3>Select Team Cadence</h3>
                  <p>
                    Deploy your squad environment with pre-calibrated sprint cycles and automated WIP constraints.
                  </p>
                </div>
                <div className="workflow-micro-ui">
                  <div className="micro-ui-header">
                    <span className="micro-label">Framework Profile</span>
                    <span className="micro-badge-neutral">Active</span>
                  </div>
                  <div className="micro-segmented-control">
                    <span className="segment-item active">Kanban</span>
                    <span className="segment-item">Scrum</span>
                    <span className="segment-item">Lean</span>
                  </div>
                  <div className="micro-meta-row">
                    <span className="meta-key">Sprint Cadence</span>
                    <span className="meta-val">Continuous Flow</span>
                  </div>
                </div>
              </StaggerItem>

              {/* Card 2: Git & Identity Sync */}
              <StaggerItem className="workflow-card" y={60} scale={0.92} whileHover={{ y: -5 }}>
                <div className="workflow-card-top">
                  <div className="workflow-card-icon">
                    <GitPullRequest size={17} />
                  </div>
                  <span className="workflow-card-phase">SQUAD & REPO AUTHORIZATION</span>
                </div>
                <div className="workflow-card-content">
                  <h3>Invite Squad & Authorize Repo</h3>
                  <p>
                    Bring in engineers through passwordless email OTP and link your repository in one step.
                  </p>
                </div>
                <div className="workflow-micro-ui">
                  <div className="micro-ui-header">
                    <span className="micro-label">GitHub Integration</span>
                    <span className="micro-badge-green">Connected</span>
                  </div>
                  <div className="micro-code-snippet">
                    <span className="code-repo">repo: paper5/web-client</span>
                    <span className="code-branch">ref: refs/heads/main</span>
                  </div>
                  <div className="micro-meta-row">
                    <span className="meta-key">Auto Sync</span>
                    <span className="meta-val">Commits & Pull Requests</span>
                  </div>
                </div>
              </StaggerItem>

              {/* Card 3: Single Ownership & Proof of Work */}
              <StaggerItem className="workflow-card" y={60} scale={0.92} whileHover={{ y: -5 }}>
                <div className="workflow-card-top">
                  <div className="workflow-card-icon">
                    <ShieldCheck size={17} />
                  </div>
                  <span className="workflow-card-phase">DELIVERABLE SIGN-OFF</span>
                </div>
                <div className="workflow-card-content">
                  <h3>Ship With Verifiable Proof</h3>
                  <p>
                    Assign one accountable owner per deliverable. Work closes once staging links and tests are validated.
                  </p>
                </div>
                <div className="workflow-micro-ui">
                  <div className="micro-ui-header">
                    <span className="micro-label">Deliverable Gate</span>
                    <span className="micro-badge-green">Validated</span>
                  </div>
                  <div className="micro-proof-item">
                    <span className="proof-title">Auth Middleware Cookies</span>
                    <span className="proof-sub">PR merged • Staging verified</span>
                  </div>
                  <div className="micro-meta-row">
                    <span className="meta-key">Gate Status</span>
                    <span className="meta-val">Peer Approved & Shipped</span>
                  </div>
                </div>
              </StaggerItem>
            </StaggerContainer>
            </ScrollParallax>
          </div>
        </section>

        {/* ════════════════════════════════════════════════════════════════
            6. INTEGRATIONS SECTION (LIGHT)
            GitHub (one-line), Slack, Discord, Calendar, REST API Studio
            ════════════════════════════════════════════════════════════════ */}
        <section id="integrations" className="integrations-section integrations-bento-section">
          <div className="section-container">
            <div className="outcome-editorial-header">
              <FadeLeft className="outcome-header-left">
                <span className="section-kicker">DEVELOPER INTEGRATIONS</span>
                <h2 className="section-title">
                  Connects Seamlessly with Your Existing Stack.
                </h2>
              </FadeLeft>
              <FadeRight delay={0.12} className="outcome-header-desc">
                Bring your client communication, calendars, GitHub repositories, and automated weekly digests into one command center.
              </FadeRight>
            </div>

            <StaggerContainer className="integrations-bento-grid" staggerDelay={0.15}>
              {/* 1. GitHub Native Sync (7 cols) */}
              <StaggerItem className="int-bento-card int-bento--github" x={-35} y={40} scale={0.94} whileHover={{ y: -4 }}>
                <div className="int-bento-head">
                  <div className="app-card-icon"><GitPullRequest size={19} /></div>
                  <span className="int-bento-kicker">REPOSITORIES</span>
                </div>
                <div className="int-bento-body">
                  <h3>GitHub Native Sync</h3>
                  <p>Real-time branch commit tracking, automated PR status updates, and deploy link syncing.</p>
                </div>
                <div className="int-bento-preview" aria-hidden="true">
                  <div className="int-preview-row">
                    <span className="int-mono-muted">main &lt;- feat/auth-passkeys</span>
                    <span className="int-mono-strong">PR #418 merged</span>
                  </div>
                  <div className="int-preview-row">
                    <span className="int-mono-muted">deploy/production</span>
                    <span className="int-mono-strong">Task #104 closed</span>
                  </div>
                </div>
              </StaggerItem>

              {/* 2. REST API Studio (5 cols) */}
              <StaggerItem className="int-bento-card int-bento--api" x={35} y={40} scale={0.94} whileHover={{ y: -4 }}>
                <div className="int-bento-head">
                  <div className="app-card-icon"><Terminal size={19} /></div>
                  <span className="int-bento-kicker">AUTOMATION</span>
                </div>
                <div className="int-bento-body">
                  <h3>REST API Studio</h3>
                  <p>Programmatic curl access to query sprints, trigger deliverable checks, and export team telemetry.</p>
                </div>
                <div className="int-bento-code" aria-hidden="true">
                  <code>curl -s /api/v1/sprints?status=active</code>
                </div>
              </StaggerItem>

              {/* 3. Slack Broadcasts (4 cols) */}
              <StaggerItem className="int-bento-card int-bento--third" y={55} scale={0.93} whileHover={{ y: -4 }}>
                <div className="int-bento-head">
                  <div className="app-card-icon"><MessageSquare size={19} /></div>
                  <span className="int-bento-kicker">MESSAGING</span>
                </div>
                <div className="int-bento-body">
                  <h3>Slack Broadcasts</h3>
                  <p>Post automated sprint kickoffs, blocker swarms, and daily digest summaries directly to channels.</p>
                </div>
                <div className="int-bento-meta" aria-hidden="true">
                  #eng-sprints · 09:00 digest posted
                </div>
              </StaggerItem>

              {/* 4. Discord Webhooks (4 cols) */}
              <StaggerItem className="int-bento-card int-bento--third" y={55} scale={0.93} whileHover={{ y: -4 }}>
                <div className="int-bento-head">
                  <div className="app-card-icon"><Users size={19} /></div>
                  <span className="int-bento-kicker">WEBHOOKS</span>
                </div>
                <div className="int-bento-body">
                  <h3>Discord Webhooks</h3>
                  <p>Stream real-time sprint events and deliverable sign-offs to your technical community channels.</p>
                </div>
                <div className="int-bento-meta" aria-hidden="true">
                  deliverable.verified -&gt; #ship-log
                </div>
              </StaggerItem>

              {/* 5. Google Calendar Sync (4 cols) */}
              <StaggerItem className="int-bento-card int-bento--third" y={55} scale={0.93} whileHover={{ y: -4 }}>
                <div className="int-bento-head">
                  <div className="app-card-icon"><Calendar size={19} /></div>
                  <span className="int-bento-kicker">SCHEDULING</span>
                </div>
                <div className="int-bento-body">
                  <h3>Google Calendar Sync</h3>
                  <p>Synchronize release deadlines and sprint milestones directly with engineering team calendars.</p>
                </div>
                <div className="int-bento-meta" aria-hidden="true">
                  Fri 16:00 · v2.4 Release Freeze
                </div>
              </StaggerItem>

              {/* 6. Linear Workspace Importer (12 cols) */}
              <StaggerItem className="int-bento-card int-bento--wide" y={50} scale={0.95} whileHover={{ y: -3 }}>
                <div className="int-bento-wide-left">
                  <div className="app-card-icon"><Layers size={19} /></div>
                  <div className="int-bento-body">
                    <h3>Linear Workspace Importer</h3>
                    <p>One-click migration utility to import existing issue hierarchies, labels, and backlogs without loss.</p>
                  </div>
                </div>
                <div className="int-bento-wide-flow" aria-hidden="true">
                  <span>Issues</span>
                  <span className="int-flow-sep">-&gt;</span>
                  <span>Labels</span>
                  <span className="int-flow-sep">-&gt;</span>
                  <span>Backlogs</span>
                </div>
              </StaggerItem>
            </StaggerContainer>
          </div>
        </section>

        {/* ════════════════════════════════════════════════════════════════
            7. SECURITY ARCHITECTURE (DARK)
            Compact 4-Item Icon Grid with Plain-Language Sentences
            ════════════════════════════════════════════════════════════════ */}
        <section id="trust" className="trust-architecture-section " style={{ position: 'relative', overflow: 'hidden' }}>
          <ScrollParallax yRange={[-40, 40]} style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
            <AmbientGlow color="rgba(16, 185, 129, 0.08)" size="480px" top="-140px" left="50%" />
          </ScrollParallax>
          <div className="section-container" style={{ position: 'relative', zIndex: 1 }}>
            <FadeUp className="section-header">
              <span className="section-kicker">ENGINEERING INTEGRITY & SECURITY</span>
              <h2 className="section-title">
                Cryptographic Tenant Isolation & Security
              </h2>
              <p className="section-subtitle-plain">
                Your squad's projects and code metadata are mathematically segregated in PostgreSQL, so cross-tenant data access is strictly prevented.
              </p>
              <p className="section-description-plain">
                In plain terms: Every team's projects and code data live in their own private, locked database partition, protected by banking-grade encryption at rest and in transit.
              </p>
            </FadeUp>

            {/* Compact 4-Item Icon Grid */}
            <StaggerContainer className="security-compact-grid " staggerDelay={0.15}>
              <StaggerItem className="security-card" y={55} scale={0.92} whileHover={{ y: -4 }}>
                <div className="security-card-icon"><Shield size={20} /></div>
                <h3>Tenant Isolation</h3>
                <p>PostgreSQL Row-Level Security policies mathematically partition every workspace at query time.</p>
              </StaggerItem>

              <StaggerItem className="security-card" y={55} scale={0.92} whileHover={{ y: -4 }}>
                <div className="security-card-icon"><Lock size={20} /></div>
                <h3>End-to-End Encryption</h3>
                <p>Standard AES-256 cryptographic storage at rest and TLS 1.3 protocol encryption for all data in transit.</p>
              </StaggerItem>

              <StaggerItem className="security-card" y={55} scale={0.92} whileHover={{ y: -4 }}>
                <div className="security-card-icon"><CheckCircle2 size={20} /></div>
                <h3>Two-Factor Authentication</h3>
                <p>TOTP multi-factor security compatible with Google Authenticator, 1Password, and hardware tokens.</p>
              </StaggerItem>

              <StaggerItem className="security-card" y={55} scale={0.92} whileHover={{ y: -4 }}>
                <div className="security-card-icon"><Download size={20} /></div>
                <h3>Complete Data Ownership</h3>
                <p>Download full workspace exports in raw CSV or printable vector PDF format anytime with no lock-in.</p>
              </StaggerItem>
            </StaggerContainer>
          </div>
        </section>

        {/* ════════════════════════════════════════════════════════════════
            7.5. LAUNCH CONFETTI BANNER SECTION
            ════════════════════════════════════════════════════════════════ */}
        <section
          id="launch-offer"
          style={{
            position: 'relative',
            overflow: 'hidden',
            padding: '56px 24px',
            textAlign: 'center',
            background: 'linear-gradient(180deg, rgba(16, 185, 129, 0.06) 0%, rgba(59, 130, 246, 0.04) 100%)',
            borderTop: '1px solid var(--border-soft, #EAECF6)',
            borderBottom: '1px solid var(--border-soft, #EAECF6)'
          }}
        >
          <PricingConfetti targetId="launch-offer" />
          <ScaleReveal scale={0.92} y={40} className="section-container" style={{ position: 'relative', zIndex: 2, maxWidth: '720px', margin: '0 auto' }}>
            <h2
              style={{
                fontSize: 'clamp(28px, 4vw, 40px)',
                fontWeight: 800,
                letterSpacing: '-0.03em',
                margin: '0 0 10px',
                color: 'var(--text-primary, #1C1D2B)'
              }}
            >
              Free till 31st December 2026
            </h2>
            <p
              style={{
                fontSize: '16px',
                color: 'var(--text-secondary, #6E7091)',
                margin: 0,
                lineHeight: 1.6
              }}
            >
              Full access to Paper5 during our public launch — no credit card required.
            </p>
          </ScaleReveal>
        </section>

        {/* ════════════════════════════════════════════════════════════════
            8. PRICING SECTION (LIGHT)
            Transparent Plans • Free During Launch • Structured Tiers
            ════════════════════════════════════════════════════════════════ */}
        <section id="pricing" className="pricing-section ">
          <div className="section-container">
            <FadeUp className="section-header">
              <span className="section-kicker">TRANSPARENT PRICING</span>
              <h2 className="section-title">
                Simple Plans. Free During Launch.
              </h2>
              <p className="section-description">
                Experience the complete connected workspace with all features unlocked during our public launch. Pick the plan that fits your squad.
              </p>
            </FadeUp>

            {/* Animated Monthly / Annual Billing Toggle */}
            <ScaleReveal delay={0.1} y={28} scale={0.94} style={{ display: 'flex', justifyContent: 'center', marginBottom: '32px' }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', background: 'var(--surface-2, #EEF0F9)', padding: '4px', borderRadius: '12px', border: '1px solid var(--border-soft, #EAECF6)' }}>
                <button
                  type="button"
                  onClick={() => setBillingCycle('monthly')}
                  style={{
                    position: 'relative',
                    border: 'none',
                    padding: '8px 20px',
                    borderRadius: '8px',
                    fontSize: '13.5px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    background: 'transparent',
                    color: billingCycle === 'monthly' ? 'var(--text, #1C1D2B)' : 'var(--muted, #6E7091)',
                    transition: 'color 0.18s ease'
                  }}
                >
                  {billingCycle === 'monthly' && (
                    <motion.span
                      layoutId="pricingCyclePill"
                      aria-hidden="true"
                      style={{
                        position: 'absolute',
                        inset: 0,
                        borderRadius: '8px',
                        background: '#FFFFFF',
                        boxShadow: '0 2px 6px rgba(0, 0, 0, 0.08)',
                        zIndex: 0
                      }}
                      transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                    />
                  )}
                  <span style={{ position: 'relative', zIndex: 1 }}>Monthly Billing</span>
                </button>
                <button
                  type="button"
                  onClick={() => setBillingCycle('annual')}
                  style={{
                    position: 'relative',
                    border: 'none',
                    padding: '8px 20px',
                    borderRadius: '8px',
                    fontSize: '13.5px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    background: 'transparent',
                    color: billingCycle === 'annual' ? 'var(--text, #1C1D2B)' : 'var(--muted, #6E7091)',
                    transition: 'color 0.18s ease',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                >
                  {billingCycle === 'annual' && (
                    <motion.span
                      layoutId="pricingCyclePill"
                      aria-hidden="true"
                      style={{
                        position: 'absolute',
                        inset: 0,
                        borderRadius: '8px',
                        background: '#FFFFFF',
                        boxShadow: '0 2px 6px rgba(0, 0, 0, 0.08)',
                        zIndex: 0
                      }}
                      transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                    />
                  )}
                  <span style={{ position: 'relative', zIndex: 1 }}>Annual Billing</span>
                  <span style={{ position: 'relative', zIndex: 1, fontSize: '11px', background: 'rgba(16, 185, 129, 0.15)', color: '#059669', padding: '2px 8px', borderRadius: '100px', fontWeight: 800 }}>
                    Save 20%
                  </span>
                </button>
              </div>
              <div style={{ display: 'flex', justifyContent: 'center', gap: '6px', marginTop: '12px' }} role="group" aria-label="Display currency">
                {(['USD', 'INR']).map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => handleCurrencyChange(code)}
                    aria-pressed={displayCurrency === code}
                    style={{
                      border: '1px solid var(--border-subtle, #e4e4e7)',
                      padding: '5px 12px',
                      borderRadius: '999px',
                      fontSize: '12px',
                      fontWeight: 700,
                      cursor: 'pointer',
                      background: displayCurrency === code ? 'var(--text, #1C1D2B)' : 'transparent',
                      color: displayCurrency === code ? '#FFFFFF' : 'var(--muted, #6E7091)'
                    }}
                  >
                    {CURRENCY_META[code].label}
                  </button>
                ))}
              </div>
            </ScaleReveal>

            <StaggerContainer className="pricing-grid " staggerDelay={0.15}>
              {/* Starter Tier */}
              <StaggerItem className="pricing-card" x={-30} y={55} scale={0.93} whileHover={{ y: -4 }}>
                <div className="tier-header">
                  <div className="tier-name">{PLANS.starter.name}</div>
                  <p className="tier-target">{PLANS.starter.target}</p>
                </div>
                <div className="tier-price-box">
                  <div className="tier-future-strikethrough">
                    <span style={{ fontWeight: 700, color: '#15803d', fontSize: '13px', display: 'inline-block' }}>
                      {PLANS.starter.prices[displayCurrency].note}
                    </span>
                  </div>
                  <div className="tier-launch-active">
                    <span className="currency">{CURRENCY_META[displayCurrency].symbol}</span>
                    <span className="amount">{PLANS.starter.prices[displayCurrency].launch}</span>
                    <span className="period">{PLANS.starter.period}</span>
                  </div>
                </div>
                <motion.button 
                  whileHover={{ scale: 1.015 }}
                  whileTap={{ scale: 0.98 }}
                  className="btn-ghost w-full"
                  onClick={() => handlePlanClick('starter')}
                >
                  {PLANS.starter.ctaText}
                </motion.button>
                <ul className="tier-features">
                  {PLANS.starter.features.map((feat, i) => (
                    <li key={i}>{feat}</li>
                  ))}
                </ul>
              </StaggerItem>

              {/* Team Tier (Recommended) */}
              <StaggerItem className="pricing-card recommended" y={65} scale={0.91} whileHover={{ y: -6 }}>
                <div className="recommended-badge">Recommended • Launch Access</div>
                <div className="tier-header">
                  <div className="tier-name">{PLANS.team.name}</div>
                  <p className="tier-target">{PLANS.team.target}</p>
                </div>
                <div className="tier-price-box">
                  <div className="tier-future-strikethrough">
                    {(billingCycle === 'annual' ? PLANS.team.prices[displayCurrency].futureAnnual : PLANS.team.prices[displayCurrency].futureMonthly) ? (
                      <>
                        <span className="struck-price">
                          {billingCycle === 'annual' ? PLANS.team.prices[displayCurrency].futureAnnual : PLANS.team.prices[displayCurrency].futureMonthly}
                        </span>
                        <span className="future-period">
                          {billingCycle === 'annual' ? '/ month billed annually' : '/ month after launch'}
                        </span>
                      </>
                    ) : (
                      <span style={{ fontWeight: 700, color: '#15803d', fontSize: '13px', display: 'inline-block' }}>
                        {PLANS.team.prices[displayCurrency].note}
                      </span>
                    )}
                  </div>
                  <div className="tier-launch-active">
                    <span className="currency">{CURRENCY_META[displayCurrency].symbol}</span>
                    <span className="amount">{PLANS.team.prices[displayCurrency].launch}</span>
                    <span className="period">{PLANS.team.period}</span>
                  </div>
                </div>
                <motion.button 
                  whileHover={{ scale: 1.015 }}
                  whileTap={{ scale: 0.98 }}
                  className="btn-primary w-full"
                  onClick={() => handlePlanClick('team')}
                >
                  {PLANS.team.ctaText}
                </motion.button>
                <ul className="tier-features">
                  {PLANS.team.features.map((feat, i) => (
                    <li key={i} className={i === 0 ? 'tier-feature-lead' : ''}>{feat}</li>
                  ))}
                </ul>
              </StaggerItem>

              {/* Pro Tier */}
              <StaggerItem className="pricing-card" x={30} y={55} scale={0.93} whileHover={{ y: -4 }}>
                <div className="tier-header">
                  <div className="tier-name">{PLANS.pro.name}</div>
                  <p className="tier-target">{PLANS.pro.target}</p>
                </div>
                <div className="tier-price-box">
                  <div className="tier-future-strikethrough">
                    {(billingCycle === 'annual' ? PLANS.pro.prices[displayCurrency].futureAnnual : PLANS.pro.prices[displayCurrency].futureMonthly) ? (
                      <>
                        <span className="struck-price">
                          {billingCycle === 'annual' ? PLANS.pro.prices[displayCurrency].futureAnnual : PLANS.pro.prices[displayCurrency].futureMonthly}
                        </span>
                        <span className="future-period">
                          {billingCycle === 'annual' ? '/ month billed annually' : '/ month after launch'}
                        </span>
                      </>
                    ) : (
                      <span style={{ fontWeight: 700, color: '#15803d', fontSize: '13px', display: 'inline-block' }}>
                        {PLANS.pro.prices[displayCurrency].note}
                      </span>
                    )}
                  </div>
                  <div className="tier-launch-active">
                    <span className="currency">{CURRENCY_META[displayCurrency].symbol}</span>
                    <span className="amount">{PLANS.pro.prices[displayCurrency].launch}</span>
                    <span className="period">{PLANS.pro.period}</span>
                  </div>
                </div>
                <motion.button 
                  whileHover={{ scale: 1.015 }}
                  whileTap={{ scale: 0.98 }}
                  className="btn-ghost w-full"
                  onClick={() => handlePlanClick('pro')}
                >
                  {PLANS.pro.ctaText}
                </motion.button>
                <ul className="tier-features">
                  {PLANS.pro.features.map((feat, i) => (
                    <li key={i} className={i === 0 ? 'tier-feature-lead' : ''}>{feat}</li>
                  ))}
                </ul>
              </StaggerItem>
            </StaggerContainer>

            {/* Clear Launch Policy Note */}
            {/* TODO: replace with finalized policy when launch pricing transitions */}
            <FadeUp delay={0.1} className="pricing-launch-policy-box">
              <p>
                <strong>What happens when launch ends?</strong> All workspaces registered during the public launch will receive at least 30 days advance notice before any billing begins, with an option to stay on a grandfathered free tier.
              </p>
            </FadeUp>
          </div>
        </section>

        {/* ════════════════════════════════════════════════════════════════
            9. FAQ & CLOSING CTA SECTION (DARK)
            Concise Questions + Single Contact Link + Primary Final Action
            ════════════════════════════════════════════════════════════════ */}
        <section id="faq" className="faq-section ">
          <div className="section-container">
            <div className="faq-two-col-layout">
              {/* Left Column: Sticky Header */}
              <div className="faq-intro-column">
                <FadeLeft className="sticky-faq-content">
                  <span className="section-kicker">QUESTIONS & ANSWERS</span>
                  <h2 className="section-title">
                    Frequently Asked Questions.
                  </h2>
                  <p className="section-description">
                    Everything you need to know about Paper5, GitHub development workflows, and team onboarding.
                  </p>
                </FadeLeft>
              </div>

              {/* Right Column: Clean Accordion Panels + Direct Contact Support Block */}
              <div className="faq-accordion-column">
                <StaggerContainer className="faq-accordion-container" staggerDelay={0.1}>
                  {faqs.map((faq, idx) => {
                    const isOpen = openFaq === idx
                    return (
                    <StaggerItem 
                      key={idx} 
                      className={`faq-item ${isOpen ? 'open' : ''}`}
                      y={24}
                      scale={0.98}
                    >
                      <button 
                        className="faq-question-btn"
                        onClick={() => toggleFaq(idx)}
                        aria-expanded={isOpen}
                      >
                        <span>{faq.question}</span>
                        <motion.span
                          animate={{ rotate: isOpen ? 180 : 0 }}
                          transition={{ duration: 0.22, ease: MOTION_EASE }}
                          style={{ display: 'inline-flex', alignItems: 'center' }}
                        >
                          <ChevronDown size={18} className="faq-chevron" />
                        </motion.span>
                      </button>
                      <AnimatePresence initial={false}>
                        {isOpen && (
                          <motion.div
                            key="answer"
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.26, ease: MOTION_EASE }}
                            style={{ overflow: 'hidden' }}
                          >
                            <div className="faq-answer-panel">
                              <p>{faq.answer}</p>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </StaggerItem>
                    )
                  })}
                </StaggerContainer>

                {/* Direct Contact Block placed immediately below FAQ list */}
                <ScaleReveal delay={0.15} scale={0.92} y={40} className="faq-contact-card" style={{ marginTop: '24px' }}>
                  <div className="contact-card-icon"><HelpCircle size={22} /></div>
                  <h3>Have a specific architecture question?</h3>
                  <p>Our core engineering team is available to discuss custom workflows and squad setups.</p>
                  <motion.button 
                    type="button" 
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className="btn-ghost btn-sm"
                    onClick={() => setIsContactOpen(true)}
                  >
                    <span>Speak with Our Team</span>
                    <ArrowRight size={14} />
                  </motion.button>
                </ScaleReveal>
              </div>
            </div>
          </div>
        </section>

        {/* ════════════════════════════════════════════════════════════════
            10. FULL-WIDTH CLOSING FINAL CTA SECTION
            Edge-to-edge black background from left to right + redesigned button
            ════════════════════════════════════════════════════════════════ */}
        <section className="final-cta-full-section" aria-label="Ready to Ship with Clarity" style={{ position: 'relative', overflow: 'hidden' }}>
          <ScrollParallax yRange={[-45, 45]} scaleRange={[0.95, 1.08]} style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
            <AmbientGlow color="rgba(59, 130, 246, 0.14)" size="560px" top="-160px" left="50%" />
          </ScrollParallax>
          <div className="section-container" style={{ position: 'relative', zIndex: 1 }}>
            <StaggerContainer className="final-cta-content" staggerDelay={0.14}>
              <StaggerItem className="final-cta-kicker" y={30}>
                READY TO SHIP WITH CLARITY
              </StaggerItem>
              <StaggerItem y={55} scale={0.94}>
                <h2 className="final-cta-headline">
                  Bring Clarity to the Way Your Team Works.
                </h2>
              </StaggerItem>
              <StaggerItem y={45}>
                <p className="final-cta-subheadline">
                  Give your agency one place to run weekly client sprints, auto-sync GitHub PRs, and share live progress without coordination drag.
                </p>
              </StaggerItem>
              <StaggerItem className="final-cta-action-row" y={40} scale={0.92}>
                <motion.button 
                  whileHover={{ scale: 1.025 }}
                  whileTap={{ scale: 0.98 }}
                  className="final-cta-action-btn" 
                  onClick={() => handleGetStarted('team')}
                >
                  <span>Start Building Free</span>
                  <ArrowRight size={18} className="final-cta-btn-arrow" />
                </motion.button>
              </StaggerItem>
              <StaggerItem className="final-cta-trust-strip" y={24}>
                <span>Free during launch</span>
                <span className="dot-sep" aria-hidden="true">•</span>
                <span>No credit card required</span>
              </StaggerItem>
            </StaggerContainer>
          </div>
        </section>
      </main>

      {/* FOOTER */}
      <MarketingFooter hideCTA={true} />

      {/* Modals */}
      <AlertModal message={alertMessage} onClose={() => setAlertMessage(null)} />
      <ContactModal isOpen={isContactOpen} onClose={() => setIsContactOpen(false)} />

      {claimedNotice && (
        <div style={{
          position: 'fixed',
          bottom: '24px',
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 99999,
          background: '#09090b',
          color: '#ffffff',
          padding: '12px 24px',
          borderRadius: '100px',
          fontSize: '13.5px',
          fontWeight: 700,
          boxShadow: '0 10px 30px rgba(0, 0, 0, 0.35)',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          border: '1px solid rgba(255, 255, 255, 0.2)',
          pointerEvents: 'none'
        }}>
          <span style={{ color: '#10b981', fontWeight: 900 }}>✓</span>
          <span>{claimedNotice}</span>
        </div>
      )}
    </div>
    </MotionProvider>
  )
}
