# Paper5 — SXO & CRO Strategy

## 1. Search-to-Signup Funnel Optimization
1. **Above-the-Fold Clarity (`AetherFlowHero.jsx`):**
   - Updated homepage `<h1>` to *"Zero-input sprint workspace. Built for dev agencies."* so organic visitors immediately confirm product category and fit.
   - Removed `opacity: 0; filter: blur(6px)` and staggered motion delays so `<h1>`, subtext, primary CTA (`Get Started` → `app.paper5.co/signup`), and launch trust badges (`Free during launch • No credit card required`) paint immediately.
2. **Dedicated High-Intent `/pricing` (`PricingPage.jsx`):**
   - Visitors searching for pricing land directly on plan cards above the fold (`Starter`, `Team`, `Pro`), capability matrix, and pricing FAQs—rather than scrolling past the full homepage.
3. **International Currency Clarity (`marketingPricing.js`):**
   - Defaults to `USD ($)` internationally and `INR (₹)` for India, with a manual `USD ($)` / `INR (₹)` toggle (`p5_display_currency`) and zero unapproved/invented post-launch USD numbers.
4. **Comparison Intent Alignment (`ComparisonPage.jsx`):**
   - `/vs` hub and `/vs/linear`, `/vs/jira`, `/vs/trello`, `/vs/asana`, `/vs/clickup` satisfy bottom-of-funnel comparison searches with answer-first summaries, feature matrices, and honest claims.
5. **Measurement:** Track `pricing_view`, `pricing_plan_click` (with `plan`, `cycle`, `currency`), and `signup` conversions via GA4 (`src/lib/metrics.js`) and Microsoft Clarity (`zmp3em8eiu`).
