# Paper5 — Phase 0 Technical SEO Audit

Every finding includes: Affected URL/file, Actual evidence, Severity, Expected impact, Recommended fix, Implementation risk, Verification method, and Status label.

---

## Critical & High-Severity Findings

### TECH-01: Empty `<div id="root"></div>` in Prerendered HTML + Vercel Rewrite Conflict
- **Affected URL / File:** `scripts/prerender-seo.mjs:94-115`, `vercel.json:115-117`, all `https://paper5.co/*` marketing routes
- **Actual Evidence:** `scripts/prerender-seo.mjs` only injects `<title>`, `<meta>`, `<link rel="canonical">`, and `<noscript><h1>...</h1><p>...</p></noscript>` while leaving `<div id="root"></div>` empty. Additionally, `vercel.json:115-117` rewrites `/(pricing|features|about|...)` to `/index.html`, which can bypass `dist/<route>/index.html` when `cleanUrls` is not enabled.
- **Label:** `Verified`
- **Severity:** Critical
- **Expected Impact:** Non-JS crawlers, AI search bots (`PerplexityBot`, `OAI-SearchBot`, `ClaudeBot`), and slow-rendering bots see empty page bodies or homepage metadata instead of route-specific content.
- **Recommended Fix:** Enable `cleanUrls: true` / remove conflicting static route rewrites for prerendered paths in `vercel.json` (with approval), and render real semantic HTML content (or pre-rendered DOM snapshot) for key public routes during `prerender-seo.mjs`.
- **Implementation Risk:** Medium (requires build-time or headless prerender verification so hydration does not mismatch).
- **Verification Method:** `curl -s https://paper5.co/features` / local `vite preview` curl check verifying route-specific `<title>`, `<link rel="canonical">`, and visible `<h1>` + body text in initial HTML.

### TECH-02: Missing Prerendered Routes for `/legal/dpa` and `/legal/subprocessors`
- **Affected URL / File:** `public/sitemap.xml:109-119`, `scripts/prerender-seo.mjs:14-90`
- **Actual Evidence:** `sitemap.xml` lists 18 URLs including `/legal/dpa` and `/legal/subprocessors`, but `scripts/prerender-seo.mjs` only lists 15 routes (omitting both).
- **Label:** `Verified`
- **Severity:** Medium
- **Expected Impact:** Crawlers fetching `/legal/dpa` or `/legal/subprocessors` receive homepage metadata and `canonical="https://paper5.co/"`.
- **Recommended Fix:** Add `/legal/dpa` and `/legal/subprocessors` to `ROUTES` in `scripts/prerender-seo.mjs`.
- **Implementation Risk:** Low.
- **Verification Method:** Run `npm run build` and inspect `dist/legal/dpa/index.html` and `dist/legal/subprocessors/index.html`.

### TECH-03: `/pricing` Duplicates Homepage Content & H1
- **Affected URL / File:** `src/App.jsx:366`, `src/pages/Landing.jsx:222-234`
- **Actual Evidence:** `<Route path="/pricing" element={isAppSubdomain ? ... : <Landing />} />` renders the exact 1,440-line `Landing` component and `AetherFlowHero` `<h1>` ("Your team. Your work. One place to make it happen."), relying on `useEffect` (`Landing.jsx:177-185`) to scroll to `#pricing`.
- **Label:** `Verified`
- **Severity:** High
- **Expected Impact:** `/pricing` lacks a dedicated pricing `<h1>`, competes with `/` for the same body copy, and delays pricing visibility on mobile.
- **Recommended Fix:** Build a dedicated `/pricing` page (or dedicated pricing-first view with unique `<h1>`, comparison table, and pricing FAQ) while keeping `/#pricing` working for in-page navigation.
- **Implementation Risk:** Low–Medium.
- **Verification Method:** Inspect rendered DOM and `<title>`/`<h1>` at `/pricing` vs `/`.

