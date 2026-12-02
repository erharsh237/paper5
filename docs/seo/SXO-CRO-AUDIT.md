# Paper5 — Phase 0 SXO & CRO Audit

**Date:** 2026-12-02  
**Journey Audited:** Search Result -> Landing Page (`paper5.co`) -> Understanding -> Trust -> Signup (`app.paper5.co/signup`) -> Activation.

---

## Biggest SXO & Conversion Problems (`Verified` / `Measured`)

### SXO-01: Hardcoded `₹` Currency on Global English Homepage vs `USD` in Schema
- **Affected File:** `src/pages/Landing.jsx:1178-1246`, `index.html:137-138`
- **Actual Evidence:** `Landing.jsx` hardcodes `₹0`, `₹160`, and `₹400` (`<span className="currency">₹</span>`) on `paper5.co`, while `index.html` `SoftwareApplication.offers` declares `priceCurrency: "USD"`.
- **Severity:** Critical (International SXO & CRO)
- **Expected Impact:** Non-Indian global visitors (US/EU/UK dev agencies) see `₹` pricing and cannot immediately understand global SaaS pricing in USD.
- **Recommended Fix:** Present consistent primary USD pricing (or clean client-side currency selector without IP-based cloaking) aligned with `SoftwareApplication` schema, once pricing copy is approved.
- **Implementation Risk:** Low (presentation only; do not touch payment/entitlement logic).
- **Verification Method:** Inspect `/pricing` and `/#pricing` rendering + JSON-LD match.

### SXO-02: Generic Homepage `<h1>` & Delayed Hero Above-the-Fold Reveal
- **Affected File:** `src/components/AetherFlowHero.jsx:229-292`, `.lighthouse/optimized-perf.json`
- **Actual Evidence:**
  - `<h1>` reads *"Your team. Your work. One place to make it happen."* — visitors arriving from search do not immediately see *what* Paper5 is in the `<h1>` (must read smaller subtext).
  - Hero `<h1>` words animate from `opacity: 0; filter: blur(6px)` up to `1.73 s`, and CTA buttons fade in up to `1.59 s`. Measured mobile LCP is `6.0 s`.
- **Severity:** Critical
- **Expected Impact:** Weakens message match from search results and delays primary CTA visibility on mobile.
- **Recommended Fix:** Make `<h1>` outcome-specific (e.g., *"The Zero-Input Sprint Workspace for Dev Agencies & Studios"* or aligned value prop) and render hero `<h1>`, subtext, and primary CTA immediately visible (`opacity: 1`) on first paint.
- **Implementation Risk:** Low.
- **Verification Method:** Mobile Lighthouse LCP check + visual inspection.

### SXO-03: `/pricing` Route Loads Full Homepage & Scrolls via JS
- **Affected File:** `src/App.jsx:366`, `src/pages/Landing.jsx:177-185`
- **Actual Evidence:** Clicking or landing on `/pricing` renders the entire 1,440-line homepage and relies on `useEffect` scroll to `#pricing`.
- **Severity:** High
- **Expected Impact:** High-intent pricing visitors see the generic hero first, wait for JS scroll, and lack a focused pricing comparison matrix + pricing FAQ at the top of the viewport.
- **Recommended Fix:** Build a dedicated `/pricing` view with immediate plan cards, feature comparison matrix, and billing FAQ.
- **Implementation Risk:** Low.
- **Verification Method:** Direct navigation to `/pricing` shows pricing cards above the fold.

### SXO-04: Stale `Scale Tier` Reference in `Landing.jsx`
- **Affected File:** `src/pages/Landing.jsx:1231-1255`
- **Actual Evidence:** `Landing.jsx` still references `PLANS.scale` (`{/* Scale Tier */}`) while `Integrations.jsx` and `plans.js` use **Pro Tier**.
- **Severity:** Medium
- **Expected Impact:** Tier-name mismatch between marketing pricing and in-app upgrade prompts.
- **Recommended Fix:** Align `Landing.jsx` tier label with **Pro Tier**.
- **Implementation Risk:** Low.
- **Verification Method:** Inspect `/#pricing` and in-app `Integrations.jsx`.

### SXO-05: Missing `/vs/linear` & High-Intent Comparison Hub
- **Affected File:** `src/App.jsx:369`, `src/pages/ComparisonPage.jsx`
- **Actual Evidence:** `/vs` redirects to `/vs/trello`, and `/vs/linear` does not exist despite Linear being a primary alternative for 5–30 person dev teams.
- **Severity:** Medium
- **Expected Impact:** Misses bottom-of-funnel comparison searchers.
- **Recommended Fix:** Add `/vs/linear` and a clean `/vs` comparison hub page.
- **Implementation Risk:** Low.
- **Verification Method:** Verify `/vs` and `/vs/linear` render and appear in `sitemap.xml` & `prerender-seo.mjs`.
