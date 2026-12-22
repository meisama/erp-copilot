import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api/client'
import type { Quote } from '../types'
import PageHeader from '../components/PageHeader'
import StatusBadge from '../components/StatusBadge'
import { formatCurrency, formatDateTime } from '../lib/format'

export default function QuotesList() {
  const [quotes, setQuotes] = useState<Quote[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    api.listQuotes().then(setQuotes).catch((e) => setError(e.message))
  }, [])

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <PageHeader title="Quotes" subtitle="Draft and sent customer quotations" />

      {error && <div className="text-sm text-bad mb-4">{error}</div>}

      {quotes && (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wide">
              <tr>
                <th className="text-left font-medium px-5 py-2">Quote</th>
                <th className="text-left font-medium px-5 py-2">Customer</th>
                <th className="text-left font-medium px-5 py-2">RFQ</th>
                <th className="text-left font-medium px-5 py-2">Created</th>
                <th className="text-right font-medium px-5 py-2">Total</th>
                <th className="text-left font-medium px-5 py-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {quotes.map((q) => (
                <tr key={q.id} className="hover:bg-slate-50">
                  <td className="px-5 py-3">
                    <Link to={`/quotes/${q.id}`} className="text-accent-dark hover:underline font-medium font-mono text-xs">
                      {q.id.toUpperCase()}
                    </Link>
                  </td>
                  <td className="px-5 py-3 text-slate-600">{q.customer_name}</td>
                  <td className="px-5 py-3 text-slate-600">{q.rfq_subject}</td>
                  <td className="px-5 py-3 text-slate-500">{formatDateTime(q.created_at)}</td>
                  <td className="px-5 py-3 text-right font-medium text-slate-700">{formatCurrency(q.total)}</td>
                  <td className="px-5 py-3">
                    <StatusBadge status={q.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {quotes.length === 0 && (
            <div className="px-5 py-10 text-center text-sm text-slate-400">
              No quotes yet. Analyze an RFQ and generate a draft quote to see it here.
            </div>
          )}
        </div>
      )}
    </div>
  )
}
