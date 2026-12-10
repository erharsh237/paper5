export function escapeHtml(value) {
  if (value === null || value === undefined) return ''
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export function resolveFirstName(user = {}) {
  const raw = String(user.full_name || user.username || (user.email ? user.email.split('@')[0] : '') || '')
    .replace(/[._-]+/g, ' ')
    .trim()
  if (!raw) return 'there'
  const first = raw.split(/\s+/)[0]
  return first.charAt(0).toUpperCase() + first.slice(1)
}

export function renderEmailCards(cards = [], { cardBg = '#f8fafc', cardBorder = '#e2e8f0', titleColor = '#0f172a' } = {}) {
  return (cards || [])
    .map(
      (c) => `
    <div style="background:${cardBg};border:1px solid ${cardBorder};border-radius:10px;padding:14px 16px;margin:0 0 10px;">
      <div style="font-size:14px;font-weight:700;color:${titleColor};margin:0 0 4px;">${escapeHtml(c.title)}</div>
      <div style="font-size:13.5px;line-height:1.55;color:#475569;margin:0;">${escapeHtml(c.body)}</div>
    </div>`
    )
    .join('')
}

export function renderBrandedEmail({
  eyebrow = 'PAPER5 UPDATE',
  eyebrowColor = '#64748b',
  headerBannerHtml = '',
  stepPillsHtml = '',
  headline,
  firstName,
  intro,
  cards = [],
  cardStyle,
  closing,
  ctaLabel = 'Open Paper5',
  ctaUrl = 'https://app.paper5.co/workspace',
  ctaBg = '#0f172a',
  founderSignoff = 'Team Paper5',
  unsubscribeUrl = '',
  footerReason = 'You are receiving this email because you have an account on Paper5.'
}) {
  const cardsHtml = renderEmailCards(cards, cardStyle)

  const html = `<!DOCTYPE html>
<html>
  <body style="margin:0;padding:24px 16px;background:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
    <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:14px;overflow:hidden;">
      ${headerBannerHtml}
      <div style="padding:32px;">
        <div style="font-size:18px;font-weight:800;letter-spacing:-0.02em;color:#0f172a;margin:0 0 18px;">Paper5</div>
        <div style="font-size:11px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:${eyebrowColor};margin:0 0 10px;">${escapeHtml(eyebrow)}</div>
        ${stepPillsHtml}
        <h1 style="font-size:24px;line-height:1.25;font-weight:800;color:#0f172a;margin:0 0 14px;">${escapeHtml(headline)}</h1>
        <p style="font-size:15px;line-height:1.6;color:#334155;margin:0 0 14px;">Hey ${escapeHtml(firstName)},</p>
        <p style="font-size:15px;line-height:1.6;color:#334155;margin:0 0 20px;">${escapeHtml(intro)}</p>
        ${cardsHtml}
        <p style="font-size:14.5px;line-height:1.6;color:#334155;margin:18px 0 22px;">${escapeHtml(closing)}</p>
        <div style="margin:0 0 24px;">
          <a href="${escapeHtml(ctaUrl)}" style="display:inline-block;background:${ctaBg};color:#ffffff!important;text-decoration:none;padding:12px 22px;border-radius:9px;font-size:14px;font-weight:700;">${escapeHtml(ctaLabel)} &rarr;</a>
        </div>
        <p style="font-size:14px;color:#475569;margin:0;">&mdash; ${escapeHtml(founderSignoff)}</p>
        <hr style="border:none;border-top:1px solid #e2e8f0;margin:26px 0 16px;" />
        <p style="font-size:12px;line-height:1.5;color:#94a3b8;margin:0;">
          ${escapeHtml(footerReason)}
          ${unsubscribeUrl ? ` <a href="${escapeHtml(unsubscribeUrl)}" style="color:#64748b;text-decoration:underline;">Unsubscribe from lifecycle emails</a>.` : ''}
        </p>
      </div>
    </div>
  </body>
</html>`

  const cardsText = (cards || []).map((c) => `- ${c.title}: ${c.body}`).join('\n')
  const text = [
    `Paper5 — ${eyebrow}`,
    headline,
    '',
    `Hey ${firstName},`,
    '',
    intro,
    '',
    cardsText,
    '',
    closing,
    '',
    `${ctaLabel}: ${ctaUrl}`,
    '',
    `— ${founderSignoff}`,
    unsubscribeUrl ? `\nUnsubscribe: ${unsubscribeUrl}` : ''
  ]
    .filter((line) => line !== undefined)
    .join('\n')

  return { html, text }
}

/**
 * 17 Additional Email Templates:
 * - 15 Lifecycle, Activation, Retention, Plan & Security templates
 * - 2 Holiday Specials (Christmas & New Year)
 */
export const LIFECYCLE_EMAIL_TEMPLATES = [
  // ── Activation & Deep Dive (4) ──────────────────────────────────────────────
  {
    key: 'day17_single_owner',
    category: 'lifecycle',
    name: 'Single-Owner Deliverables',
    triggerLabel: 'Day 17 after signup',
    minAgeDays: 17,
    subject: 'Why every Paper5 deliverable has one clear owner',
    headline: 'Eliminate "I thought you were doing that"',
    eyebrow: 'WORKFLOW GUIDE',
    ctaLabel: 'Review open deliverables',
    ctaPath: '/workspace',
    buildBody: () => ({
      intro: 'When three engineers are tagged on one ticket, nobody owns the merge. Paper5 enforces a single owner per deliverable so accountability stays crystal clear.',
      cards: [
        { title: 'One owner, zero ambiguity', body: 'Every deliverable shows exactly who is driving it across the finish line.' },
        { title: 'Clean handoffs when priorities shift', body: 'Reassign ownership in one click—Paper5 logs the change in your sprint history automatically.' }
      ],
      closing: 'Check your active sprint to make sure every priority task has a clear owner before Friday.'
    })
  },
  {
    key: 'day21_workflows',
    category: 'lifecycle',
    name: '8 Agile Workflows Switcher',
    triggerLabel: 'Day 21 after signup',
    minAgeDays: 21,
    subject: 'Outgrew Kanban? Try Scrum, Scrumban, XP, or FDD in one click',
    headline: 'Your workflow adapts as your agency grows',
    eyebrow: 'AGILE MODES',
    ctaLabel: 'Explore workflow modes',
    ctaPath: '/workspace',
    buildBody: () => ({
      intro: 'Every client project runs differently. Paper5 gives your team 8 structured agile workflows without needing plugins or custom Jira schemas.',
      cards: [
        { title: 'Kanban, Scrum & Scrumban', body: 'Move from continuous flow to fixed weekly sprints whenever a client retainer requires it.' },
        { title: 'XP, Lean, Stage-Gate, Crystal & FDD', body: 'Pick the exact cadence that matches your engineering culture and project risk.' }
      ],
      closing: 'Switch workflows anytime from your workspace settings.'
    })
  },
  {
    key: 'day24_integrations',
    category: 'lifecycle',
    name: 'Vercel & Calendar Integrations',
    triggerLabel: 'Day 24 after signup',
    minAgeDays: 24,
    subject: 'Connect Vercel deploys & Google Calendar to your sprint',
    headline: 'Keep deploys and deadlines in one view',
    eyebrow: 'INTEGRATIONS',
    ctaLabel: 'Open Integrations',
    ctaPath: '/workspace',
    buildBody: () => ({
      intro: 'Beyond GitHub PRs, Paper5 connects directly with the rest of your shipping stack so leads never have to jump between five tabs.',
      cards: [
        { title: 'Vercel deployment visibility', body: 'Track preview and production deployment health alongside active sprint deliverables.' },
        { title: 'Read-only Google Calendar sync', body: 'See sprint milestones and client demo dates right beside your engineering schedule.' }
      ],
      closing: 'Head to Workspace Integrations to toggle on your stack.'
    })
  },
  {
    key: 'day28_monthly_recap',
    category: 'lifecycle',
    name: '30-Day Workspace Milestone',
    triggerLabel: 'Day 28 after signup',
    minAgeDays: 28,
    subject: 'Your first month on Paper5 — ready for month two?',
    headline: 'One month of calmer sprint delivery',
    eyebrow: 'MILESTONE',
    ctaLabel: 'View workspace analytics',
    ctaPath: '/workspace',
    buildBody: ({ firstName }) => ({
      intro: `You've been on Paper5 for four weeks now, ${firstName}. Agencies that lock weekly sprint scopes and automate Friday digests save an average of 3+ hours of status meetings every week.`,
      cards: [
        { title: 'Audit your sprint velocity', body: 'Open Analytics to see shipped vs. stalled deliverables over the last 30 days.' },
        { title: 'Turn on auto Friday digests', body: 'Let Paper5 email your shipped summary automatically every Friday at 5 PM.' }
      ],
      closing: 'Reply anytime if you want us to review your workspace setup.'
    })
  },

  // ── Retention & Win-Back (4) ────────────────────────────────────────────────
  {
    key: 'inactive_7d',
    category: 'retention',
    name: '7-Day Gentle Nudge',
    triggerLabel: 'Day 7 (no active sprint)',
    minAgeDays: 7,
    isEligible: (ctx) => ctx.sprintCount === 0,
    subject: 'Your Paper5 workspace is waiting — need a 2-minute setup hand?',
    headline: 'Launch your first sprint in 2 minutes',
    eyebrow: 'QUICK START',
    ctaLabel: 'Create first sprint',
    ctaPath: '/workspace',
    buildBody: () => ({
      intro: 'We noticed you created your Paper5 account a week ago, but haven’t started your first sprint yet.',
      cards: [
        { title: 'Start with just 3 tasks', body: 'You don’t need to migrate your entire backlog—drop this week’s top 3 deliverables in and go.' },
        { title: 'Want us to set it up for you?', body: 'Hit reply with your workflow (Kanban or Scrum) and we’ll help configure your workspace.' }
      ],
      closing: 'Your workspace is saved and ready whenever you are.'
    })
  },
  {
    key: 'inactive_14d',
    category: 'retention',
    name: '14-Day Automation Reminder',
    triggerLabel: 'Day 14 (no GitHub & no sprint)',
    minAgeDays: 14,
    isEligible: (ctx) => !ctx.hasGithub && ctx.sprintCount === 0,
    subject: 'Still chasing devs on Slack? Let GitHub PR Auto-Sync do it',
    headline: 'Zero manual ticket updates',
    eyebrow: 'AUTOMATION',
    ctaLabel: 'Try PR Auto-Sync',
    ctaPath: '/workspace',
    buildBody: () => ({
      intro: 'Most teams abandon project tools because nobody remembers to update tickets. Paper5 fixes that by syncing straight from GitHub.',
      cards: [
        { title: 'Automatic status movement', body: 'Open a PR → In Progress. Request review → In Review. Merge → Shipped.' },
        { title: 'Works with your existing repos', body: 'Connect any repository in 60 seconds with zero changes to how your developers code.' }
      ],
      closing: 'Give it one sprint—you’ll never chase status updates again.'
    })
  },
  {
    key: 'inactive_30d',
    category: 'retention',
    name: '30-Day Founder Win-Back',
    triggerLabel: 'Day 30 (inactive workspace)',
    minAgeDays: 30,
    isEligible: (ctx) => ctx.sprintCount === 0,
    subject: 'What we shipped in Paper5 since you last logged in',
    headline: 'A lot is new in Paper5',
    eyebrow: 'WHAT’S NEW',
    ctaLabel: 'See what’s new',
    ctaPath: '/workspace',
    buildBody: () => ({
      intro: 'We’ve been shipping fast based on agency feedback—faster sprint boards, automated stalled-PR detection, and one-click client sprint reports.',
      cards: [
        { title: '48h Stalled-PR Alerts', body: 'Spot pull requests waiting silently in review before they derail your Friday demo.' },
        { title: 'Tokenized Client Reports', body: 'Share live, read-only sprint progress links with clients—no login required.' }
      ],
      closing: 'Your account is still active. Jump back in whenever your next sprint kicks off.'
    })
  },
  {
    key: 'friday_prep',
    category: 'retention',
    name: 'Weekly Friday Ritual',
    triggerLabel: 'Fridays (Day 14+)',
    minAgeDays: 14,
    isEligible: (ctx, nowDate) => nowDate.getUTCDay() === 5,
    subject: '30-second Friday ritual: review what shipped this week',
    headline: 'Wrap up the week cleanly',
    eyebrow: 'FRIDAY RITUAL',
    ctaLabel: 'Open Friday Digest',
    ctaPath: '/workspace',
    buildBody: () => ({
      intro: 'Before logging off for the weekend, take 30 seconds to review what your team shipped and clear any stalled PRs.',
      cards: [
        { title: 'Send your Shipped Digest', body: 'Deliver a clean summary to Slack, Discord, or your client’s inbox in one click.' },
        { title: 'Flag weekend blockers early', body: 'Tag anything waiting on review so Monday morning starts with zero guesswork.' }
      ],
      closing: 'Have a great weekend ahead!'
    })
  },

  // ── Workspace & Plan Lifecycle (4) ──────────────────────────────────────────
  {
    key: 'teammate_joined',
    category: 'lifecycle',
    name: 'Teammate Joined Notification',
    triggerLabel: 'Event: Invite accepted',
    minAgeDays: null,
    subject: 'New teammate joined your Paper5 workspace',
    headline: 'Your team is growing on Paper5',
    eyebrow: 'TEAM UPDATE',
    ctaLabel: 'Assign first deliverable',
    ctaPath: '/workspace',
    buildBody: ({ memberEmail = 'A teammate', workspaceName = 'your workspace' }) => ({
      intro: `${memberEmail} just accepted their invitation and joined ${workspaceName} on Paper5.`,
      cards: [
        { title: 'Assign a single-owner deliverable', body: 'Give them 1–2 active tasks so they immediately see their personal sprint queue.' },
        { title: 'Check GitHub username mapping', body: 'Make sure PR Auto-Sync matches their pull requests to their deliverables.' }
      ],
      closing: 'Everyone now shares the same live sprint visibility.'
    })
  },
  {
    key: 'sprint_completed',
    category: 'lifecycle',
    name: 'Sprint Completed Summary',
    triggerLabel: 'Event: Sprint closed',
    minAgeDays: null,
    subject: 'Sprint completed — share your shipped highlights',
    headline: 'Another sprint in the books',
    eyebrow: 'SPRINT WRAPPED',
    ctaLabel: 'Share client report',
    ctaPath: '/workspace',
    buildBody: ({ sprintName = 'your sprint', workspaceName = 'your workspace' }) => ({
      intro: `Nice work—${sprintName} in ${workspaceName} was just marked completed.`,
      cards: [
        { title: 'Send the Client Sprint Report', body: 'Copy the read-only tokenized report link so stakeholders see everything shipped.' },
        { title: 'Roll unfinished items cleanly', body: 'Start your next sprint and carry over only the deliverables that still matter.' }
      ],
      closing: 'Onward to the next sprint!'
    })
  },
  {
    key: 'upgrade_team',
    category: 'lifecycle',
    name: 'Starter → Team Upgrade Nudge',
    triggerLabel: 'Day 12+ (Starter plan)',
    minAgeDays: 12,
    isEligible: (ctx) => ctx.planId === 'starter',
    subject: 'Ready for unlimited sprints & Scrum/XP workflows?',
    headline: 'Unlock Team workflows on Paper5',
    eyebrow: 'PLAN UPGRADE',
    ctaLabel: 'Compare Team features',
    ctaPath: '/workspace',
    buildBody: () => ({
      intro: 'You’re currently on the Starter plan (1 active sprint, Ad-hoc & Kanban). When your agency runs parallel client projects, the Team plan removes the ceiling.',
      cards: [
        { title: 'Unlimited active sprints & workspaces', body: 'Run dedicated boards per client without archiving active work.' },
        { title: 'Scrum, XP, Lean & Scrumban unlocked', body: 'Plus Locked Sprint Scope to stop mid-sprint scope creep.' }
      ],
      closing: 'Upgrade anytime inside Workspace Billing—no migration needed.'
    })
  },
  {
    key: 'upgrade_pro',
    category: 'lifecycle',
    name: 'Team → Pro Scale Upgrade',
    triggerLabel: 'Day 25+ (Team plan)',
    minAgeDays: 25,
    isEligible: (ctx) => ctx.planId === 'team',
    subject: 'Running multiple client squads? Meet Paper5 Pro',
    headline: 'Built for multi-squad agencies',
    eyebrow: 'SCALE WITH PRO',
    ctaLabel: 'Explore Paper5 Pro',
    ctaPath: '/workspace',
    buildBody: () => ({
      intro: 'As your studio scales past a single delivery squad, Paper5 Pro unlocks enterprise-grade governance and executive visibility.',
      cards: [
        { title: 'All 8 Agile Workflows', body: 'Includes Stage-Gate, Crystal, and FDD alongside full team automation.' },
        { title: 'Priority support & higher limits', body: 'Direct founder Slack/email channel and expanded audit/webhook capacity.' }
      ],
      closing: 'Reply if you’d like a quick walkthrough of Pro for your agency.'
    })
  },

  // ── Security & Advocacy (3) ─────────────────────────────────────────────────
  {
    key: 'passkey_security',
    category: 'security',
    name: 'Passkey Security Prompt',
    triggerLabel: 'Day 16 after signup',
    minAgeDays: 16,
    subject: 'Sign in in 1 second — enable a Passkey on Paper5',
    headline: 'Passwordless login with Passkeys',
    eyebrow: 'ACCOUNT SECURITY',
    ctaLabel: 'Add a Passkey',
    ctaPath: '/workspace',
    buildBody: () => ({
      intro: 'Skip typing passwords and email OTP codes every morning. Paper5 supports WebAuthn Passkeys backed by Touch ID, Face ID, or Windows Hello.',
      cards: [
        { title: 'Phishing-resistant authentication', body: 'Your biometric key never leaves your device and protects client sprint data.' },
        { title: 'Takes 15 seconds to enable', body: 'Open Profile Settings → Security to register your laptop or phone.' }
      ],
      closing: 'Stay fast and secure.'
    })
  },
  {
    key: 'nps_feedback',
    category: 'retention',
    name: 'Day-20 NPS Feedback Check',
    triggerLabel: 'Day 20 after signup',
    minAgeDays: 20,
    subject: 'Quick 1-question check: how is Paper5 working for you?',
    headline: 'How would you rate Paper5 (1–5)?',
    eyebrow: 'FEEDBACK',
    ctaLabel: 'Share quick feedback',
    ctaPath: '/workspace',
    buildBody: ({ firstName }) => ({
      intro: `Hey ${firstName} — we're building Paper5 directly with early engineering leads and founders, so your honest feedback shapes what we build next.`,
      cards: [
        { title: 'Just reply with a number 1–5', body: '5 = loving it, 1 = something feels broken. One sentence on what you wish Paper5 did next is huge.' }
      ],
      closing: 'I personally read every reply. Thanks for helping make Paper5 sharper!'
    })
  },
  {
    key: 'agency_spotlight',
    category: 'lifecycle',
    name: 'Agency Spotlight Invite',
    triggerLabel: 'Day 35 after signup',
    minAgeDays: 35,
    subject: 'Want your dev agency featured in the Paper5 showcase?',
    headline: 'Feature your engineering studio',
    eyebrow: 'COMMUNITY',
    ctaLabel: 'Reply to get featured',
    ctaPath: '/workspace',
    buildBody: () => ({
      intro: 'We’re putting together short spotlights on fast-shipping dev agencies and software studios using Paper5 for client delivery.',
      cards: [
        { title: 'Backlink + client credibility', body: 'We highlight your studio, tech stack, and shipping workflow on paper5.co.' },
        { title: '5 minutes async', body: 'Just hit reply if you’re interested and we’ll send 3 short questions.' }
      ],
      closing: 'Would love to showcase what your team is building!'
    })
  },

  // ── Holiday Specials (2) ────────────────────────────────────────────────────
  {
    key: 'special_christmas',
    category: 'special',
    name: 'Christmas Special',
    triggerLabel: 'Dec 24–26 UTC (Automated)',
    minAgeDays: 0,
    isEligible: (_ctx, nowDate) => {
      const m = nowDate.getUTCMonth() + 1
      const d = nowDate.getUTCDate()
      return m === 12 && d >= 24 && d <= 26
    },
    subject: 'Merry Christmas from Paper5 — wishing your team a calm holiday 🎄',
    headline: 'Merry Christmas from Paper5 🎄',
    eyebrow: 'HOLIDAY GREETINGS',
    eyebrowColor: '#166534',
    ctaBg: '#166534',
    cardStyle: { cardBg: '#f0fdf4', cardBorder: '#bbf7d0', titleColor: '#14532d' },
    headerBannerHtml: `
      <div style="background:linear-gradient(135deg,#14532d 0%,#166534 55%,#991b1b 100%);padding:20px 32px;color:#ffffff;">
        <div style="font-size:11px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:#bbf7d0;">SEASON’S GREETINGS</div>
        <div style="font-size:20px;font-weight:800;margin-top:4px;">Wishing you peace, rest &amp; green builds ✨</div>
      </div>`,
    ctaLabel: 'Open Paper5',
    ctaPath: '/workspace',
    buildBody: ({ firstName }) => ({
      intro: `As the year winds down, we wanted to send a warm thank you for building with Paper5, ${firstName}. Step away from the keyboard, enjoy time with the people you love, and let your sprint boards wait until you're back.`,
      cards: [
        {
          title: 'Zero holiday status pings',
          body: 'Pause notifications or review your final shipped digest once—Paper5 keeps your sprint state safe while your team recharges.'
        },
        {
          title: 'Thank you for shipping with us',
          body: 'Having early teams like yours trust Paper5 means everything to us.'
        }
      ],
      closing: 'Wishing you and your team a joyful, restful Christmas!'
    })
  },
  {
    key: 'special_new_year',
    category: 'special',
    name: 'New Year Special',
    triggerLabel: 'Dec 31 – Jan 2 UTC (Automated)',
    minAgeDays: 0,
    isEligible: (_ctx, nowDate) => {
      const m = nowDate.getUTCMonth() + 1
      const d = nowDate.getUTCDate()
      return (m === 12 && d === 31) || (m === 1 && d <= 2)
    },
    subject: 'Happy New Year 2027 — ship faster with zero status meetings ✨',
    headline: 'Happy New Year 2027 ✨',
    eyebrow: 'NEW YEAR KICKOFF',
    eyebrowColor: '#4338ca',
    ctaBg: '#4f46e5',
    cardStyle: { cardBg: '#eef2ff', cardBorder: '#c7d2fe', titleColor: '#312e81' },
    headerBannerHtml: `
      <div style="background:linear-gradient(135deg,#0f172a 0%,#312e81 60%,#4f46e5 100%);padding:20px 32px;color:#ffffff;">
        <div style="font-size:11px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:#c7d2fe;">HELLO 2027</div>
        <div style="font-size:20px;font-weight:800;margin-top:4px;">New Year. Clean Sprints. Zero Bloat. 🚀</div>
      </div>`,
    ctaLabel: 'Plan your Q1 sprint',
    ctaPath: '/workspace',
    buildBody: ({ firstName }) => ({
      intro: `Happy New Year, ${firstName}! A fresh calendar is the best time to ditch noisy status meetings and start Q1 with clear, automated delivery.`,
      cards: [
        {
          title: '1. Archive last year’s finished sprints',
          body: 'Start January with a clean active board and locked Week-1 commitments.'
        },
        {
          title: '2. Turn on GitHub PR Auto-Sync + Friday Digests',
          body: 'Make 2027 the year your sprint reports write themselves every Friday.'
        }
      ],
      closing: 'Here’s to your fastest, calmest year of shipping yet!'
    })
  }
]

export function renderLifecycleTemplate({ template, user, extra = {}, appBaseUrl = 'https://app.paper5.co', unsubscribeUrl = '' }) {
  const firstName = resolveFirstName(user)
  const founderSignoff = (process.env.ONBOARDING_FOUNDER_NAME || 'Team Paper5').trim()
  const content = template.buildBody({ firstName, user, ...extra })
  const ctaUrl = `${appBaseUrl}${template.ctaPath || '/workspace'}`

  const { html, text } = renderBrandedEmail({
    eyebrow: template.eyebrow || 'PAPER5 UPDATE',
    eyebrowColor: template.eyebrowColor || '#64748b',
    headerBannerHtml: template.headerBannerHtml || '',
    headline: template.headline,
    firstName,
    intro: content.intro,
    cards: content.cards || [],
    cardStyle: template.cardStyle,
    closing: content.closing,
    ctaLabel: template.ctaLabel || 'Open Paper5',
    ctaUrl,
    ctaBg: template.ctaBg || '#0f172a',
    founderSignoff,
    unsubscribeUrl
  })

  return { subject: template.subject, html, text }
}

/**
 * Reference catalog of the 6 existing transactional templates so the Admin Console
 * can display and visually preview all 30 templates in one place.
 */
export function getTransactionalReferenceTemplates(appBaseUrl = 'https://app.paper5.co') {
  const sampleUser = { full_name: 'Harsh Pal', email: 'harsh@paper5.co' }
  const makePreview = (eyebrow, eyebrowColor, headline, intro, cards, ctaLabel, ctaBg = '#4f46e5') =>
    renderBrandedEmail({
      eyebrow,
      eyebrowColor,
      headline,
      firstName: 'Harsh',
      intro,
      cards,
      closing: 'Generated automatically when triggered inside Paper5.',
      ctaLabel,
      ctaUrl: `${appBaseUrl}/workspace`,
      ctaBg,
      founderSignoff: 'Paper5 Automated Mailer',
      footerReason: 'Transactional notification from Paper5.'
    }).html

  return [
    {
      key: 'tx_workspace_invite',
      category: 'transactional',
      name: 'Workspace Invitation',
      triggerLabel: 'Event: Invite sent',
      subject: "You've been invited to join Acme Studio on Paper5",
      sourceFile: 'api/invites.js',
      previewHtml: makePreview(
        'WORKSPACE INVITATION',
        '#4338ca',
        'Join Acme Studio on Paper5',
        "You've been invited to collaborate in Acme Studio as a member. This invitation link expires in 30 minutes.",
        [{ title: 'Role & Access', body: 'Direct sprint visibility, PR tracking, and single-owner deliverables.' }],
        'Accept Invitation'
      )
    },
    {
      key: 'tx_invite_resend',
      category: 'transactional',
      name: 'Regenerated Invite Link',
      triggerLabel: 'Event: Invite resent',
      subject: "You've been invited to join Acme Studio on Paper5 (Fresh Link)",
      sourceFile: 'api/workspace-members.js',
      previewHtml: makePreview(
        'NEW INVITATION LINK',
        '#4338ca',
        'Join Acme Studio on Paper5',
        'A fresh invitation link has been generated for you. Any previous invitation links have been deactivated for security.',
        [{ title: 'Security note', body: 'Only the newest invitation link remains active.' }],
        'Accept Invitation'
      )
    },
    {
      key: 'tx_task_assignment',
      category: 'transactional',
      name: 'Task / Deadline Assignment',
      triggerLabel: 'Event: Task assigned',
      subject: '📋 [Paper5] New Deadline Assigned: "Ship Auth Flow"',
      sourceFile: 'api/invites.js',
      previewHtml: makePreview(
        'TASK ASSIGNMENT',
        '#4338ca',
        'You have been assigned a new task',
        'A team member has assigned you to "Ship Auth Flow" in Acme Studio.',
        [{ title: 'Due Date & Priority', body: 'Due Dec 18, 2026 • Priority: HIGH' }],
        'Open Task in Paper5'
      )
    },
    {
      key: 'tx_blocker_alert',
      category: 'transactional',
      name: 'Blocker Alert',
      triggerLabel: 'Event: Blocker flagged',
      subject: '🚨 [Paper5] Blocker Flagged: "API Webhook Sync"',
      sourceFile: 'api/invites.js',
      previewHtml: makePreview(
        'BLOCKER ALERT',
        '#b91c1c',
        'A blocker has been reported',
        'A team member reported an obstacle on "API Webhook Sync".',
        [{ title: 'Blocker Reason', body: 'Waiting on staging OAuth callback approval.' }],
        'View Blocker on Dashboard',
        '#dc2626'
      )
    },
    {
      key: 'tx_password_reset',
      category: 'transactional',
      name: 'Password Reset',
      triggerLabel: 'Event: Forgot password',
      subject: 'Reset your Paper5 password',
      sourceFile: 'api/_publicHandlers.js',
      previewHtml: makePreview(
        'SECURITY & ACCOUNT',
        '#059669',
        'Reset Your Password 🔐',
        `We received a request to reset the password for your Paper5 account (${sampleUser.email}).`,
        [{ title: '24-hour expiration', body: 'If you did not request a password reset, you can safely ignore this email.' }],
        'Reset Password',
        '#10b981'
      )
    },
    {
      key: 'tx_shipped_digest',
      category: 'transactional',
      name: 'Friday Shipped Digest',
      triggerLabel: 'Cron: Fridays 17:00 UTC',
      subject: 'Acme Studio: Shipped Digest (84% done)',
      sourceFile: 'api/_shippedDigest.js',
      previewHtml: makePreview(
        'WEEKLY DIGEST',
        '#0f172a',
        'Acme Studio — Shipped Digest',
        'Sprint: Week 50 • Completion: 84% (16/19 tasks).',
        [
          { title: 'Shipped (16)', body: 'Auth hardening, Webhook retry queue, Client report share links.' },
          { title: 'Stalled / At Risk (1)', body: 'Mobile OAuth deep link — waiting >48h in review.' }
        ],
        'View Live Sprint Report',
        '#0f172a'
      )
    }
  ]
}