### TECH-04: Shareable `/sprint-report` Route Lacks `noIndex` and `robots.txt` Disallow
- **Affected URL / File:** `src/pages/SprintReport.jsx:1-60`, `public/robots.txt:26-38`
- **Actual Evidence:** `SprintReport.jsx` has no `<SEOHead noIndex={true} />` and `/sprint-report` is absent from `public/robots.txt` `Disallow` rules.
- **Label:** `Verified`
- **Severity:** High (Privacy & Index Hygiene)
- **Expected Impact:** If a shared client sprint report URL (`?workspaceId=...&token=...`) is crawled or linked externally, it could be indexed in search results.
- **Recommended Fix:** Add `<SEOHead title="Sprint Report | Paper5" noIndex={true} />` in `SprintReport.jsx` and `Disallow: /sprint-report` in `public/robots.txt` (plus `X-Robots-Tag: noindex, nofollow` header for `/sprint-report` in `vercel.json` with approval).
- **Implementation Risk:** Low.
- **Verification Method:** Check `<meta name="robots" content="noindex, nofollow">` on `/sprint-report` and `robots.txt` rules.

### TECH-05: Stale Route Paths in `public/robots.txt`
- **Affected URL / File:** `public/robots.txt:8,13`
- **Actual Evidence:** `robots.txt` specifies `Allow: /integrations` (actual public route is `/product-integrations`; `/integrations` is a workspace route) and `Allow: /terms` (canonical is `/legal/terms`).
- **Label:** `Verified`
- **Severity:** Low
- **Expected Impact:** Minor crawler signal mismatch.
- **Recommended Fix:** Update `Allow: /integrations` -> `Allow: /product-integrations` and add `Allow: /security`, `Allow: /changelog`, `Allow: /legal/`.
- **Implementation Risk:** Low.
- **Verification Method:** Inspect `public/robots.txt` against `src/App.jsx` public routes.

### TECH-06: Unintended Internal Demo/Video Assets Exposed in `public/`
- **Affected URL / File:** `public/product-film.html`, `public/sprintos_dashboard.html`, `public/max-*.html`, `public/startup-chronicles-*.html`, `public/storyboard-benchmark-v2.html`, `public/*.wav`
- **Actual Evidence:** Internal video-production HTML/WAV files in `public/` are copied verbatim to `dist/` and exposed on `https://paper5.co/product-film.html` (which also contains `paras@paper5.co`).
- **Label:** `Verified`
- **Severity:** Medium
- **Expected Impact:** Internal prototype HTML files can be discovered/indexed on the production marketing domain.
- **Recommended Fix:** Move internal video/benchmark artifacts out of `public/` (or exclude from production build / add `X-Robots-Tag: noindex` if intentionally hosted).
- **Implementation Risk:** Low (verify video export scripts don't require them in `public/`).
- **Verification Method:** Check `dist/` after `npm run build`.

### TECH-07: Mobile LCP `6.0 s` & TBT `980 ms`
- **Affected URL / File:** `.lighthouse/optimized-perf.json`, `src/components/AetherFlowHero.jsx:12-90,229-293`
- **Actual Evidence:** Measured mobile LCP is `6.0 s` and TBT is `980 ms`. `AetherFlowHero` runs an HTML5 `<canvas>` particle animation on mount and hides the `<h1>` (`opacity: 0; filter: blur(6px)`) and subtext behind staggered `framer-motion` animations up to `1.73 s`.
- **Label:** `Measured` + `Verified`
- **Severity:** High
- **Expected Impact:** Fails Core Web Vitals mobile LCP (`<= 2.5 s`) and hurts mobile organic rankings and bounce rate.
- **Recommended Fix:** Render hero `<h1>` and subtext immediately at `opacity: 1` without `blur(6px)` or `>1s` stagger delay; defer/throttle `<canvas>` particle initialization via `requestIdleCallback` or `prefers-reduced-motion`.
- **Implementation Risk:** Low.
- **Verification Method:** Re-run Lighthouse mobile audit against local preview / production and confirm LCP `<= 2.5 s`.
