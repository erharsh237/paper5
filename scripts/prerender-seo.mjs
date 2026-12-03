import fs from 'node:fs'
import path from 'node:path'
import http from 'node:http'

const distDir = path.resolve(process.cwd(), 'dist')
const templatePath = path.join(distDir, 'index.html')

if (!fs.existsSync(templatePath)) {
  console.error('dist/index.html not found; skipping SEO prerender.')
  process.exit(1)
}

// T2: Remove internal video-production, benchmark, and prototype artifacts from production dist/
const INTERNAL_PUBLIC_ARTIFACTS = [
  'benchmark_audio.wav',
  'master_audio_ep01.wav',
  'max-character-model-sheet-v2.html',
  'max-visual-development.html',
  'office-environment-concept.html',
  'product-film.html',
  'sprintos_dashboard.html',
  'startup-chronicles-benchmark-v2.html',
  'startup-chronicles-benchmark.html',
  'startup-chronicles-ep01.html',
  'storyboard-benchmark-v2.html',
  'timeline-ep01.json'
]

let removedArtifacts = 0
for (const filename of INTERNAL_PUBLIC_ARTIFACTS) {
  const target = path.join(distDir, filename)
  if (fs.existsSync(target)) {
    fs.rmSync(target, { force: true })
    removedArtifacts++
  }
}
if (removedArtifacts > 0) {
  console.log(`Removed ${removedArtifacts} internal public artifacts from dist/.`)
}

const template = fs.readFileSync(templatePath, 'utf8')

const ROUTES = [
  {
    route: '/',
    title: 'Paper5 | Sprint & Client Delivery Workspace for Dev Agencies & Studios',
    description: 'Paper5 is the zero-input sprint and client delivery workspace for software dev agencies and studios (5–30 people). Auto-sync GitHub PRs, run weekly client sprints, and send automated Friday Shipped Digests.'
  },
  {
    route: '/features',
    title: 'Features: Team Task Management & Sprint Tracking | Paper5',
    description: 'Explore Paper5 features for software dev agencies: GitHub PR auto-sync, stalled-PR alerts, locked sprint scope, single-owner deliverables, and Friday Shipped Digests.'
  },
  {
    route: '/pricing',
    title: 'Pricing | Paper5 — Flat Team Pricing for Dev Agencies',
    description: 'Simple flat-rate pricing for software dev agencies and studios. Free Starter plan, Team, and Agency Pro tiers with GitHub PR auto-sync and client sprint reports.'
  },
  {
    route: '/product-integrations',
    title: 'Integrations: Connect GitHub, Google Calendar & Developer Stack | Paper5',
    description: 'Connect Paper5 with GitHub webhooks, Slack, Discord, Google Calendar, and REST API to automate sprint tracking and weekly client digests.'
  },
  {
    route: '/vs',
    title: 'Paper5 Comparisons | Jira, Linear, Trello, Asana & ClickUp',
    description: 'Compare Paper5 against Jira, Linear, Trello, Asana, and ClickUp for software dev agencies, startups, and small engineering teams.'
  },
  {
    route: '/vs/linear',
    title: 'Paper5 vs Linear: Client Delivery & Sprint Workspace for Dev Agencies (2026)',
    description: 'Compare Paper5 vs Linear for software dev agencies and 5–30 person studios. See how Paper5 adds automated Friday Shipped Digests, client sprint reports, and flat team pricing.'
  },
  {
    route: '/vs/jira',
    title: 'Paper5 vs Jira | Faster Sprint Tool for Dev Agencies',
    description: 'Compare Paper5 vs Jira for software dev agencies and studios. Zero-input GitHub PR tracking, flat pricing, and automated client reports without Jira bloat.'
  },
  {
    route: '/vs/trello',
    title: 'Paper5 vs Trello: Project Management Software for Small Teams (2026 Comparison)',
    description: 'See why software dev agencies upgrade from Trello to Paper5 for GitHub PR auto-sync, single-owner deliverables, and Friday Shipped Digests.'
  },
  {
    route: '/vs/asana',
    title: 'Paper5 vs Asana: The Agile Project Management Comparison for Startups',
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
    title: 'API Reference & Webhooks | Paper5',
    description: 'Paper5 REST API and GitHub webhook documentation for automating sprints, deliverables, and workspace telemetry.'
  },
  {
    route: '/about',
    title: 'About Paper5 | Our Mission',
    description: 'Learn why we built Paper5 — the zero-input sprint and client delivery workspace for software dev agencies and studios.'
  },
  {
    route: '/security',
    title: 'Security & Data Protection | Paper5',
    description: 'Learn how Paper5 secures agency and client workspaces with PostgreSQL Row-Level Security, AES-256 encryption, TLS 1.3, and TOTP 2FA.'
  },
  {
    route: '/changelog',
    title: 'Changelog | Paper5',
    description: 'Latest product updates, GitHub webhook automation, blocker detection, and sprint reporting releases from Paper5.'
  },
  {
    route: '/contact',
    title: 'Contact Us & Team Support | Paper5',
    description: 'Get in touch with the Paper5 engineering team for agency onboarding, custom workflows, or support.'
  },
  {
    route: '/privacy',
    title: 'Privacy Policy | Paper5',
    description: 'Paper5 privacy policy detailing data handling, security, and workspace ownership.'
  },
  {
    route: '/legal/terms',
    title: 'Terms of Service | Paper5 Legal',
    description: 'Paper5 Terms of Service for workspaces and agency teams.'
  },
  {
    route: '/legal/dpa',
    title: 'Data Processing Addendum (DPA) | Paper5 Legal',
    description: 'Paper5 Data Processing Addendum detailing GDPR, subprocessor safeguards, and data protection commitments.'
  },
  {
    route: '/legal/subprocessors',
    title: 'Subprocessors | Paper5 Legal',
    description: 'List of authorized third-party subprocessors used by Paper5 to deliver secure sprint workspace infrastructure.'
  }
]

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8'
}

