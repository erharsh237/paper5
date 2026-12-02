# Paper5 — Phase 0 Implementation Roadmap & Task Tracker

**Status:** Awaiting User Review & Approval (Phase 0 complete — zero source files modified).  
**Branch Strategy:** Create dedicated feature branch (e.g., `feat/seo-geo-aeo-sxo`) before Phase 1. Do NOT auto-push or auto-deploy.

---

## Recommended Implementation Sequence

1. **Phase 1 — Technical SEO & Index Hygiene (Highest ROI, Lowest Risk)**
   - `T1`: Fix `SprintReport.jsx` (`noIndex={true}`) + `robots.txt` (`Disallow: /sprint-report`, fix `/product-integrations` & `/legal/` paths).
   - `T2`: Add `/legal/dpa` & `/legal/subprocessors` to `scripts/prerender-seo.mjs` and remove/relocate internal `public/*.html` & `public/*.wav` demo files.
   - `T3`: Fix Mobile LCP (`6.0 s` -> `<= 2.5 s`) by removing `opacity: 0; blur(6px)` initial hero blocking in `AetherFlowHero.jsx` and deferring canvas particles.
   - `T4`: Upgrade `scripts/prerender-seo.mjs` to generate full static HTML snapshots (real `<div id="root">` content) + resolve `vercel.json` rewrite conflict (with approval).

2. **Phase 2 — Information Architecture & Dedicated `/pricing` + `/vs/linear`**
   - `T5`: Separate `/pricing` from `Landing.jsx` into a dedicated high-converting pricing page (with unique `<h1>`, plan matrix, and USD-consistent display).
   - `T6`: Align `Landing.jsx` `PLANS.scale` -> `Pro` and standardize currency presentation (`SXO-01`).
   - `T7`: Add `/vs` hub page and `/vs/linear` comparison page; fix `/docs/api` unique `<h1>`.

3. **Phase 3 — GEO & AEO**
   - `T8`: Unify canonical Paper5 entity positioning + `Pro Tier` across `llms.txt`, `src/seo.js`, `Features.jsx`, `AboutUs.jsx`, and `ComparisonPage.jsx`.
   - `T9`: Scope `index.html` `FAQPage` & `SoftwareApplication` schema cleanly (avoid duplicate `FAQPage` on `/vs/*`), add `BreadcrumbList` to `Features`, `DocsPage`, `ProductIntegrationsPage`, `AboutUs`, `Security`.
   - `T10`: Verify/correct Trello CSV/JSON import claim in `ComparisonPage.jsx:46`.

4. **Phase 4 — Content Authority (`/guides` Cluster)**
   - `T11`: Draft 5 foundational Pillar guides (Team Accountability, Startup Sprint Execution, Scrum vs Kanban for Dev Agencies, Eliminating Status Meetings, Client Sprint Reporting) with answer-first intros — for review before publishing.

5. **Phase 5 & 6 — SXO Polish & Independent Audit**
   - `T12`: Optimize homepage `<h1>` for search intent + value prop clarity, verify mobile UX, run Lighthouse + schema validation + independent QA audit.

---

## Prioritized Task Tracker

| Task ID | Issue | Affected URL / File | Priority | Impact | Effort | Risk | Status | Verification Evidence |
|---|---|---|---|---|---|---|---|---|
| `T1` | `/sprint-report` missing `noIndex`; stale `robots.txt` paths | `src/pages/SprintReport.jsx`, `public/robots.txt` | P0 | High (Privacy) | Low | Low | Pending | `<meta name="robots" content="noindex, nofollow">` |
| `T2` | Missing prerender for legal docs; exposed demo HTML/WAV in `public/` | `scripts/prerender-seo.mjs`, `public/*.html`, `public/*.wav` | P0 | Medium | Low | Low | Pending | `dist/` file check after build |
| `T3` | Mobile LCP `6.0 s` due to hero motion blur/delay & canvas | `src/components/AetherFlowHero.jsx` | P0 | High (CWV/SXO) | Medium | Low | Pending | Lighthouse mobile LCP `<= 2.5 s` |
| `T4` | Empty `<div id="root">` in prerendered HTML + `vercel.json` rewrite | `scripts/prerender-seo.mjs`, `vercel.json` | P0 | Critical (SEO/GEO) | Medium | Medium | Pending | `curl` HTML check on built routes |
| `T5` | `/pricing` duplicates `/` HTML & H1 | `src/App.jsx`, `src/pages/Landing.jsx` | P1 | High (SEO/CRO) | Medium | Low | Pending | Unique `<h1>` & above-fold pricing |
| `T6` | `₹` currency vs `USD` schema + stale `Scale` ref | `src/pages/Landing.jsx` | P1 | High (Intl/CRO) | Low | Low | Pending | Matching currency & schema |
| `T7` | Missing `/vs/linear`, `/vs` hub, duplicate `/docs/api` `<h1>` | `src/pages/ComparisonPage.jsx`, `src/pages/DocsPage.jsx` | P1 | High (SEO) | Medium | Low | Pending | Routes in `sitemap.xml` & built `dist/` |
| `T8` | Conflicting positioning & `Scale Tier` in `llms.txt` | `public/llms.txt`, `src/seo.js`, `src/pages/Features.jsx` | P1 | High (GEO) | Low | Low | Pending | Consistent entity copy audit |
| `T9` | Global `FAQPage` duplication & missing `BreadcrumbList` | `index.html`, `src/pages/ComparisonPage.jsx`, `SEOHead.jsx` | P1 | Medium (AEO) | Low | Low | Pending | Schema validator 0 errors/dupes |
| `T10` | Unverified Trello CSV/JSON import claim | `src/pages/ComparisonPage.jsx:46` | P2 | Medium (Trust) | Low | Low | Pending | Feature parity check |
| `T11` | Zero educational/problem guides (`/guides`) | New `src/pages/Guides*.jsx` (proposed) | P2 | High (Growth) | High | Low | Pending | Drafts reviewed before publish |
| `T12` | Generic homepage `<h1>` + final Lighthouse & QA audit | `src/components/AetherFlowHero.jsx` | P1 | High (SEO/SXO) | Low | Low | Pending | Lighthouse + independent QA report |

---

## Dependencies & External Access Required
1. **Google Search Console (GSC):** Needed for real impressions, clicks, CTR, index coverage, and sitemap submission (currently `Unavailable`).
2. **GA4 & Microsoft Clarity Dashboards:** Needed to read live organic conversion & engagement baselines (currently `Unavailable` in repo).
3. **Human Approvals Needed Before Execution:**
   - Approval of currency strategy (`USD` primary vs selector on `paper5.co` — note Dec 28th pricing/Razorpay milestone).
   - Approval before modifying `vercel.json` rewrites/headers.
   - Approval of new homepage `<h1>` copy and `/guides` content before publishing.
