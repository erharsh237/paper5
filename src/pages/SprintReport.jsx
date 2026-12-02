import { useEffect, useState } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { CheckCircle2, Clock, AlertTriangle, GitPullRequest, ArrowRight } from 'lucide-react'
import SEOHead from '../components/SEOHead'

export default function SprintReport() {
  const [params] = useSearchParams()
  const workspaceId = params.get('workspaceId') || ''
  const token = params.get('token') || ''
  const [report, setReport] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    async function load() {
      if (!workspaceId || !token) {
        setError('Missing workspaceId or report token.')
        setLoading(false)
        return
      }
      try {
        const res = await fetch(`/api/sprint-report?workspaceId=${encodeURIComponent(workspaceId)}&token=${encodeURIComponent(token)}`)
        const data = await res.json().catch(() => ({}))
        if (!res.ok) throw new Error(data.error || 'Unable to load sprint report.')
        if (active) setReport(data)
      } catch (err) {
        if (active) setError(err?.message || 'Unable to load sprint report.')
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => { active = false }
  }, [workspaceId, token])

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f8fafc', fontFamily: 'Inter, system-ui, sans-serif', color: '#64748b', fontSize: '14px' }}>
        <SEOHead title="Sprint Report | Paper5" description="Shared client sprint report on Paper5." noIndex={true} />
        Loading live sprint report...
      </div>
    )
  }

  if (error || !report) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f8fafc', fontFamily: 'Inter, system-ui, sans-serif', padding: '24px' }}>
        <SEOHead title="Sprint Report | Paper5" description="Shared client sprint report on Paper5." noIndex={true} />
        <div style={{ maxWidth: '420px', background: '#fff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '28px', textAlign: 'center' }}>
          <h2 style={{ margin: '0 0 8px', fontSize: '18px', color: '#0f172a' }}>Report Unavailable</h2>
          <p style={{ margin: '0 0 18px', fontSize: '13.5px', color: '#64748b' }}>{error || 'Invalid report link.'}</p>
          <Link to="/" style={{ fontSize: '13px', fontWeight: 600, color: '#2563eb', textDecoration: 'none' }}>Go to Paper5 →</Link>
        </div>
      </div>
    )
  }

  const { workspaceName, sprint, summary, shipped = [], inReview = [], stalled = [], generatedAt } = report

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', fontFamily: 'Inter, system-ui, sans-serif', color: '#0f172a', padding: '32px 20px 60px' }}>
      <SEOHead title="Sprint Report | Paper5" description="Shared client sprint report on Paper5." noIndex={true} />
      <div style={{ maxWidth: '880px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '20px' }}>
        <div style={{ background: '#0d111a', color: '#fff', borderRadius: '20px', padding: '28px 32px', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '16px' }}>
          <div>
            <div style={{ fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.1em', color: '#34d399', fontWeight: 700, marginBottom: '6px' }}>
              Live Sprint Report · {workspaceName}
            </div>
            <h1 style={{ margin: 0, fontSize: '26px', fontWeight: 800, letterSpacing: '-0.02em' }}>
              {sprint?.name || 'Active Workspace Sprint'}
            </h1>
            {sprint?.goal && (
              <p style={{ margin: '6px 0 0', fontSize: '13.5px', color: '#94a3b8' }}>{sprint.goal}</p>
            )}
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '36px', fontWeight: 800, fontFamily: 'monospace', color: '#34d399' }}>
              {summary?.completionPct ?? 0}%
            </div>
            <div style={{ fontSize: '12px', color: '#94a3b8' }}>
              {summary?.shippedCount ?? 0} of {summary?.totalTasks ?? 0} tasks shipped
            </div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '14px' }}>
          <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '16px 18px' }}>
            <div style={{ fontSize: '12px', color: '#64748b' }}>Shipped</div>
            <div style={{ fontSize: '24px', fontWeight: 800, color: '#059669', marginTop: '4px' }}>{summary?.shippedCount ?? 0}</div>
          </div>
          <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '16px 18px' }}>
            <div style={{ fontSize: '12px', color: '#64748b' }}>In Review</div>
            <div style={{ fontSize: '24px', fontWeight: 800, color: '#2563eb', marginTop: '4px' }}>{summary?.inReviewCount ?? 0}</div>
          </div>
          <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '16px 18px' }}>
            <div style={{ fontSize: '12px', color: '#64748b' }}>In Progress</div>
            <div style={{ fontSize: '24px', fontWeight: 800, color: '#0f172a', marginTop: '4px' }}>{summary?.inProgressCount ?? 0}</div>
          </div>
          <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '16px 18px' }}>
            <div style={{ fontSize: '12px', color: '#64748b' }}>Stalled / At Risk</div>
            <div style={{ fontSize: '24px', fontWeight: 800, color: (summary?.stalledCount ?? 0) > 0 ? '#dc2626' : '#0f172a', marginTop: '4px' }}>{summary?.stalledCount ?? 0}</div>
          </div>
        </div>

        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '22px' }}>
          <h2 style={{ margin: '0 0 14px', fontSize: '15px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <CheckCircle2 size={17} color="#059669" /> Shipped Deliverables ({shipped.length})
          </h2>
          {shipped.length === 0 ? (
            <p style={{ margin: 0, fontSize: '13px', color: '#94a3b8' }}>No shipped deliverables recorded yet in this sprint.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {shipped.map((t) => (
                <div key={t.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', padding: '10px 12px', borderRadius: '10px', background: '#f8fafc', border: '1px solid #f1f5f9', fontSize: '13px' }}>
                  <div>
                    <div style={{ fontWeight: 600 }}>{t.title}</div>
                    <div style={{ fontSize: '11.5px', color: '#64748b', marginTop: '2px' }}>Owner: {t.assigneeName}</div>
                  </div>
                  {t.prUrl && (
                    <a href={t.prUrl} target="_blank" rel="noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '12px', fontWeight: 600, color: '#2563eb', textDecoration: 'none', whiteSpace: 'nowrap' }}>
                      <GitPullRequest size={13} /> View PR
                    </a>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {(inReview.length > 0 || stalled.length > 0) && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
            <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '20px' }}>
              <h3 style={{ margin: '0 0 12px', fontSize: '14px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Clock size={15} color="#2563eb" /> In Review ({inReview.length})
              </h3>
              {inReview.length === 0 ? (
                <p style={{ margin: 0, fontSize: '12.5px', color: '#94a3b8' }}>Nothing waiting in review.</p>
              ) : (
                <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '13px', color: '#334155', lineHeight: 1.7 }}>
                  {inReview.map((t) => <li key={t.id}>{t.title} ({t.assigneeName})</li>)}
                </ul>
              )}
            </div>

            <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '20px' }}>
              <h3 style={{ margin: '0 0 12px', fontSize: '14px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px', color: '#b91c1c' }}>
                <AlertTriangle size={15} color="#dc2626" /> Stalled / At Risk ({stalled.length})
              </h3>
              {stalled.length === 0 ? (
                <p style={{ margin: 0, fontSize: '12.5px', color: '#94a3b8' }}>No stalled items detected.</p>
              ) : (
                <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '13px', color: '#334155', lineHeight: 1.7 }}>
                  {stalled.map((t) => <li key={t.id}>{t.title} — {t.assigneeName}</li>)}
                </ul>
              )}
            </div>
          </div>
        )}

        <div style={{ background: '#0d111a', color: '#fff', borderRadius: '16px', padding: '20px 24px', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '16px', marginTop: '4px' }}>
          <div>
            <div style={{ fontSize: '14px', fontWeight: 700, color: '#fff' }}>
              Powered by Paper5
            </div>
            <div style={{ fontSize: '12.5px', color: '#94a3b8', marginTop: '3px' }}>
              Zero-input sprint tracking, GitHub PR auto-sync &amp; automated client reports for dev agencies.
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <a
              href="https://paper5.co?utm_source=sprint_report&utm_medium=powered_by&utm_campaign=viral_report"
              target="_blank"
              rel="noreferrer"
              style={{ fontSize: '12.5px', fontWeight: 600, color: '#cbd5e1', textDecoration: 'none' }}
            >
              paper5.co
            </a>
            <a
              href="https://app.paper5.co/signup?utm_source=sprint_report&utm_medium=powered_by&utm_campaign=viral_report"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: '#10b981', color: '#06281e', fontWeight: 700, fontSize: '13px', padding: '10px 16px', borderRadius: '10px', textDecoration: 'none', whiteSpace: 'nowrap' }}
            >
              Spin up your workspace in 1 click <ArrowRight size={14} />
            </a>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px', color: '#64748b' }}>
          <span>Updated {new Date(generatedAt).toLocaleString()}</span>
          <span>Read-only client report</span>
        </div>
      </div>
    </div>
  )
}