const escapeAttr = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;')
const escapeHtml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

function injectMetadataAndRoot(baseHtml, { route, title, description, rootHtml, pageJsonLd }) {
  const canonical = route === '/' ? 'https://paper5.co/' : `https://paper5.co${route}`
  const t = escapeAttr(title)
  const d = escapeAttr(description)

  let html = baseHtml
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
    .replace(/<h1>[\s\S]*?<\/h1>\s*<p>[\s\S]*?<\/p>/, `<h1>${escapeHtml(title)}</h1>\n        <p>${escapeHtml(description)}</p>`)

  const fallbackRoot = `<main style="max-width:960px;margin:0 auto;padding:48px 24px;font-family:Inter,system-ui,sans-serif"><h1>${escapeHtml(title)}</h1><p>${escapeHtml(description)}</p></main>`
  const semanticRoot = rootHtml && rootHtml.trim().length > 80 ? rootHtml : fallbackRoot
  html = html.replace('<div id="root"></div>', `<div id="root">${semanticRoot}</div>`)

  if (pageJsonLd) {
    html = html.replace('</head>', `    <script id="page-jsonld" type="application/ld+json">${pageJsonLd}</script>\n  </head>`)
  }

  return html
}

function startStaticServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const reqUrl = new URL(req.url || '/', 'http://127.0.0.1')
      let filePath = path.join(distDir, decodeURIComponent(reqUrl.pathname))
      if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
        filePath = path.join(filePath, 'index.html')
      }
      if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        filePath = templatePath
      }
      const ext = path.extname(filePath).toLowerCase()
      res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' })
      fs.createReadStream(filePath).pipe(res)
    })
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address()
      resolve({ server, port: addr.port })
    })
  })
}

async function launchBrowser() {
  try {
    const { chromium } = await import('playwright-core')
    const candidates = [
      process.env.PLAYWRIGHT_EXECUTABLE_PATH,
      'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
      'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
      'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
      '/usr/bin/chromium',
      '/usr/bin/google-chrome'
    ].filter(Boolean)

    for (const exe of candidates) {
      if (fs.existsSync(exe)) {
        return await chromium.launch({ executablePath: exe, headless: true })
      }
    }
    return await chromium.launch({ headless: true })
  } catch {
    return null
  }
}

