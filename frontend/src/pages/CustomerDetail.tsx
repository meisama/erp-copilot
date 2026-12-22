import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Mail, Phone, MapPin, Building2 } from 'lucide-react'
import { api } from '../api/client'
import type { Customer } from '../types'
import StatusBadge from '../components/StatusBadge'
import { formatDateTime } from '../lib/format'

export default function CustomerDetail() {
  const { id } = useParams<{ id: string }>()
  const [customer, setCustomer] = useState<Customer | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!id) return
    api.getCustomer(id).then(setCustomer).catch((e) => setError(e.message))
  }, [id])

  if (!customer) {
    return (
      <div className="p-6 max-w-5xl mx-auto">
        {error ? <div className="text-sm text-bad">{error}</div> : <div className="text-sm text-slate-400">Loading...</div>}
      </div>
    )
  }

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <Link to="/customers" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700 mb-4">
        <ArrowLeft className="w-3.5 h-3.5" /> Back to Customers
      </Link>

      <h1 className="text-xl font-semibold text-slate-800 mb-1">{customer.name}</h1>
      <div className="text-sm text-slate-500 mb-6">{customer.industry}</div>

      <div className="grid grid-cols-[280px_1fr] gap-6 items-start">
        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-3 text-sm">
          <div className="flex items-center gap-2 text-slate-600">
            <Building2 className="w-4 h-4 text-slate-400" /> {customer.contact_name}
          </div>
          <div className="flex items-center gap-2 text-slate-600">
            <Mail className="w-4 h-4 text-slate-400" /> {customer.email}
          </div>
          <div className="flex items-center gap-2 text-slate-600">
            <Phone className="w-4 h-4 text-slate-400" /> {customer.phone}
          </div>
          <div className="flex items-center gap-2 text-slate-600">
            <MapPin className="w-4 h-4 text-slate-400" /> {customer.city}, {customer.country}
          </div>
          {customer.notes && (
            <div className="pt-2 border-t border-slate-100 text-xs text-slate-500">{customer.notes}</div>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-3 border-b border-slate-200 bg-slate-50 font-medium text-sm text-slate-700">
            RFQ History
          </div>
          <table className="w-full text-sm">
            <thead className="text-slate-500 text-xs uppercase tracking-wide">
              <tr>
                <th className="text-left font-medium px-5 py-2">Subject</th>
                <th className="text-left font-medium px-5 py-2">Received</th>
                <th className="text-left font-medium px-5 py-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(customer.rfqs ?? []).map((r) => (
                <tr key={r.id} className="hover:bg-slate-50">
                  <td className="px-5 py-3">
                    <Link to={`/rfqs/${r.id}`} className="text-accent-dark hover:underline font-medium">
                      {r.subject}
                    </Link>
                  </td>
                  <td className="px-5 py-3 text-slate-500">{formatDateTime(r.received_at)}</td>
                  <td className="px-5 py-3">
                    <StatusBadge status={r.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
