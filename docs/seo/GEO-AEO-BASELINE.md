# Paper5 — Phase 0 GEO & AEO Baseline

**Date:** 2026-12-02  
**Scope:** Entity clarity, AI-readable architecture, `llms.txt`, crawler policies, and Answer Engine Optimization (AEO).

---

## 1. GEO Findings (`Verified`)

### GEO-01: Conflicting Product Positioning & Stale Tier Name Across Public Surfaces
- **Affected Files:** `public/llms.txt:3,42`, `index.html:6-10`, `src/components/AetherFlowHero.jsx:256`, `src/pages/Features.jsx`, `src/pages/ComparisonPage.jsx`, `src/seo.js:1-2`
- **Actual Evidence:**
  - `index.html`, `AetherFlowHero.jsx`, `MarketingFooter.jsx`, and `prerender-seo.mjs` define Paper5 as: *"Sprint & Client Delivery Workspace for Dev Agencies & Studios (5–30 people)"* with *"Friday Shipped Digests"* and *"Stalled-PR (>48h) detection"*.
  - `public/llms.txt:3` defines Paper5 as *"project management software... for small teams, startups, and agile engineering squads"* and still lists **`Scale Tier`** (`llms.txt:42`), even though the codebase/UI was updated to **Pro Tier** (`Integrations.jsx`, `plans.js`).
  - `src/seo.js:1-2` still says *"Connected Project Workspace for Small Teams"*.
- **Severity:** High
- **Expected Impact:** AI answer engines (ChatGPT Search, Perplexity, Gemini) receive contradictory entity definitions and outdated plan names.
- **Recommended Fix:** Standardize one canonical entity statement across `llms.txt`, `index.html`, `src/seo.js`, `Features.jsx`, `AboutUs.jsx`, and `ComparisonPage.jsx`, and update `Scale Tier` -> `Pro Tier` in `llms.txt` and `Landing.jsx:1231`.
- **Implementation Risk:** Low.
- **Verification Method:** Audit all occurrences of `Scale Tier` and canonical Paper5 description across `public/` and `src/`.

### GEO-02: Non-JS Crawlers & AI Bots See Empty `<div id="root"></div>`
- **Affected Files:** `scripts/prerender-seo.mjs`, `dist/*/index.html`
- **Actual Evidence:** `prerender-seo.mjs` only injects `<noscript><h1>...</h1><p>...</p></noscript>` and leaves `<div id="root"></div>` empty. Many AI fetchers do not execute client-side React.
- **Severity:** Critical
- **Expected Impact:** AI crawlers (`OAI-SearchBot`, `PerplexityBot`, `ClaudeBot`, `GPTBot`) cannot extract product matrices, pricing, FAQs, or documentation bodies from raw HTML.
- **Recommended Fix:** Upgrade prerendering (e.g., headless/Playwright static HTML snapshot of public marketing routes at build time) so `<div id="root">` contains full semantic HTML.
- **Implementation Risk:** Medium (test React hydration cleanly).
- **Verification Method:** `curl` rendered HTML in `dist/` and verify full headings, tables, and FAQs are present in DOM without JS.

### GEO-03: Unverified Claim in `/vs/trello` FAQ
- **Affected File:** `src/pages/ComparisonPage.jsx:45-47`
- **Actual Evidence:** FAQ states *"Paper5 allows small teams to import their existing task backlogs, project boards, and sprint cards easily using CSV and JSON exports."* No Trello CSV/JSON importer was found in `src/` during discovery.
- **Severity:** Medium (Credibility / Rule: "Do not invent features")
- **Recommended Fix:** Verify whether a Trello importer exists; if not, rewrite the answer to accurately describe current onboarding/setup without claiming an unbuilt CSV/JSON importer.
- **Implementation Risk:** Low.
- **Verification Method:** Codebase check + copy review.

---

## 2. AEO & Structured Data Findings (`Verified`)

### AEO-01: JSON-LD Coverage Gaps & Duplicate/Stale Schema
- **Affected Files:** `index.html:80-183`, `src/pages/ComparisonPage.jsx:200-240`, `src/components/SEOHead.jsx`
- **Actual Evidence:**
  - `index.html` embeds `Organization`, `WebSite`, `SoftwareApplication` (`price: "0", priceCurrency: "USD"`), and `FAQPage` globally on EVERY page — meaning `/features`, `/docs`, `/about`, `/contact`, and `/vs/*` all inherit the homepage `FAQPage` in static HTML!
  - `ComparisonPage.jsx` injects a second `FAQPage` via `SEOHead` (`#page-jsonld`), creating two `FAQPage` blocks on `/vs/*` pages.
  - `AboutUs.jsx`, `Features.jsx`, `DocsPage.jsx`, `ProductIntegrationsPage.jsx`, and `Security` lack `BreadcrumbList` schema.
- **Severity:** High
- **Recommended Fix:** Keep `Organization` and `WebSite` global; scope `SoftwareApplication` and homepage `FAQPage` to `/` (and `/pricing`), remove duplicate `FAQPage` on subpages, and add `BreadcrumbList` where breadcrumbs exist.
- **Implementation Risk:** Low.
- **Verification Method:** Validate rendered HTML with Schema.org / Rich Results Test.

### AEO-02: Missing Answer-First Educational & Question Clusters
- **Affected Surface:** `paper5.co` (no `/guides` or `/blog` section exists)
- **Actual Evidence:** Only `ComparisonPage.jsx` has an answer-first `quickAnswer` block + comparison table + FAQs. High-intent informational questions (*"What is single-owner task accountability?"*, *"How do dev agencies send Friday shipped digests?"*, *"Scrum vs Kanban for 5–30 person dev teams"*) have zero dedicated pages.
- **Severity:** High
- **Recommended Fix:** Create an editorial `/guides` hub with concise 40–60 word direct answers at the top of each guide, comparison tables, and Paper5 workflow links.
- **Implementation Risk:** Low.
- **Verification Method:** Inspect guide HTML structure and internal link graph.
