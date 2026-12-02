# Paper5 — GEO (Generative Engine Optimization) Strategy

**Implemented in Phase 3 & Ongoing:**
1. **Canonical Entity Consistency:** `public/llms.txt`, `src/seo.js`, `index.html`, `Landing.jsx`, and `PricingPage.jsx` all define Paper5 consistently as the zero-input sprint and client delivery workspace for software dev agencies, studios (5–30 people), startups, and small engineering teams (`Starter`, `Team`, `Pro` tiers; `support@paper5.co` / `security@paper5.co`).
2. **AI-Readable Full HTML (`scripts/prerender-seo.mjs`):** All 20 public marketing routes render full semantic DOM inside `<div id="root">` at build time so `OAI-SearchBot`, `PerplexityBot`, `ClaudeBot`, and `GPTBot` extract real headings, comparison matrices, and FAQs without JS execution.
3. **Crawler Policy (`public/robots.txt`):** Permits AI search & citation bots on public marketing pages while blocking `/api/`, `/workspace/`, `/auth/`, `/login`, `/signup`, and `/sprint-report`.
4. **Credibility Guardrails:** Unverified claims (e.g., Trello CSV/JSON import) removed; zero fabricated citations, awards, customer logos, or rankings.
5. **Measurement:** Track identifiable AI referral traffic (`chat.openai.com`, `chatgpt.com`, `perplexity.ai`, `copilot.microsoft.com`, `gemini.google.com`) in GA4/Clarity alongside branded search growth, noting that not all AI citations pass referrer headers.
