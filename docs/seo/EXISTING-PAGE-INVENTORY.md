# Paper5 — Phase 0 Existing Page Inventory

**Audit Date:** 2026-12-02 (`Verified` against `src/App.jsx`, `public/sitemap.xml`, `scripts/prerender-seo.mjs`)

## A. Public Marketing & Documentation Pages (`paper5.co`)

| Route | Component | In Sitemap | Prerendered | Primary `<h1>` | `SEOHead` / Canonical | Status & Gaps |
|---|---|---:|---:|---|---|---|
| `/` | `Landing.jsx` + `AetherFlowHero.jsx` | Yes (`1.0`) | Base `index.html` | "Your team. Your work. One place to make it happen." | Yes (`https://paper5.co/`) | Generic H1 (0 target keywords); `₹` currency hardcoded on global site |
| `/pricing` | `Landing.jsx` | Yes (`0.9`) | Yes | Same as `/` | Yes (`https://paper5.co/pricing`) | Duplicate body/H1 with `/`; relies on JS scroll to `#pricing` |
| `/features` | `Features.jsx` | Yes (`0.9`) | Yes | "Architected for High-Velocity Engineering Teams." | Yes (`https://paper5.co/features`) | Uses "small engineering teams" positioning vs homepage "dev agencies" |
| `/product-integrations` | `ProductIntegrationsPage.jsx` | Yes (`0.9`) | Yes | "Connect Your Entire Developer Stack in Seconds." | Yes (`https://paper5.co/product-integrations`) | Good structure; missing `BreadcrumbList` / `SoftwareApplication` link |
| `/vs/trello` | `ComparisonPage.jsx` | Yes (`0.9`) | Yes | "Paper5 vs Trello: Which Task Management Software..." | Yes (`https://paper5.co/vs/trello`) | Has `BreadcrumbList` + `FAQPage`; verify CSV/JSON import claim accuracy |
| `/vs/asana` | `ComparisonPage.jsx` | Yes (`0.9`) | Yes | Dynamic `data.h1` | Yes (`https://paper5.co/vs/asana`) | Good AEO quick-answer + matrix; positioning uses "small teams/startups" |
| `/vs/clickup` | `ComparisonPage.jsx` | Yes (`0.9`) | Yes | Dynamic `data.h1` | Yes (`https://paper5.co/vs/clickup`) | Good AEO quick-answer + matrix |
| `/vs/jira` | `ComparisonPage.jsx` | Yes (`0.9`) | Yes | Dynamic `data.h1` | Yes (`https://paper5.co/vs/jira`) | Good AEO quick-answer + matrix |
| `/docs` | `DocsPage.jsx` | Yes (`0.8`) | Yes | "Paper5 Developer Documentation" | Yes (`https://paper5.co/docs`) | Strong technical hub |
| `/docs/api` | `DocsPage.jsx` | Yes (`0.8`) | Yes | "Paper5 Developer Documentation" | Yes (`https://paper5.co/docs/api`) | Shares H1 with `/docs` |
| `/about` | `AboutUs.jsx` | Yes (`0.7`) | Yes | "Building the Operating System for Modern Teams." | Yes (`https://paper5.co/about`) | Missing founder/team entity details & `Organization` / `Person` verification |
| `/security` | `MarketingPages.jsx` (`Security`) | Yes (`0.7`) | Yes | "Security & Data Protection" | Yes (`https://paper5.co/security`) | Solid trust page; not in main header nav (footer only) |
| `/changelog` | `MarketingPages.jsx` (`Changelog`) | Yes (`0.7`) | Yes | "Changelog" | Yes (`https://paper5.co/changelog`) | Thin content (only Sep & Oct 2026 bullets) |
| `/contact` | `Contact.jsx` | Yes (`0.7`) | Yes | "We are here to help." | Yes (`https://paper5.co/contact`) | Clean; includes `support@paper5.co` & `security@paper5.co` |
| `/privacy` | `Privacy.jsx` -> `Legal.jsx` | Yes (`0.5`) | Yes | Rendered via Markdown | Yes (`https://paper5.co/privacy`) | Valid |
| `/legal/terms` | `Legal.jsx` | Yes (`0.5`) | Yes | Rendered via Markdown | Yes (`https://paper5.co/legal/terms`) | Valid |
| `/legal/dpa` | `Legal.jsx` | Yes (`0.5`) | **No** | Rendered via Markdown | Yes (`https://paper5.co/legal/dpa`) | Orphan (not in footer) & missing from `prerender-seo.mjs` |
| `/legal/subprocessors` | `Legal.jsx` | Yes (`0.5`) | **No** | Rendered via Markdown | Yes (`https://paper5.co/legal/subprocessors`) | Orphan (not in footer) & missing from `prerender-seo.mjs` |

## B. Non-Indexable / Utility / Authenticated Routes (`app.paper5.co` & Utility)

| Route | Component | `noIndex` | `robots.txt` / Header | Notes |
|---|---|---:|---|---|
| `/login`, `/signup`, `/verify`, `/forgot-password`, `/join` | Auth pages | Yes (`noIndex={true}`) | Disallowed in `robots.txt` | Properly protected |
| `/thank-you`, `/404`, `/error`, `/500` | Utility pages | Yes (`noIndex={true}`) | Disallowed / error | Properly protected |
| `/workspace`, `/:workspaceId/*` | `WorkspaceGuard` | Yes (`noIndex`) | Disallowed + `X-Robots-Tag: noindex, nofollow` on `app.paper5.co` | Properly protected |
| `/sprint-report` | `SprintReport.jsx` | **MISSING** | **Not disallowed** | **Risk:** Shareable token URL lacks `noIndex` |
