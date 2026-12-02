# Paper5 — Phase 0 Keyword Opportunity Map

**Note:** Search volumes and keyword difficulty scores are `Unavailable` (no external keyword tool API connected in workspace). Keywords below are categorized by verified search intent (`Inferred` from product capabilities in `src/`).

---

## 1. Keyword Clusters & Intent Mapping

| Cluster / Category | Target Primary Keyword | Search Intent | Proposed / Existing URL | Current Coverage Status (`Verified`) |
|---|---|---|---|---|
| **A — Commercial** | sprint & client delivery workspace for dev agencies | Commercial | `/` | Partial (in `<title>` & subtext; **missing from H1**) |
| **A — Commercial** | team accountability & task tracking software | Commercial | `/features` | Partial (body copy; H1 says "High-Velocity Engineering Teams") |
| **A — Commercial** | flat pricing project management for startups / agencies | Commercial | `/pricing` | Weak (duplicates `/` HTML & H1) |
| **A — Commercial** | github pull request project management integration | Commercial | `/product-integrations` | Good |
| **B — Problem** | how to eliminate status meetings in dev agencies | Problem | `/guides/eliminate-status-meetings` (proposed) | **Missing** (0 educational/blog pages exist) |
| **B — Problem** | how to improve team accountability in small teams | Problem | `/guides/team-accountability-framework` (proposed) | **Missing** |
| **B — Problem** | how to prevent mid-sprint scope creep | Problem | `/guides/prevent-sprint-scope-creep` (proposed) | **Missing** |
| **C — Educational** | what is single-owner task accountability | Informational | `/guides/single-owner-accountability` (proposed) | **Missing** |
| **C — Educational** | scrum vs kanban for small dev teams | Informational | `/guides/scrum-vs-kanban-small-teams` (proposed) | **Missing** |
| **C — Educational** | friday shipped digest / client sprint reporting | Informational | `/guides/client-sprint-reporting` (proposed) | **Missing** |
| **D — Comparison** | paper5 vs linear | Comparison | `/vs/linear` (proposed) | **Missing** |
| **D — Comparison** | paper5 vs jira / trello / asana / clickup | Comparison | `/vs/jira`, `/vs/trello`, `/vs/asana`, `/vs/clickup` | Covered (`ComparisonPage.jsx`) |
| **D — Comparison** | best jira alternatives for dev agencies & startups | Comparison | `/vs` (hub) or `/guides/jira-alternatives-dev-agencies` | **Missing** (`/vs` currently 302/Navigate to `/vs/trello`) |

---

## 2. Cannibalization Risks (`Verified`)
- `/` and `/pricing` render the exact same `Landing.jsx` component and `AetherFlowHero` `<h1>`, competing for homepage/brand + pricing queries.
- `/docs` and `/docs/api` share the same `<h1>` (`Paper5 Developer Documentation` in `DocsPage.jsx`).
