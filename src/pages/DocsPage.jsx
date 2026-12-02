import React, { useState, useEffect } from 'react'
import { useLocation, Link } from 'react-router-dom'; import MarketingLayout from '../components/MarketingLayout'
import SEOHead, { makeBreadcrumbJsonLd } from '../components/SEOHead'
import { Search, Terminal, BookOpen, Key, Layers, GitPullRequest, FileText, Check, Copy, UserCheck, ShieldCheck, Lock } from 'lucide-react'
import './DocsPage.css'

export default function DocsPage() {
  const location = useLocation(); const isApiRoute = location.pathname === '/docs/api'; const [activeSection, setActiveSection] = useState(isApiRoute ? 'api-reference' : 'getting-started'); useEffect(() => { setActiveSection(isApiRoute ? 'api-reference' : 'getting-started') }, [isApiRoute])
  const [searchQuery, setSearchQuery] = useState('')
  const [copiedId, setCopiedId] = useState(null)

  const copyToClipboard = (code, id) => {
    navigator.clipboard.writeText(code)
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 2000)
  }

  const sections = [
    { id: 'getting-started', title: 'Getting Started', group: 'Overview' },
    { id: 'agile-workflows', title: 'Agile Workflow Engine', group: 'Overview' },
    { id: 'single-ownership', title: 'Single-Owner Accountability', group: 'Overview' },
    { id: 'integrations', title: 'Stack Webhooks & Integrations', group: 'Developer Guide' },
    { id: 'api-reference', title: 'REST API & Webhooks', group: 'Developer Guide' },
    { id: 'data-export', title: 'Data Export & Compliance', group: 'Enterprise & Security' },
    { id: 'security-compliance', title: 'Security, Subprocessors & Privacy', group: 'Enterprise & Security' }
  ]

  const filteredSections = sections.filter(s => 
    s.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.id.toLowerCase().includes(searchQuery.toLowerCase())
  )

  return (
    <MarketingLayout hideFooterCTA>
      <SEOHead 
        title={isApiRoute ? "API Reference & Webhooks | Paper5" : "Documentation | Paper5"}
        description={isApiRoute ? "Developer reference for Paper5 REST API endpoints and 1-click webhooks to automate task updates, sprint milestones, and CI verification events." : "Official Paper5 documentation covering workspace setup, Kanban and Scrum workflows, single-owner task tracking, integrations, and full data export."}
        canonicalUrl={isApiRoute ? "https://paper5.co/docs/api" : "https://paper5.co/docs"}
        jsonLd={makeBreadcrumbJsonLd(
          isApiRoute
            ? [
                { name: 'Home', url: 'https://paper5.co/' },
                { name: 'Documentation', url: 'https://paper5.co/docs' },
                { name: 'API Reference', url: 'https://paper5.co/docs/api' }
              ]
            : [
                { name: 'Home', url: 'https://paper5.co/' },
                { name: 'Documentation', url: 'https://paper5.co/docs' }
              ]
        )}
      />

      <div className="docs-page-wrap">
        {/* Header Hero */}
        <header className="docs-hero">
          <div className="docs-hero-inner">
            <h1 className="docs-title">
              {isApiRoute ? 'Paper5 API Reference & Webhooks' : 'Paper5 Developer Documentation'}
            </h1>
            <p className="docs-subtitle">
              Everything you need to set up Agile workflows, integrate developer tools, and connect with 1-Click REST API webhooks.
            </p>
            <div className="docs-search-bar">
              <Search size={18} color="var(--text-tertiary)" />
              <input 
                type="text" 
                placeholder="Search documentation, endpoints, parameters..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>
        </header>

        {/* Two-Column Documentation Portal Layout */}
        <div className="docs-layout-container">
          {/* Left Sidebar Navigation Tree */}
          <aside className="docs-sidebar">
            <div className="docs-sidebar-group">
              <span className="docs-sidebar-title">Overview</span>
              <ul className="docs-sidebar-links">
                {filteredSections.filter(s => s.group === 'Overview').map(s => (
                  <li key={s.id}>
                    <a href={`#${s.id}`}
                      className={`docs-sidebar-link ${activeSection === s.id ? 'active' : ''}`}
                      onClick={(e) => { e.preventDefault(); setActiveSection(s.id) }}
                    >
                      {s.title}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div className="docs-sidebar-group">
              <span className="docs-sidebar-title">Developer Guide</span>
              <ul className="docs-sidebar-links">
                {filteredSections.filter(s => s.group === 'Developer Guide').map(s => (
                  <li key={s.id}>
                    <a href={`#${s.id}`}
                      className={`docs-sidebar-link ${activeSection === s.id ? 'active' : ''}`}
                      onClick={(e) => { e.preventDefault(); setActiveSection(s.id) }}
                    >
                      {s.title}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div className="docs-sidebar-group">
              <span className="docs-sidebar-title">Enterprise & Security</span>
              <ul className="docs-sidebar-links">
                {filteredSections.filter(s => s.group === 'Enterprise & Security').map(s => (
                  <li key={s.id}>
                    <a href={`#${s.id}`}
                      className={`docs-sidebar-link ${activeSection === s.id ? 'active' : ''}`}
                      onClick={(e) => { e.preventDefault(); setActiveSection(s.id) }}
                    >
                      {s.title}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </aside>

          {/* Main Article Content */}
          <main className="docs-main-content">
            
            {/* Section 1: Getting Started */}
            {(activeSection === 'getting-started' || searchQuery) && (
              <article className="docs-article-section" id="getting-started">
                <h2 className="docs-article-title">
                  <BookOpen size={24} color="#10b981" /> Getting Started with Paper5
                </h2>
                <p className="docs-article-text">
                  Paper5 is a high-velocity project management and team accountability platform engineered to eliminate administrative friction. Sprints are focused iterations where tasks have clear single-owner accountability and proof of work.
                </p>

                <h3 style={{ fontSize: '18px', fontWeight: 700, margin: '24px 0 12px 0' }}>Quickstart Onboarding Flow</h3>
                <ol style={{ paddingLeft: '20px', color: 'var(--text-secondary)', lineHeight: 1.7, fontSize: '14px' }}>
                  <li><strong>Create a Workspace:</strong> Sign up or log into your account and provision your team workspace.</li>
                  <li><strong>Select Agile Methodology:</strong> Choose from 8 pre-configured workflows tailored to your team size (Ad-hoc to SAFe).</li>
                  <li><strong>Invite Team Members:</strong> Assign roles (`Owner`, `Admin`, `Member`) to manage permissions.</li>
                  <li><strong>Connect Developer Stack:</strong> Provision a 1-Click API secret key or connect GitHub and Discord webhooks.</li>
                </ol>
              </article>
            )}

            {/* Section 2: Agile Workflow Engine */}
            {(activeSection === 'agile-workflows' || searchQuery) && (
              <article className="docs-article-section" id="agile-workflows">
                <h2 className="docs-article-title">
                  <Layers size={24} color="#10b981" /> 8-Tier Agile Methodology Engine
                </h2>
                <p className="docs-article-text">
                  Paper5 dynamically configures board columns based on team size and methodology selection. Workflows adapt dynamically without losing task state.
                </p>

                <table className="docs-param-table">
                  <thead>
                    <tr>
                      <th>Workflow Name</th>
                      <th>Target Team Size</th>
                      <th>Aligned Board Columns</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td><strong>1. Ad-hoc Minimalist</strong></td>
                      <td>1 Solo Developer</td>
                      <td>To Do ➔ In Progress ➔ Done</td>
                    </tr>
                    <tr>
                      <td><strong>2. Kanban Continuous Flow</strong></td>
                      <td>2–5 Developers</td>
                      <td>Backlog ➔ In Progress ➔ Review ➔ Done</td>
                    </tr>
                    <tr>
                      <td><strong>3. Extreme Programming (XP)</strong></td>
                      <td>3–8 Developers</td>
                      <td>Planning ➔ Pair Coding ➔ CI Test ➔ Released</td>
                    </tr>
                    <tr>
                      <td><strong>4. Lean Software Engineering</strong></td>
                      <td>5–12 Developers</td>
                      <td>Identify Value ➔ Build ➔ Measure ➔ Learn ➔ Done</td>
                    </tr>
                    <tr>
                      <td><strong>5. Scrumban Hybrid</strong></td>
                      <td>8–15 Developers</td>
                      <td>Ready ➔ In Development ➔ Code Review ➔ Deployed</td>
                    </tr>
                    <tr>
                      <td><strong>6. Classic Scrum Iterative</strong></td>
                      <td>10–25 Developers</td>
                      <td>Sprint Backlog ➔ In Progress ➔ QA ➔ Completed</td>
                    </tr>
                    <tr>
                      <td><strong>7. Spotify Model Tribes</strong></td>
                      <td>25–100 Developers</td>
                      <td>Squad Backlog ➔ Chapter Review ➔ Tribe QA ➔ Shipped</td>
                    </tr>
                    <tr>
                      <td><strong>8. SAFe Scaled Enterprise</strong></td>
                      <td>50–500+ Enterprise</td>
                      <td>Portfolio Backlog ➔ PI Planning ➔ Execution ➔ Delivered</td>
                    </tr>
                  </tbody>
                </table>
              </article>
            )}

            {/* Section 2.5: Single-Owner Accountability */}
            {(activeSection === 'single-ownership' || searchQuery) && (
              <article className="docs-article-section" id="single-ownership">
                <h2 className="docs-article-title">
                  <UserCheck size={24} color="#10b981" /> Single-Owner Task Accountability
                </h2>
                <p className="docs-article-text">
                  In Paper5, every deliverable has exactly one accountable owner. By enforcing single ownership, teams eliminate vague "squad" assignments, prevent unassigned review bottlenecks, and ensure every milestone has an unambiguous champion.
                </p>

                <h3 style={{ fontSize: '16px', fontWeight: 700, margin: '20px 0 10px 0' }}>Core Operating Rules</h3>
                <ul style={{ paddingLeft: '20px', color: 'var(--text-secondary)', lineHeight: 1.7, fontSize: '14px' }}>
                  <li><strong>One Owner Principle:</strong> Only one team member can be assigned as the primary deliverable owner at any time. Ownership handoffs are logged in the audit trail.</li>
                  <li><strong>Proof of Verification:</strong> Before moving an item to Done, owners attach deliverables, commit links, staging URLs, or automated test checks.</li>
                  <li><strong>1-Click Blocker Radar:</strong> If an engineer is blocked, a 1-click blocker alert immediately notifies workspace collaborators and displays on the team risk dashboard.</li>
                </ul>
              </article>
            )}

            {/* Section 3: Integrations & Webhooks */}
            {(activeSection === 'integrations' || searchQuery) && (
              <article className="docs-article-section" id="integrations">
                <h2 className="docs-article-title">
                  <GitPullRequest size={24} color="#10b981" /> Stack Webhooks & Integrations
                </h2>
                <p className="docs-article-text">
                  Connect GitHub repositories, Vercel deployments, Discord alerts, and Slack standup broadcasts directly into your workspace.
                </p>

                <h3 style={{ fontSize: '16px', fontWeight: 700, margin: '20px 0 10px 0' }}>GitHub Auto-Closing Trigger</h3>
                <p className="docs-article-text">
                  When a pull request containing a task ID (e.g. `Fixes #104`) is merged into `main`, Paper5 automatically updates the task status to <strong>Done</strong>.
                </p>

                <div className="docs-code-block">
                  <div className="docs-code-header">
                    <span>GitHub Webhook Event Payload</span>
                    <button 
                      onClick={() => copyToClipboard(`{\n  "action": "closed",\n  "pull_request": {\n    "merged": true,\n    "title": "Fixes task #104: Optimize database queries"\n  }\n}`, 'gh-payload')}
                      style={{ background: 'transparent', border: 'none', color: '#8b949e', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}
                    >
                      {copiedId === 'gh-payload' ? <Check size={14} color="#10b981" /> : <Copy size={14} />}
                      {copiedId === 'gh-payload' ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                  <pre className="docs-code-content">
{`{
  "action": "closed",
  "pull_request": {
    "merged": true,
    "title": "Fixes task #104: Optimize database queries"
  }
}`}
                  </pre>
                </div>
              </article>
            )}

            {/* Section 4: 1-Click API Reference */}
            {(activeSection === 'api-reference' || searchQuery) && (
              <article className="docs-article-section" id="api-reference">
                <h2 className="docs-article-title">
                  <Terminal size={24} color="#10b981" /> 1-Click REST API Reference
                </h2>
                <p className="docs-article-text">
                  All API requests require a Bearer token in the `Authorization` header (`Authorization: Bearer sp_live_...`). Provision API keys from Settings ➔ Integrations.
                </p>

                {/* Endpoint 1: Sync Task */}
                <div style={{ marginTop: '24px', borderTop: '1px solid var(--border)', paddingTop: '20px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
                    <span className="method-badge method-post">POST</span>
                    <code style={{ fontSize: '15px', fontWeight: 700, fontFamily: 'var(--mono)' }}>https://app.paper5.co/api/v1/sync</code>
                  </div>
                  <p className="docs-article-text">
                    Triggers automated task state updates and syncs sprint column status.
                  </p>

                  <h4 style={{ fontSize: '13px', fontWeight: 700, margin: '12px 0 8px 0' }}>Request Body Parameters</h4>
                  <table className="docs-param-table">
                    <thead>
                      <tr>
                        <th>Field</th>
                        <th>Type</th>
                        <th>Required</th>
                        <th>Description</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td><code>agile_workflow</code></td>
                        <td>String</td>
                        <td>Yes</td>
                        <td>Agile methodology ID (e.g. <code>scrum</code>, <code>kanban</code>, <code>xp</code>)</td>
                      </tr>
                      <tr>
                        <td><code>workflow_column</code></td>
                        <td>String</td>
                        <td>Yes</td>
                        <td>Target column ID (e.g. <code>in_progress</code>, <code>done</code>)</td>
                      </tr>
                      <tr>
                        <td><code>task_id</code></td>
                        <td>String</td>
                        <td>Optional</td>
                        <td>Specific task identifier to transition</td>
                      </tr>
                    </tbody>
                  </table>

                  <div className="docs-code-block">
                    <div className="docs-code-header">
                      <span>cURL Example Request</span>
                      <button 
                        onClick={() => copyToClipboard(`curl -X POST https://app.paper5.co/api/v1/sync \\\n  -H "Authorization: Bearer YOUR_API_KEY" \\\n  -H "Content-Type: application/json" \\\n  -d '{"agile_workflow":"scrum","workflow_column":"done"}'`, 'curl-req')}
                        style={{ background: 'transparent', border: 'none', color: '#8b949e', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}
                      >
                        {copiedId === 'curl-req' ? <Check size={14} color="#10b981" /> : <Copy size={14} />}
                        {copiedId === 'curl-req' ? 'Copied' : 'Copy'}
                      </button>
                    </div>
                    <pre className="docs-code-content">
{`curl -X POST https://app.paper5.co/api/v1/sync \\
  -H "Authorization: Bearer YOUR_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"agile_workflow":"scrum","workflow_column":"done"}'`}
                    </pre>
                  </div>

                  <div className="docs-code-block">
                    <div className="docs-code-header">
                      <span>HTTP 200 OK Response</span>
                    </div>
                    <pre className="docs-code-content">
{`{
  "status": "success",
  "http_code": 200,
  "execution_time_ms": 38,
  "sync_event": {
    "agile_workflow": "scrum",
    "workflow_column": "done",
    "aligned_columns": ["Sprint Backlog", "In Progress", "QA", "Done"],
    "timestamp": "2026-08-09T15:02:00.000Z"
  }
}`}
                    </pre>
                  </div>
                </div>
              </article>
            )}

            {/* Section 5: Data Export & Compliance */}
            {(activeSection === 'data-export' || searchQuery) && (
              <article className="docs-article-section" id="data-export">
                <h2 className="docs-article-title">
                  <FileText size={24} color="#10b981" /> PDF Data Export & Compliance
                </h2>
                <p className="docs-article-text">
                  Paper5 guarantees complete data portability. Workspace admins can export printable vector PDF reports or CSV security audit trails at any time.
                </p>

                <h3 style={{ fontSize: '16px', fontWeight: 700, margin: '20px 0 10px 0' }}>Selective Export Sections</h3>
                <ul style={{ paddingLeft: '20px', color: 'var(--text-secondary)', lineHeight: 1.7, fontSize: '14px' }}>
                  <li><strong>Tasks & Deadlines:</strong> Comprehensive breakdown of completed and active sprint tasks.</li>
                  <li><strong>Sprint History & Velocity:</strong> Historical velocity trend logs and milestone completion rates.</li>
                  <li><strong>Meeting Notes & Agendas:</strong> Saved Google Calendar meeting notes and standup transcripts.</li>
                  <li><strong>Security Audit Trails:</strong> Tamper-proof log records containing actor IDs, modified resources, and timestamps.</li>
                </ul>
              </article>
            )}

            {/* Section 6: Security, Subprocessors & Privacy */}
            {(activeSection === 'security-compliance' || searchQuery) && (
              <article className="docs-article-section" id="security-compliance">
                <h2 className="docs-article-title">
                  <ShieldCheck size={24} color="#10b981" /> Security, Subprocessors & Privacy
                </h2>
                <p className="docs-article-text">
                  Paper5 enforces enterprise-grade security standards across multi-tenant database isolation, session authentication, and third-party data processing.
                </p>

                <h3 style={{ fontSize: '16px', fontWeight: 700, margin: '20px 0 10px 0' }}>Key Security Architectural Controls</h3>
                <ul style={{ paddingLeft: '20px', color: 'var(--text-secondary)', lineHeight: 1.7, fontSize: '14px' }}>
                  <li><strong>Row-Level Security (RLS):</strong> Every PostgreSQL query is cryptographically bound to workspace tenant boundaries. Members can never read or query records outside their authorized workspaces.</li>
                  <li><strong>Hardened Session Cookies:</strong> Authentication tokens are stored strictly in <code>HttpOnly</code>, <code>Secure</code>, <code>SameSite=Lax</code> cookies to prevent client-side script and XSS exfiltration.</li>
                  <li><strong>Zero-Data Retention Mode:</strong> Workspaces handling highly sensitive intellectual property can toggle zero-data persistence (`save_data: false`) to keep data volatile strictly in browser memory.</li>
                  <li><strong>Third-Party Vendor Diligence:</strong> All vendors processing customer data are vetted and bound by Data Processing Agreements (DPAs).</li>
                </ul>

                <h3 style={{ fontSize: '16px', fontWeight: 700, margin: '24px 0 10px 0' }}>Legal & Compliance Links</h3>
                <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginTop: '12px' }}>
                  <Link to="/privacy" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '8px 14px', borderRadius: '8px', border: '1px solid var(--border-hair)', background: 'var(--bg-inset)', fontSize: '13px', textDecoration: 'none', color: 'var(--text-primary)', fontWeight: 600 }}>
                    <Lock size={14} />
                    <span>Privacy Policy</span>
                  </Link>
                  <Link to="/legal/subprocessors" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '8px 14px', borderRadius: '8px', border: '1px solid var(--border-hair)', background: 'var(--bg-inset)', fontSize: '13px', textDecoration: 'none', color: 'var(--text-primary)', fontWeight: 600 }}>
                    <ShieldCheck size={14} />
                    <span>Subprocessors Directory</span>
                  </Link>
                  <Link to="/legal/dpa" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '8px 14px', borderRadius: '8px', border: '1px solid var(--border-hair)', background: 'var(--bg-inset)', fontSize: '13px', textDecoration: 'none', color: 'var(--text-primary)', fontWeight: 600 }}>
                    <FileText size={14} />
                    <span>Data Processing Agreement (DPA)</span>
                  </Link>
                </div>
              </article>
            )}

          </main>
        </div>
      </div>
    </MarketingLayout>
  )
}
