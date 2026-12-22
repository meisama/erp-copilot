import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Paperclip } from 'lucide-react'
import { api } from '../api/client'
import type { Rfq } from '../types'
import PageHeader from '../components/PageHeader'
import StatusBadge from '../components/StatusBadge'
import { formatDateTime } from '../lib/format'

export default function RfqList() {
  const [rfqs, setRfqs] = useState<Rfq[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    api.listRfqs().then(setRfqs).catch((e) => setError(e.message))
  }, [])

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <PageHeader title="RFQ Inbox" subtitle="Incoming customer requests for quotation" />

      {error && <div className="text-sm text-bad mb-4">{error}</div>}

      {rfqs && (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wide">
              <tr>
                <th className="text-left font-medium px-5 py-2">Subject</th>
                <th className="text-left font-medium px-5 py-2">Customer</th>
                <th className="text-left font-medium px-5 py-2">Qty</th>
                <th className="text-left font-medium px-5 py-2">Received</th>
                <th className="text-left font-medium px-5 py-2">Due</th>
                <th className="text-left font-medium px-5 py-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rfqs.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50">
                  <td className="px-5 py-3">
                    <Link to={`/rfqs/${r.id}`} className="text-accent-dark hover:underline font-medium">
                      {r.subject}
                    </Link>
                    {r.attachment && (
                      <Paperclip className="inline w-3.5 h-3.5 ml-2 text-slate-400 align-text-top" />
                    )}
                  </td>
                  <td className="px-5 py-3 text-slate-600">{r.customer_name}</td>
                  <td className="px-5 py-3 text-slate-600">{r.quantity}</td>
                  <td className="px-5 py-3 text-slate-500">{formatDateTime(r.received_at)}</td>
                  <td className="px-5 py-3 text-slate-500">{r.due_by}</td>
                  <td className="px-5 py-3">
                    <StatusBadge status={r.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
