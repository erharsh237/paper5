# Paper5 — Final SEO, GEO, AEO & SXO Roadmap & Release Plan

**Feature Branch:** `feat/seo-geo-aeo-sxo` (off baseline `6ee82e8`)

---

## 1. Completed Across Phases 0–6 (`Verified`)
- **Phase 0:** Full read-only discovery & 8 baseline/audit reports in `docs/seo/`.
- **Phase 1:** `/sprint-report` `noIndex` + `robots.txt` + `X-Robots-Tag`; internal `public/` artifact cleanup in `dist/`; `AetherFlowHero` immediate paint & `prefers-reduced-motion`; full semantic prerendering (`scripts/prerender-seo.mjs`) + `vercel.json` `cleanUrls: true`.
- **Phase 2:** Dedicated `/pricing` (`PricingPage.jsx`), presentation-only `USD`/`INR` selector (`marketingPricing.js`), `/vs` hub, `/vs/linear`, and unique `/docs/api` `<h1>`.
- **Phase 3:** Unified canonical entity & `Pro Tier` in `public/llms.txt` and `src/seo.js`; scoped `FAQPage`/`SoftwareApplication` schema; added `BreadcrumbList` across subpages; removed unverified Trello CSV/JSON import claim.
- **Phase 4:** Keyword research, 5-pillar content strategy, and 5 ready-to-review `/guides/*` briefs (not auto-published).
- **Phase 5 & 6:** Updated homepage `<h1>` to *"Zero-input sprint workspace. Built for dev agencies."*, documented `SXO-CRO-STRATEGY.md`, and passed full automated QA.

---

## 2. Post-Approval Release Checklist
1. Review `git diff main...feat/seo-geo-aeo-sxo` and approve merge to `main`.
2. Deploy to Vercel preview first and verify `/`, `/pricing`, `/vs`, `/vs/linear`, `/features`, and `/sprint-report` headers (`X-Robots-Tag: noindex, nofollow`).
3. After production release:
   - Submit `https://paper5.co/sitemap.xml` in Google Search Console.
   - Re-run PageSpeed Insights / Lighthouse mobile on `https://paper5.co/`.
   - Monitor GA4 (`pricing_view`, `pricing_plan_click`), Microsoft Clarity (`zmp3em8eiu`), and GSC impressions/CTR.
4. **Dec 28th Milestone:** Update `MARKETING_PLANS` in `src/lib/marketingPricing.js` with approved post-launch USD/INR pricing alongside Razorpay integration.
5. **Wave 1 Content:** Approve and publish `/guides/eliminate-status-meetings` and `/guides/single-owner-accountability` from `docs/seo/CONTENT-STRATEGY.md`.

---

## 3. Rollback Plan
- All changes are isolated on branch `feat/seo-geo-aeo-sxo` with zero database/SQL, auth, RLS, DNS, or billing modifications.
- **Instant Git Rollback:** `git revert <merge-commit>` on `main` (or Vercel instant rollback to previous deployment) restores prior production state immediately with zero data impact.
