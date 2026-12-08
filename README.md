# Paper5 — Client Sprint Workspace for Dev Agencies

**Paper5** ([https://paper5.co](https://paper5.co)) is a zero-input sprint and client delivery workspace built for software dev agencies, studios (5–30 people), and small engineering teams.

Instead of chasing developers to drag tickets across bloated boards, Paper5 connects pull requests, weekly sprints, and automated client reporting in one fast workspace.

- **Website:** [https://paper5.co](https://paper5.co)
- **Web App:** [https://app.paper5.co/signup](https://app.paper5.co/signup)
- **Documentation & API:** [https://paper5.co/docs](https://paper5.co/docs) · [API Reference](https://paper5.co/docs/api)
- **Comparisons:** [vs Linear](https://paper5.co/vs/linear) · [vs Jira](https://paper5.co/vs/jira) · [vs Trello](https://paper5.co/vs/trello) · [vs Asana](https://paper5.co/vs/asana) · [vs ClickUp](https://paper5.co/vs/clickup)

---

## Core Capabilities

- **GitHub PR Auto-Sync:** Connect repositories via webhooks so linked deliverables update automatically as pull requests open, enter review, and merge.
- **Single-Owner Deliverables:** Enforces one clear owner per deliverable so critical tasks never stall between multiple assignees.
- **Stalled-PR (>48h) Detection:** Flags pull requests and tasks sitting idle for over 48 hours so leads can unblock delivery before Friday.
- **Locked Sprint Scope:** Protects active sprint commitments from unapproved mid-sprint scope creep.
- **Automated Friday Shipped Digests & Client Reports:** Sends weekly shipped summaries and read-only tokenized client sprint reports without extra status calls.
- **8 Agile Workflows & Stack Integrations:** Supports Kanban, Scrum, XP, Lean, Scrumban, Agile Stage-Gate, Crystal, and FDD alongside GitHub, Slack, Discord, Vercel, Google Calendar (read-only), and REST API webhooks.

---

## Tech Stack

- **Frontend:** React 18, Vite, React Router, Recharts, Lucide Icons
- **Backend & Auth:** Vercel Serverless Functions (`/api/*`), Supabase (PostgreSQL with Row-Level Security, Auth, Realtime)
- **Email & Monitoring:** Resend, Sentry, Upstash Redis

---

## Local Development

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and configure your Supabase, Resend, and integration environment variables.
3. Start the main web app (port `3000`):
   ```bash
   npm run dev
   ```
4. Build for production (bundles client + prerenders SEO routes & `sitemap.xml`):
   ```bash
   npm run build
   ```

---

## Links

- **X (Twitter):** [@paper5hq](https://x.com/paper5hq)
- **Instagram:** [@paper5.co](https://www.instagram.com/paper5.co/)
- **Security:** [https://paper5.co/security](https://paper5.co/security)
- **Support:** `support@paper5.co`
