import { useState } from 'react'
import { Link } from 'react-router-dom'
import MarketingLayout from '../components/MarketingLayout'
import SEOHead from '../components/SEOHead'
import { getAppUrl } from '../lib/domain'
import { trackEvent } from '../lib/metrics'
import {
  MARKETING_PLANS,
  CURRENCY_META,
  CURRENCY_STORAGE_KEY,
  detectDefaultCurrency
} from '../lib/marketingPricing'
import './Landing.css'
import './PricingPage.css'

const PRICING_FAQS = [
  {
    question: 'How much does Paper5 cost during public launch?',
    answer: 'All Paper5 tiers—Starter, Team, and Pro—are $0 (₹0) during the public launch period. No credit card is required to create a workspace.'
  },
  {
    question: 'What happens when the public launch period ends?',
    answer: 'All workspaces registered during the public launch will receive at least 30 days advance notice before any billing begins, with an option to stay on the free-forever Starter tier.'
  },
  {
    question: 'Does Paper5 charge per seat or per workspace?',
    answer: 'Paper5 uses flat team tiers rather than punishing per-seat markups. Starter supports up to 3 members, Team supports up to 7 members across 5 workspaces, and Pro supports unlimited squad members across up to 10 workspaces.'
  },
  {
    question: 'Can we switch between USD and INR display currency?',
    answer: 'Yes. You can toggle between USD ($) and INR (₹) using the currency selector above. International visitors default to USD and visitors in India default to INR.'
  }
]

const MATRIX_ROWS = [
  { feature: 'Active Workspaces', starter: '1 Workspace', team: 'Up to 5 Workspaces', pro: 'Up to 10 Workspaces' },
  { feature: 'Squad Members', starter: 'Up to 3 members', team: 'Up to 7 members', pro: 'Unlimited members' },
  { feature: 'Agile Workflows', starter: '2 (Ad-hoc, Kanban)', team: '6 (Scrum, Kanban, XP, Lean, Scrumban)', pro: 'All 8 Methodology Tiers' },
  { feature: 'GitHub PR Auto-Sync', starter: '—', team: 'Included', pro: 'Included' },
  { feature: 'Locked Sprint Scope', starter: '—', team: 'Included', pro: 'Included' },
  { feature: 'Slack, Discord & Vercel Integrations', starter: 'Google Calendar only', team: 'Google Calendar + GitHub', pro: 'All Integrations + REST/Webhooks' },
  { feature: 'Compliance Audit Logs & CSV Export', starter: '—', team: '—', pro: 'Included' }
]

