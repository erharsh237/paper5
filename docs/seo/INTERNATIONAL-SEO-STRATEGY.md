# Paper5 — International SEO Strategy

1. **Global English Default (`en-US` / `paper5.co`):** `paper5.co` targets global English-speaking dev agencies, studios, and startups without premature country-subfolder duplication.
2. **Currency Separation Without Cloaking (`Verified` in Phase 2):**
   - `src/lib/marketingPricing.js` defaults to `USD ($)` internationally and `INR (₹)` when the user's browser timezone/locale indicates India, with a manual `USD ($)` / `INR (₹)` toggle.
   - Crawlers and prerendered HTML consistently receive `USD` (`price: "0"`, `priceCurrency: "USD"`), avoiding IP-based cloaking or divergent search content.
   - **Pending Decision:** Post-launch international USD tier pricing remains marked as launch-free (`$0`) until finalized alongside the December 28th billing/Razorpay milestone.
3. **Future `hreflang` Policy:** Only introduce `hreflang` and regional URLs if Paper5 translates pages into non-English languages or launches genuinely localized regional offerings—never merely to swap currency symbols.