async function run() {
  const rendered = new Map()
  const browser = await launchBrowser()

  if (browser) {
    const { server, port } = await startStaticServer()
    try {
      const context = await browser.newContext({ viewport: { width: 1280, height: 800 } })
      // Block external analytics/fonts/third-party requests during build prerender for speed & determinism
      await context.route('**/*', (route) => {
        const url = route.request().url()
        if (url.startsWith(`http://127.0.0.1:${port}`) || url.startsWith('data:') || url.startsWith('blob:')) {
          return route.continue()
        }
        return route.abort()
      })

      const page = await context.newPage()
      for (const item of ROUTES) {
        const targetUrl = `http://127.0.0.1:${port}${item.route}`
        await page.goto(targetUrl, { waitUntil: 'domcontentloaded', timeout: 15000 })
        await page.waitForFunction(() => {
          const root = document.getElementById('root')
          return Boolean(root && root.querySelector('h1') && root.innerHTML.length > 200)
        }, { timeout: 10000 }).catch(() => {})
        await page.waitForTimeout(250)

        const snapshot = await page.evaluate(() => {
          // Remove transient preloader / cookie banner overlays from static snapshot
          const root = document.getElementById('root')
          const clone = root ? root.cloneNode(true) : null
          if (clone) {
            clone.querySelectorAll('.initial-preloader, .privacy-notice-banner, [data-testid="privacy-notice"]').forEach((el) => el.remove())
            // Ensure hero/content sections are visible in static HTML even if framer-motion hasn't scrolled
            clone.querySelectorAll('[style*="opacity: 0"]').forEach((el) => {
              el.style.opacity = '1'
              el.style.transform = 'none'
            })
          }
          const title = document.title || ''
          const desc = document.querySelector('meta[name="description"]')?.getAttribute('content') || ''
          const jsonLd = document.getElementById('page-jsonld')?.textContent || null
          return {
            rootHtml: clone ? clone.innerHTML : '',
            title,
            description: desc,
            pageJsonLd: jsonLd
          }
        })

        rendered.set(item.route, snapshot)
      }
      await context.close()
    } finally {
      await browser.close()
      server.close()
    }
    console.log(`Captured full semantic DOM snapshots for ${rendered.size} routes via headless Chromium.`)
  } else {
    console.log('Headless Chromium not available; using semantic fallback HTML for prerendered routes.')
  }

function getSitemapMeta(route) {
  if (route === '/') return { changefreq: 'daily', priority: '1.0' }
  if (['/features', '/pricing', '/product-integrations'].includes(route) || route.startsWith('/vs/')) {
    return { changefreq: 'weekly', priority: '0.9' }
  }
  if (route === '/vs' || route === '/docs') return { changefreq: 'weekly', priority: '0.8' }
  if (route === '/docs/api') return { changefreq: 'monthly', priority: '0.8' }
  if (route === '/changelog') return { changefreq: 'weekly', priority: '0.7' }
  if (['/about', '/security', '/contact'].includes(route)) return { changefreq: 'monthly', priority: '0.7' }
  if (route === '/privacy' || route.startsWith('/legal/')) return { changefreq: 'monthly', priority: '0.5' }
  return { changefreq: 'monthly', priority: '0.6' }
}

function buildSitemapXml(routes, lastmod) {
  const urls = routes.map(({ route }) => {
    const { changefreq, priority } = getSitemapMeta(route)
    const loc = `https://paper5.co${route === '/' ? '/' : route}`
    return [
      '  <url>',
      `    <loc>${loc}</loc>`,
      `    <lastmod>${lastmod}</lastmod>`,
      `    <changefreq>${changefreq}</changefreq>`,
      `    <priority>${priority}</priority>`,
      '  </url>'
    ].join('\n')
  })

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls,
    '</urlset>',
    ''
  ].join('\n')
}

  for (const item of ROUTES) {
    const snap = rendered.get(item.route)
    const html = injectMetadataAndRoot(template, {
      route: item.route,
      title: snap?.title || item.title,
      description: snap?.description || item.description,
      rootHtml: snap?.rootHtml || '',
      pageJsonLd: snap?.pageJsonLd || null
    })

    if (item.route === '/') {
      fs.writeFileSync(templatePath, html, 'utf8')
    } else {
      const outDir = path.join(distDir, item.route.replace(/^\//, ''))
      fs.mkdirSync(outDir, { recursive: true })
      fs.writeFileSync(path.join(outDir, 'index.html'), html, 'utf8')
    }
  }

  const lastmod = new Date().toISOString().slice(0, 10)
  const sitemapXml = buildSitemapXml(ROUTES, lastmod)
  const distSitemapPath = path.join(distDir, 'sitemap.xml')
  fs.rmSync(distSitemapPath, { force: true })
  fs.writeFileSync(distSitemapPath, sitemapXml, 'utf8')

  const publicSitemapPath = path.resolve(process.cwd(), 'public', 'sitemap.xml')
  if (fs.existsSync(path.dirname(publicSitemapPath))) {
    fs.rmSync(publicSitemapPath, { force: true })
    fs.writeFileSync(publicSitemapPath, sitemapXml, 'utf8')
  }

  console.log(`Generated ${ROUTES.length} full semantic SEO route HTML files and sitemap.xml in dist/ (${lastmod}).`)
}

await run()
