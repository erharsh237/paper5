import React, { useState, useEffect } from 'react'
import { TrendingUp, RefreshCw } from 'lucide-react'
import { ownerApi } from '../lib/api'

export function GrowthAttribution() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  async function loadGrowth() {
    setLoading(true)
    try {
      const res = await ownerApi('overview')
      setData(res)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadGrowth()
  }, [])

  const kpis = data?.kpis || {}

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-emerald-600" />
            <span>Growth &amp; Conversion</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Plan conversion, paying/overridden seats, and estimated ARPU across active accounts.
          </p>
        </div>

        <button
          type="button"
          onClick={loadGrowth}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl bg-white border border-black/[0.06] shadow-xs">
          <div className="text-xs text-slate-500 font-medium">Conversion</div>
          <div className="text-2xl font-bold text-emerald-600 font-mono mt-1">
            {kpis.conversionRate || '0.0'}%
          </div>
          <div className="text-[11px] text-slate-400 mt-1">Paid &amp; upgraded plan ratio</div>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-black/[0.06] shadow-xs">
          <div className="text-xs text-slate-500 font-medium">Team / Pro Accounts</div>
          <div className="text-2xl font-bold text-slate-900 font-mono mt-1">
            {kpis.payingUsers || 0}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">Includes active plan overrides</div>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-black/[0.06] shadow-xs">
          <div className="text-xs text-slate-500 font-medium">Avg Revenue Per Account</div>
          <div className="text-2xl font-bold text-slate-900 font-mono mt-1">
            ${kpis.payingUsers ? Math.round((kpis.mrrEstimate || 0) / kpis.payingUsers) : 0}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">Estimated ARPU / month</div>
        </div>
      </div>
    </div>
  )
}
