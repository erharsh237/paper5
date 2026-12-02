# Paper5 — SEO, GEO, AEO & SXO Implementation Log

**Branch:** `feat/seo-geo-aeo-sxo`  
**Baseline Commit:** `6ee82e8` (`feat: add Microsoft Clarity tracking script and update CSP`)

---

## Phase 1 — Technical SEO & Index Hygiene (Completed & Verified)

### T1 — Index Protection (`/sprint-report` & `robots.txt`)
- **`src/pages/SprintReport.jsx`**: Added `<SEOHead title="Sprint Report | Paper5" description="Shared client sprint report on Paper5." noIndex={true} />` across loading, error, and report states without modifying report fetching or token authorization logic.
- **`public/robots.txt`**: Added `Disallow: /sprint-report` across global and all bot user-agents; updated stale `Allow: /integrations` -> `Allow: /product-integrations`, `Allow: /terms` -> `Allow: /legal/`, and added `Allow: /security` and `Allow: /changelog`.
- **`vercel.json`**: Added `X-Robots-Tag: noindex, nofollow` response header for `/sprint-report(.*)`.
- **Verification (`Measured`):** Playwright check on `/sprint-report?workspaceId=test&token=test` confirmed `<meta name="robots" content="noindex, nofollow">`.

### T2 — Public Asset Cleanup
- **Dependency Inspection (`Verified`):** Confirmed the 12 internal HTML, WAV, and timeline JSON files in `public/` (`benchmark_audio.wav`, `master_audio_ep01.wav`, `max-character-model-sheet-v2.html`, `max-visual-development.html`, `office-environment-concept.html`, `product-film.html`, `sprintos_dashboard.html`, `startup-chronicles-benchmark-v2.html`, `startup-chronicles-benchmark.html`, `startup-chronicles-ep01.html`, `storyboard-benchmark-v2.html`, `timeline-ep01.json`) are used only by local video-production scripts (`scripts/render_*.mjs`, `scripts/generate_*.mjs`, `.agents/skills/paper5-video-production/scripts/render.mjs`), not by `src/`.
- **`scripts/prerender-seo.mjs` & `vercel.json`**: Removed those 12 internal artifacts from `dist/` at build time so local video scripts keep working while production builds never expose them, and removed `product-film.html` and `sprintos_dashboard.html` from the `vercel.json` 404 exclusion regex.
- **Verification (`Verified`):** Confirmed `0` remaining internal artifacts in `dist/` after `npm run build`.

### T3 — Mobile Performance (`AetherFlowHero.jsx`)
- **`src/components/AetherFlowHero.jsx`**:
  - Removed initial `opacity: 0`, `filter: blur(6px)`, and staggered `framer-motion` delays (`up to 1.73s`) on `<h1>`, `.aether-subtext`, `.aether-cta-row`, and `.aether-hero-trust-badges` so the hero paints immediately on first frame.
  - Deferred canvas particle animation startup with `requestIdleCallback` (with `setTimeout` fallback), removed duplicate `init()`, capped mobile particle count (`28` vs `75`), throttled mobile frame interval, paused via `IntersectionObserver` when off-screen, and respected `prefers-reduced-motion: reduce` (renders a single static frame without animation loop).
- **Verification (`Measured`):** `npm run build` succeeded; local Playwright mobile viewport (`390x844`, unthrottled) measured `/` LCP at `1128 ms` (`1.13 s`) with `0` console/page errors.

### T4 — Full Semantic Prerendering & Vercel Routing
- **`scripts/prerender-seo.mjs`**:
  - Added `/`, `/legal/dpa`, and `/legal/subprocessors` (all 18 `sitemap.xml` routes).
  - Uses `playwright-core` against a temporary local static server over `dist/` to capture full semantic `<div id="root">` HTML, route `<title>`, `<meta name="description">`, `<link rel="canonical">`, and `#page-jsonld` for all 18 routes (with semantic `<main><h1><p>` fallback if headless Chromium is unavailable in CI).
- **`vercel.json`**:
  - Enabled `"cleanUrls": true` and `"trailingSlash": false`.
  - Removed prerendered marketing routes from the `/index.html` rewrite so Vercel serves `dist/<route>/index.html` directly while keeping SPA rewrites for auth/utility/alias routes.
- **Verification (`Measured`):**
  - `npm run build` exited `0`, removing `12` internal artifacts and generating `18` full semantic HTML files (`dist/index.html` 72.8 KB, `dist/features/index.html` 40.3 KB, `dist/vs/jira/index.html` 44.5 KB, `dist/legal/dpa/index.html` 31.7 KB, `dist/legal/subprocessors/index.html` 36.3 KB).
  - Verified direct navigation, client navigation (`/` -> `/features`), React hydration (`Page errors: []`), and `robots`/`canonical` tags across routes.


---

## Phase 2 — Information Architecture, Dedicated `/pricing`, USD/INR Presentation & `/vs/linear` (Completed & Verified)

