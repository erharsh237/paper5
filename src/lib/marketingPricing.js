// Presentation-only marketing pricing configuration for paper5.co
// NOTE: Does NOT connect to Razorpay checkout or modify billing/entitlements.
// International USD post-launch prices are intentionally marked TBA until approved.

export const CURRENCY_STORAGE_KEY = 'p5_display_currency'

export function detectDefaultCurrency() {
  if (typeof window === 'undefined') return 'USD'
  try {
    const saved = window.localStorage.getItem(CURRENCY_STORAGE_KEY)
    if (saved === 'USD' || saved === 'INR') return saved

    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''
    const lang = (navigator.language || '').toLowerCase()
    if (tz === 'Asia/Kolkata' || tz === 'Asia/Calcutta' || lang.endsWith('-in')) {
      return 'INR'
    }
  } catch {
    // Fallback to USD
  }
  return 'USD'
}

export const MARKETING_PLANS = {
  starter: {
    id: 'starter',
    name: 'Starter',
    target: 'For solo developers and small squads establishing initial sprint cadence.',
    popular: false,
    ctaText: 'Start for Free',
    prices: {
      INR: { launch: '0', futureMonthly: null, futureAnnual: null, note: 'Free Forever Plan' },
      USD: { launch: '0', futureMonthly: null, futureAnnual: null, note: 'Free Forever Plan' }
    },
    period: '/ month • forever',
    features: [
      '1 Active Workspace',
      'Up to 3 squad members',
      '2 Agile Workflows (Ad-hoc, Kanban)',
      'Google Calendar Sync & Meeting Notes',
      'Personal focus dashboard & Sprint tracking',
      'Community developer support'
    ]
  },
  team: {
    id: 'team',
    name: 'Team',
    target: 'For growing dev agencies and product squads needing clear ownership, risk radar, and PR sync.',
    popular: true,
    ctaText: 'Start Team Free',
    prices: {
      INR: { launch: '0', futureMonthly: null, futureAnnual: null, note: 'Free Forever Plan' },
      USD: { launch: '0', futureMonthly: null, futureAnnual: null, note: 'Free Forever Plan' }
    },
    period: '/ month • forever',
    features: [
      'Everything in Starter, plus:',
      'Up to 5 workspaces and 7 squad members',
      '6 Agile Workflows (Kanban, Scrum, XP, Lean, Scrumban)',
      'Google Calendar & GitHub PR Sync',
      'Locked sprint boundary control & peer verification',
      'Connected meeting decisions & sync digests'
    ]
  },
  pro: {
    id: 'pro',
    name: 'Pro',
    target: 'For multi-squad agencies requiring custom methodologies, audit reporting, and API access.',
    popular: false,
    ctaText: 'Start Pro Free',
    prices: {
      INR: { launch: '0', futureMonthly: null, futureAnnual: null, note: 'Free Forever Plan' },
      USD: { launch: '0', futureMonthly: null, futureAnnual: null, note: 'Free Forever Plan' }
    },
    period: '/ month • forever',
    features: [
      'Everything in Team, plus:',
      'Up to 10 workspaces & unlimited squad members',
      'All 8 Agile Workflows (Spotify Squads, SAFe Enterprise)',
      'All Integrations (Google Calendar, GitHub, Slack, Discord, Vercel)',
      '1-Click API Webhooks & REST Sync Studio',
      'Compliance audit logs & CSV export',
      'Priority developer support'
    ]
  }
}

export const CURRENCY_META = {
  USD: { code: 'USD', symbol: '$', label: 'USD ($)' },
  INR: { code: 'INR', symbol: '₹', label: 'INR (₹)' }
}