export default function PricingPage() {
  const [billingCycle, setBillingCycle] = useState('monthly')
  const [currency, setCurrency] = useState(() => detectDefaultCurrency())

  const handleCurrencyChange = (next) => {
    setCurrency(next)
    try {
      window.localStorage.setItem(CURRENCY_STORAGE_KEY, next)
    } catch {
      // Ignore storage failures
    }
  }

  const handlePlanClick = (planId) => {
    trackEvent('pricing_plan_click', { plan: planId, cycle: billingCycle, currency, source: 'pricing_page' })
    window.location.href = getAppUrl(`/signup?plan=${planId}`)
  }

  const symbol = CURRENCY_META[currency].symbol

  const pageJsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        '@id': 'https://paper5.co/pricing#breadcrumbs',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://paper5.co/' },
          { '@type': 'ListItem', position: 2, name: 'Pricing', item: 'https://paper5.co/pricing' }
        ]
      },
      {
        '@type': 'SoftwareApplication',
        '@id': 'https://paper5.co/#software-pricing',
        name: 'Paper5',
        applicationCategory: 'BusinessApplication',
        operatingSystem: 'Web, Cloud',
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: currency,
          availability: 'https://schema.org/InStock',
          description: 'Starter Plan is free forever; Team and Pro tiers are $0 during public launch.'
        }
      },
      {
        '@type': 'FAQPage',
        '@id': 'https://paper5.co/pricing#faq',
        mainEntity: PRICING_FAQS.map((faq) => ({
          '@type': 'Question',
          name: faq.question,
          acceptedAnswer: { '@type': 'Answer', text: faq.answer }
        }))
      }
    ]
  }

  return (
    <MarketingLayout>
      <SEOHead
        title="Pricing | Paper5 — Flat Team Pricing for Dev Agencies"
        description="Compare Paper5 Starter, Team, and Pro plans. Flat team pricing for software dev agencies and studios with GitHub PR auto-sync and automated Friday Shipped Digests."
        canonicalUrl="https://paper5.co/pricing"
        jsonLd={pageJsonLd}
      />

      <div className="pricing-page-container">
        <header className="pricing-page-hero">
          <nav className="pricing-page-breadcrumbs" aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            <span aria-hidden="true">/</span>
            <span>Pricing</span>
          </nav>
          <span className="section-kicker">TRANSPARENT PRICING</span>
          <h1 className="pricing-page-h1">
            Simple, Flat-Rate Pricing for Dev Agencies &amp; Studios.
          </h1>
          <p className="pricing-page-subtitle">
            Start free with zero credit card required. All Team and Pro features are unlocked at {symbol}0 during our public launch.
          </p>
        </header>

        <div className="pricing-controls-bar">
          <div className="billing-toggle-container" style={{ margin: 0 }}>
            <button
              type="button"
              className={`billing-toggle-btn ${billingCycle === 'monthly' ? 'active' : ''}`}
              onClick={() => setBillingCycle('monthly')}
            >
              Monthly
            </button>
            <button
              type="button"
              className={`billing-toggle-btn ${billingCycle === 'annual' ? 'active' : ''}`}
              onClick={() => setBillingCycle('annual')}
            >
              Annual
              <span className="billing-save-badge">Save 20%</span>
            </button>
          </div>

          <div className="currency-toggle-group" role="group" aria-label="Display currency">
            {(['USD', 'INR']).map((code) => (
              <button
                key={code}
                type="button"
                className={`currency-toggle-btn ${currency === code ? 'active' : ''}`}
                onClick={() => handleCurrencyChange(code)}
                aria-pressed={currency === code}
              >
                {CURRENCY_META[code].label}
              </button>
            ))}
          </div>
        </div>

        <div className="pricing-grid">
          {(['starter', 'team', 'pro']).map((key) => {
            const plan = MARKETING_PLANS[key]
            const priceInfo = plan.prices[currency]
            const futurePrice = billingCycle === 'annual' ? priceInfo.futureAnnual : priceInfo.futureMonthly

            return (
              <div key={plan.id} className={`pricing-card ${plan.popular ? 'recommended' : ''}`}>
                {plan.popular && (
                  <div className="recommended-badge">Recommended • Launch Access</div>
                )}
                <div className="tier-header">
                  <div className="tier-name">{plan.name}</div>
                  <p className="tier-target">{plan.target}</p>
                </div>
                <div className="tier-price-box">
                  <div className="tier-future-strikethrough">
                    {futurePrice ? (
                      <>
                        <span className="struck-price">{futurePrice}</span>
                        <span className="future-period">
                          {billingCycle === 'annual' ? '/ month billed annually' : '/ month after launch'}
                        </span>
                      </>
                    ) : (
                      <span style={{ fontWeight: 700, color: '#15803d', fontSize: '13px', display: 'inline-block' }}>
                        {priceInfo.note}
                      </span>
                    )}
                  </div>
                  <div className="tier-launch-active">
                    <span className="currency">{symbol}</span>
                    <span className="amount">{priceInfo.launch}</span>
                    <span className="period">{plan.period}</span>
                  </div>
                </div>
                <button
                  type="button"
                  className={`${plan.popular ? 'btn-primary' : 'btn-ghost'} w-full`}
                  onClick={() => handlePlanClick(plan.id)}
                >
                  {plan.ctaText}
                </button>
                <ul className="tier-features">
                  {plan.features.map((feat, i) => (
                    <li key={i} className={i === 0 && plan.id !== 'starter' ? 'tier-feature-lead' : ''}>
                      {feat}
                    </li>
                  ))}
                </ul>
              </div>
            )
          })}
        </div>

        <div className="pricing-launch-policy-box" style={{ marginTop: '28px' }}>
          <p>
            <strong>What happens when launch ends?</strong> All workspaces registered during the public launch will receive at least 30 days advance notice before any billing begins, with an option to stay on a grandfathered free tier.
          </p>
        </div>

        <section className="pricing-comparison-section">
          <h2>Compare Plan Capabilities</h2>
          <div className="pricing-matrix-wrap">
            <table className="pricing-matrix-table">
              <thead>
                <tr>
                  <th>Capability</th>
                  <th>Starter ({symbol}0)</th>
                  <th>Team ({symbol}0 launch)</th>
                  <th>Pro ({symbol}0 launch)</th>
                </tr>
              </thead>
              <tbody>
                {MATRIX_ROWS.map((row) => (
                  <tr key={row.feature}>
                    <td><strong>{row.feature}</strong></td>
                    <td>{row.starter}</td>
                    <td>{row.team}</td>
                    <td>{row.pro}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="pricing-faq-section">
          <h2>Pricing Questions &amp; Answers</h2>
          <div className="pricing-faq-list">
            {PRICING_FAQS.map((faq) => (
              <div key={faq.question} className="pricing-faq-item">
                <h3>{faq.question}</h3>
                <p>{faq.answer}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </MarketingLayout>
  )
}
