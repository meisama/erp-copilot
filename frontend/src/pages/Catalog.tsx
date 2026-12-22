import { useEffect, useState } from 'react'
import { api } from '../api/client'
import type { PartCatalogItem } from '../types'
import PageHeader from '../components/PageHeader'
import { formatCurrency } from '../lib/format'

export default function Catalog() {
  const [parts, setParts] = useState<PartCatalogItem[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    api.listCatalog().then(setParts).catch((e) => setError(e.message))
  }, [])

  const grouped = parts
    ? parts.reduce<Record<string, PartCatalogItem[]>>((acc, p) => {
        ;(acc[p.category] ??= []).push(p)
        return acc
      }, {})
    : null

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <PageHeader title="Parts Catalog" subtitle="Reference catalog used by the AI copilot to build draft BOMs" />

      {error && <div className="text-sm text-bad mb-4">{error}</div>}

      {grouped &&
        Object.entries(grouped).map(([category, items]) => (
          <div key={category} className="bg-white border border-slate-200 rounded-lg overflow-hidden mb-5">
            <div className="px-5 py-3 border-b border-slate-200 bg-slate-50 font-medium text-sm text-slate-700">
              {category}
            </div>
            <table className="w-full text-sm">
              <thead className="text-slate-500 text-xs uppercase tracking-wide">
                <tr>
                  <th className="text-left font-medium px-5 py-2">Part No.</th>
                  <th className="text-left font-medium px-5 py-2">Name</th>
                  <th className="text-left font-medium px-5 py-2">Spec</th>
                  <th className="text-right font-medium px-5 py-2">Unit Cost</th>
                  <th className="text-right font-medium px-5 py-2">Lead Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((p) => (
                  <tr key={p.part_no} className="hover:bg-slate-50">
                    <td className="px-5 py-2.5 font-mono text-xs text-slate-500 whitespace-nowrap">{p.part_no}</td>
                    <td className="px-5 py-2.5 text-slate-700">{p.name}</td>
                    <td className="px-5 py-2.5 text-slate-500">{p.spec}</td>
                    <td className="px-5 py-2.5 text-right text-slate-700">{formatCurrency(p.unit_cost)}</td>
                    <td className="px-5 py-2.5 text-right text-slate-500">{p.lead_time_days}d</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
    </div>
  )
}