### T5 & T6 — Dedicated `/pricing` Page + USD/INR Currency Presentation
- **`src/lib/marketingPricing.js`**: Created shared presentation-only pricing config (`MARKETING_PLANS` with `starter`, `team`, `pro` — removing `scale` label). Defaults to `USD` internationally and `INR` when browser timezone/locale indicates India, with manual `USD ($)` / `INR (₹)` toggle persisted in `localStorage` (`p5_display_currency`). Zero Razorpay or billing changes. International post-launch USD prices are intentionally omitted (`Free during public launch`) rather than invented.
- **`src/pages/PricingPage.jsx` & `src/pages/PricingPage.css`**: Dedicated `/pricing` page with unique `<h1>` ("Simple, Flat-Rate Pricing for Dev Agencies & Studios."), above-the-fold 3-tier cards, Monthly/Annual & USD/INR toggles, capability comparison table, pricing FAQs, and `BreadcrumbList` + `SoftwareApplication` + `FAQPage` JSON-LD.
- **`src/pages/Landing.jsx` & `src/App.jsx` & `src/lib/routePrefetch.js`**: Updated `/pricing` route to render `PricingPage`, and updated `Landing.jsx` `#pricing` section to share `MARKETING_PLANS` and the USD/INR selector (`Pro` tier instead of `Scale`).

### T7 — `/vs` Hub, `/vs/linear`, and Unique `/docs/api` `<h1>`
- **`src/pages/ComparisonPage.jsx` & `src/App.jsx`**: Added `linear` (`/vs/linear`), replaced the `/vs` redirect with a dedicated `/vs` comparison hub view, linked `Comparisons` breadcrumb to `/vs`, and added `Paper5 vs Linear` to `src/components/MarketingFooter.jsx`.
- **`src/pages/DocsPage.jsx`**: Updated `/docs/api` `<h1>` to `"Paper5 API Reference & Webhooks"`.
- **`public/sitemap.xml`, `scripts/prerender-seo.mjs`, `vercel.json`**: Added `/vs` and `/vs/linear` to sitemap and prerendering (now 20 static HTML routes) and removed `vs` from the `/index.html` rewrite.


---

## Phase 3 — GEO & AEO (Completed & Verified)

### T8 — Canonical Entity Positioning & `Pro Tier` Alignment
- **`public/llms.txt` & `src/seo.js`**: Unified product positioning around Paper5 as the zero-input sprint and client delivery workspace for software dev agencies, studios (5–30 people), startups, and small engineering teams. Replaced stale `Scale Tier` with `Pro Tier`, added `/vs` and `/vs/linear`, and aligned support/security contacts (`support@paper5.co`, `security@paper5.co`).

### T9 — Structured Data Scoping & `BreadcrumbList` Coverage
- **`index.html`**: Scoped global JSON-LD to `Organization` (with `contactPoint`) and `WebSite` only, eliminating global `FAQPage` and `SoftwareApplication` leakage onto subpages.
- **`src/pages/Landing.jsx`**: Moved `SoftwareApplication` and homepage `FAQPage` into `Landing.jsx` via `SEOHead`.
- **`src/components/SEOHead.jsx` & Subpages**: Added `makeBreadcrumbJsonLd()` helper and wired `BreadcrumbList` schema to `Features.jsx`, `ProductIntegrationsPage.jsx`, `DocsPage.jsx`, `AboutUs.jsx`, `Contact.jsx`, and `MarketingContentPage.jsx` (`/security`, `/changelog`).

### T10 — Unverified Feature Claim Removed
- **`src/pages/ComparisonPage.jsx`**: Replaced the unverified Trello CSV/JSON import FAQ answer with an accurate description of Paper5's under-2-minute workspace setup and GitHub sync.

### Verification (`Verified`)
- `npm run build` exited `0` in `1.48s` and generated `20` full semantic HTML routes in `dist/`.
- JSON-LD validation across 12 representative routes in `dist/` passed with `0` syntax errors and `0` duplicate `FAQPage` blocks.


---

## Phase 4 — Content Strategy & Documentation Deliverables (Completed — Not Auto-Published)

- **`docs/seo/KEYWORD-RESEARCH.md`**: Mapped 4-category keyword clusters (Commercial, Problem, Educational, Comparison) with anti-cannibalization rules (`Unavailable` search volumes marked honestly).
- **`docs/seo/CONTENT-STRATEGY.md`**: Defined 5 topical authority pillars, phased 3-wave editorial calendar, and 5 ready-to-review pillar guide briefs (`/guides/*`) — kept in `docs/seo/` without auto-publishing.
- **`docs/seo/GEO-STRATEGY.md`**, **`docs/seo/AEO-STRATEGY.md`**, **`docs/seo/INTERNATIONAL-SEO-STRATEGY.md`**, and **`docs/seo/STRUCTURED-DATA-AUDIT.md`**: Documented entity consistency, answer-first architecture, USD/INR non-cloaking currency rules, and verified JSON-LD coverage.


---

## Phase 5 & 6 — SXO Polish, Final QA & Roadmap (Completed & Verified)

- **`src/components/AetherFlowHero.jsx`**: Updated homepage `<h1>` to `"Zero-input sprint workspace. Built for dev agencies."` for immediate search-intent clarity.
- **`docs/seo/SXO-CRO-STRATEGY.md`**, **`docs/seo/SEO-QA-REPORT.md`**, **`docs/seo/FINAL-SEO-ROADMAP.md`**: Documented SXO strategy, final automated QA results (`20/20` sitemap routes verified, `0` JSON-LD errors/duplicates, `0` mobile horizontal overflow, `0` page errors, `1200 ms` local unthrottled mobile LCP), and rollback plan.
