# Paper5 — Keyword Research & Intent Architecture

**Status:** Phase 4 Deliverable (`Inferred` intent & positioning; search volumes & KD marked `Unavailable` per evidence policy — never fabricated).

---

## 1. Four-Category Keyword Architecture

### Category A — Commercial Intent (Product & Pricing Pages)
| Primary Keyword | Secondary Keywords | Assigned URL | Status |
|---|---|---|---|
| sprint & client delivery workspace for dev agencies | dev agency project management, client sprint workspace | `/` | Assigned (H1 update in Phase 5) |
| flat pricing project management for startups | team project management pricing, non per-seat sprint tool | `/pricing` | Assigned (`PricingPage.jsx`) |
| github pull request auto sync project management | github pr sprint tracking, stalled pr alerts | `/features`, `/product-integrations` | Assigned |
| team accountability software for small teams | single owner task tracking, startup execution software | `/features` | Assigned |

### Category B — Problem-Oriented Searches (Proposed `/guides/*`)
| Primary Keyword | Secondary Keywords | Proposed URL |
|---|---|---|
| how to eliminate status meetings in dev agencies | async sprint updates, replace daily standups github | `/guides/eliminate-status-meetings` |
| how to improve team accountability in small teams | single owner tasks, prevent bystander effect in engineering | `/guides/team-accountability-framework` |
| how to prevent mid-sprint scope creep | locked sprint scope, protect engineering sprints | `/guides/prevent-sprint-scope-creep` |
| how to send weekly client sprint reports | friday shipped digest, client delivery updates | `/guides/client-sprint-reporting` |

### Category C — Educational Searches (Proposed `/guides/*`)
| Primary Keyword | Secondary Keywords | Proposed URL |
|---|---|---|
| what is single-owner task accountability | single owner vs multiple assignees, engineering ownership | `/guides/single-owner-accountability` |
| scrum vs kanban for small dev teams | agile workflow for 5-30 person studio, scrumban guide | `/guides/scrum-vs-kanban-small-teams` |
| how to track stalled pull requests | pr cycle time, 48 hour pr blocker detection | `/guides/stalled-pr-detection` |

### Category D — Comparison Searches (`/vs/*`)
| Primary Keyword | Assigned URL | Status |
|---|---|---|
| paper5 vs linear | `/vs/linear` | Live in Phase 2 |
| paper5 vs jira | `/vs/jira` | Live |
| paper5 vs trello | `/vs/trello` | Live |
| paper5 vs asana | `/vs/asana` | Live |
| paper5 vs clickup | `/vs/clickup` | Live |
| project management software comparison for dev agencies | `/vs` | Live in Phase 2 |

---

## 2. Cannibalization Guardrails
- `/` owns brand + core category (*sprint & client delivery workspace for dev agencies*).
- `/pricing` owns commercial pricing queries (separated from `Landing.jsx` in Phase 2).
- `/vs` owns broad comparison hub queries; `/vs/:tool` owns specific `[competitor] alternative` queries.
- Future `/guides/*` pages own informational & problem queries and link upward to `/features`, `/pricing`, and `/vs/*` without competing for commercial head terms.
