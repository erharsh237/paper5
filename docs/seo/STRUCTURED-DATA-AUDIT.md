# Paper5 — Structured Data Audit

**Validation Method:** Automated build-time + post-build `dist/` JSON-LD parser (`verify_phase3_jsonld.mjs`) across 12 representative routes.

| Route | Emitted `@type` Entities | Syntax & Parity Status |
|---|---|---|
| `/` | `Organization`, `WebSite`, `SoftwareApplication`, `FAQPage` | `Verified` (0 errors, matches visible FAQs & `$0` launch) |
| `/pricing` | `Organization`, `WebSite`, `BreadcrumbList`, `SoftwareApplication`, `FAQPage` | `Verified` (0 errors, matches visible pricing & FAQs) |
| `/features` | `Organization`, `WebSite`, `BreadcrumbList` | `Verified` (0 errors) |
| `/product-integrations` | `Organization`, `WebSite`, `BreadcrumbList` | `Verified` (0 errors) |
| `/vs` | `Organization`, `WebSite`, `BreadcrumbList` | `Verified` (0 errors) |
| `/vs/jira`, `/vs/linear`, `/vs/trello`, `/vs/asana`, `/vs/clickup` | `Organization`, `WebSite`, `BreadcrumbList`, `FAQPage` | `Verified` (0 duplicate `FAQPage` blocks) |
| `/docs`, `/docs/api`, `/about`, `/security`, `/changelog`, `/contact` | `Organization`, `WebSite`, `BreadcrumbList` | `Verified` (0 errors) |

**No Invented Properties:** Zero `aggregateRating`, `review`, `award`, or unverified `Person` author claims emitted.
