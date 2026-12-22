import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Inbox, Hourglass, FileCheck2, Timer } from 'lucide-react'
import { api } from '../api/client'
import type { DashboardStats } from '../types'
import PageHeader from '../components/PageHeader'
import StatCard from '../components/StatCard'
import StatusBadge from '../components/StatusBadge'
import { formatDateTime } from '../lib/format'

export default function Dashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    api.getDashboardStats().then(setStats).catch((e) => setError(e.message))
  }, [])

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <PageHeader
        title="Dashboard"
        subtitle="Overview of incoming RFQs and quoting activity"
      />

      {error && <div className="text-sm text-bad mb-4">{error}</div>}

      {stats && (
        <>
          <div className="grid grid-cols-4 gap-4 mb-8">
            <StatCard label="Open RFQs" value={stats.open_rfqs} icon={Inbox} accent="slate" />
            <StatCard
              label="Awaiting Engineer Review"
              value={stats.awaiting_review}
              icon={Hourglass}
              accent="amber"
            />
            <StatCard label="Quotes Sent" value={stats.quotes_sent} icon={FileCheck2} accent="emerald" />
            <StatCard
              label="Avg. Time to Quote"
              value={stats.avg_turnaround_days != null ? `${stats.avg_turnaround_days}d` : '–'}
              icon={Timer}
              accent="sky"
            />
          </div>

          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-5 py-3 border-b border-slate-200 font-medium text-sm text-slate-700">
              Recent RFQs
            </div>
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wide">
                <tr>
                  <th className="text-left font-medium px-5 py-2">Subject</th>
                  <th className="text-left font-medium px-5 py-2">Customer</th>
                  <th className="text-left font-medium px-5 py-2">Received</th>
                  <th className="text-left font-medium px-5 py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {stats.recent_rfqs.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50">
                    <td className="px-5 py-3">
                      <Link to={`/rfqs/${r.id}`} className="text-accent-dark hover:underline font-medium">
                        {r.subject}
                      </Link>
                    </td>
                    <td className="px-5 py-3 text-slate-600">{r.customer_name}</td>
                    <td className="px-5 py-3 text-slate-500">{formatDateTime(r.received_at)}</td>
                    <td className="px-5 py-3">
                      <StatusBadge status={r.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}
