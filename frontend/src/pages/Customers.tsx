import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api/client'
import type { Customer } from '../types'
import PageHeader from '../components/PageHeader'

export default function Customers() {
  const [customers, setCustomers] = useState<Customer[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    api.listCustomers().then(setCustomers).catch((e) => setError(e.message))
  }, [])

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <PageHeader title="Customers" subtitle="Accounts with active or historical RFQs" />

      {error && <div className="text-sm text-bad mb-4">{error}</div>}

      {customers && (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wide">
              <tr>
                <th className="text-left font-medium px-5 py-2">Company</th>
                <th className="text-left font-medium px-5 py-2">Contact</th>
                <th className="text-left font-medium px-5 py-2">Location</th>
                <th className="text-left font-medium px-5 py-2">Industry</th>
                <th className="text-right font-medium px-5 py-2">RFQs</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {customers.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50">
                  <td className="px-5 py-3">
                    <Link to={`/customers/${c.id}`} className="text-accent-dark hover:underline font-medium">
                      {c.name}
                    </Link>
                  </td>
                  <td className="px-5 py-3 text-slate-600">
                    {c.contact_name}
                    <div className="text-xs text-slate-400">{c.email}</div>
                  </td>
                  <td className="px-5 py-3 text-slate-600">
                    {c.city}, {c.country}
                  </td>
                  <td className="px-5 py-3 text-slate-600">{c.industry}</td>
                  <td className="px-5 py-3 text-right text-slate-600">{c.rfq_count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
