# Paper5 — Phase 0 SEO Baseline

**Date:** 2026-12-02  
**Scope:** `https://paper5.co` (Public Marketing) & `https://app.paper5.co` (Authenticated App)  
**Mode:** Read-Only Discovery (Phase 0)

---

## 1. Architecture Summary (`Verified`)
- **Stack:** React 18.3.1 + Vite 8.1.5 SPA (`src/App.jsx`), Vercel hosting (`vercel.json`), Node/Vercel serverless API (`api/*.js`), Supabase backend (`@supabase/supabase-js`).
- **Domain Split (`src/lib/domain.js`, `src/App.jsx`, `vercel.json`):**
  - `https://paper5.co` serves public marketing pages; `www.paper5.co` 301-redirects to `https://paper5.co/:path*` (`vercel.json:4-14`).
  - `https://app.paper5.co` serves authenticated workspace routes and sets `X-Robots-Tag: noindex, nofollow` (`vercel.json:191-203`).
- **Prerendering (`scripts/prerender-seo.mjs`):**
  - Post-build script generates 15 static `dist/<route>/index.html` files with route-specific `<title>`, `<meta name="description">`, OG/Twitter tags, `<link rel="canonical">`, and `<noscript><h1>...</h1><p>...</p></noscript>`.
  - **Gap:** `<div id="root"></div>` remains empty in all generated HTML files; JS execution is required to render actual page content.

---

## 2. Measured Performance & Lighthouse Baseline (`.lighthouse/`)

| Report File | Surface | Perf | SEO | A11y | Best Practices | LCP | FCP | TBT | CLS | Label |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---|
| `.lighthouse/baseline-mobile.json` | Mobile | `null` | `1.00` | `0.95` | `1.00` | — | — | — | — | `Measured` |
| `.lighthouse/optimized-perf.json` | Mobile | `0.56` | — | — | — | `6.0 s` | `0.9 s` | `980 ms` | `0` | `Measured` |
| `.lighthouse/desktop-perf.json` | Desktop | `0.95` | — | — | — | `1.3 s` | `0.5 s` | `110 ms` | `0` | `Measured` |

- **Core Web Vitals Target Gap (`Measured`):** Mobile LCP is `6.0 s` (target `<= 2.5 s`) and Mobile TBT is `980 ms` (`AetherFlowHero.jsx` canvas particle loop + staggered `framer-motion` hero text/CTA reveal delaying first paint of hero elements up to `1.73 s`).
- **Real-User Field Data (CrUX / GSC):** `Unavailable` (no GSC/CrUX API access in workspace).

---

## 3. Analytics & Search Tooling Baseline (`Verified` / `Unavailable`)
- **GA4 / GTM (`src/lib/metrics.js`, `.env`):** `VITE_GA_MEASUREMENT_ID` and `VITE_GTM_ID` are configured in `.env`, gated by `hasAnalyticsConsent()` via `PrivacyNotice`. SPA route tracking uses `trackPageView(location.pathname, document.title)` in `src/App.jsx:247-250`.
- **Microsoft Clarity (`index.html:185-193`):** Clarity tag `zmp3em8eiu` installed in `<head>` with CSP allowlist in `index.html:17` and `vercel.json:173`.
- **Vercel Analytics (`src/App.jsx:416-420`):** Consent-gated `@vercel/analytics/react`.
- **Google Search Console (`Unavailable`):** No GSC HTML verification meta tag found in `index.html`; GSC clicks, impressions, CTR, average position, and index coverage are `Unavailable` until GSC access/data is provided.
- **Organic Traffic / Backlinks / Rankings:** `Unavailable` (never fabricated).
