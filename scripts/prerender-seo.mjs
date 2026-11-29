import fs from 'node:fs'
import path from 'node:path'

const distDir = path.resolve(process.cwd(), 'dist')
const templatePath = path.join(distDir, 'index.html')

if (!fs.existsSync(templatePath)) {
  console.error('dist/index.html not found; skipping SEO prerender.')
  process.exit(1)
}

const template = fs.readFileSync(templatePath, 'utf8')

const ROUTES = [
  {
    route: '/features',
    title: 'Features | Paper5 — Zero-Input Sprint & GitHub PR Sync',
    description: 'Explore Paper5 features for software dev agencies: GitHub PR auto-sync, stalled-PR alerts, locked sprint scope, single-owner deliverables, and Friday Shipped Digests.'
  },
  {
    route: '/pricing',
    title: 'Pricing | Paper5 — Flat Team Pricing for Dev Agencies',
    description: 'Simple flat-rate pricing for software dev agencies and studios. Free Starter plan, Team, and Agency Pro tiers with GitHub PR auto-sync and client sprint reports.'
  },
  {
    route: '/product-integrations',
    title: 'Integrations | Paper5 — GitHub, Slack, Discord & Google Calendar',
    description: 'Connect Paper5 with GitHub webhooks, Slack, Discord, Google Calendar, and REST API to automate sprint tracking and weekly client digests.'
  },
  {
    route: '/vs/jira',
    title: 'Paper5 vs Jira | Faster Sprint Tool for Dev Agencies',
    description: 'Compare Paper5 vs Jira for software dev agencies and studios. Zero-input GitHub PR tracking, flat pricing, and automated client reports without Jira bloat.'
  },
  {
    route: '/vs/trello',
    title: 'Paper5 vs Trello | Dev Agency Sprint & PR Tracking Comparison',
    description: 'See why software dev agencies upgrade from Trello to Paper5 for GitHub PR auto-sync, single-owner deliverables, and Friday Shipped Digests.'
  },
  {
    route: '/vs/asana',
    title: 'Paper5 vs Asana | Engineering & Agency Sprint Comparison',
    description: 'Compare Paper5 vs Asana. Built for software dev agencies with flat pricing, GitHub PR automation, and automated weekly client progress reports.'
  },
  {
    route: '/vs/clickup',
    title: 'Paper5 vs ClickUp | Lightweight Sprint Workspace for Studios',
    description: 'Compare Paper5 vs ClickUp. Replace heavy workspace clutter with automated GitHub PR tracking, stalled-PR alerts, and clean client sprint reports.'
  },
  {
    route: '/docs',
    title: 'Documentation | Paper5',
    description: 'Guides for setting up Paper5 workspaces, GitHub webhooks, blocker detection, Slack/Discord alerts, and Friday Shipped Digests.'
  },
  {
    route: '/docs/api',
    title: 'API Reference | Paper5',
    description: 'Paper5 REST API and GitHub webhook documentation for automating sprints, deliverables, and workspace telemetry.'
  },
  {
    route: '/about',
    title: 'About | Paper5',
    description: 'Learn why we built Paper5 — the zero-input sprint and client delivery workspace for software dev agencies and studios.'
  },
  {
    route: '/security',
    title: 'Security & Tenant Isolation | Paper5',
    description: 'Learn how Paper5 secures agency and client workspaces with PostgreSQL Row-Level Security, AES-256 encryption, TLS 1.3, and TOTP 2FA.'
  },
  {
    route: '/changelog',
    title: 'Changelog | Paper5',
    description: 'Latest product updates, GitHub webhook automation, blocker detection, and sprint reporting releases from Paper5.'
  },
  {
    route: '/contact',
    title: 'Contact | Paper5',
    description: 'Get in touch with the Paper5 engineering team for agency onboarding, custom workflows, or support.'
  },
  {
    route: '/privacy',
    title: 'Privacy Policy | Paper5',
    description: 'Paper5 privacy policy detailing data handling, security, and workspace ownership.'
  },
  {
    route: '/legal/terms',
    title: 'Terms of Service | Paper5',
    description: 'Paper5 Terms of Service for workspaces and agency teams.'
  }
]

const escapeAttr = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;')

for (const item of ROUTES) {
  const canonical = `https://paper5.co${item.route}`
  const t = escapeAttr(item.title)
  const d = escapeAttr(item.description)

  let html = template
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${t}</title>`)
    .replace(/(<meta name="title" content=")[^"]*(")/, `$1${t}$2`)
    .replace(/(<meta name="description" content=")[^"]*(")/, `$1${d}$2`)
    .replace(/(<meta property="og:title" content=")[^"]*(")/, `$1${t}$2`)
    .replace(/(<meta property="og:description" content=")[^"]*(")/, `$1${d}$2`)
    .replace(/(<meta property="og:url" content=")[^"]*(")/, `$1${canonical}$2`)
    .replace(/(<meta name="twitter:title" content=")[^"]*(")/, `$1${t}$2`)
    .replace(/(<meta name="twitter:description" content=")[^"]*(")/, `$1${d}$2`)
    .replace(/(<meta name="twitter:url" content=")[^"]*(")/, `$1${canonical}$2`)
    .replace(/(<link rel="canonical" href=")[^"]*(")/, `$1${canonical}$2`)
    .replace(/<h1>[\s\S]*?<\/h1>\s*<p>[\s\S]*?<\/p>/, `<h1>${t}</h1>\n        <p>${d}</p>`)

  const outDir = path.join(distDir, item.route.replace(/^\//, ''))
  fs.mkdirSync(outDir, { recursive: true })
  fs.writeFileSync(path.join(outDir, 'index.html'), html, 'utf8')
}

console.log(`Generated ${ROUTES.length} static SEO route HTML files in dist/.`)
