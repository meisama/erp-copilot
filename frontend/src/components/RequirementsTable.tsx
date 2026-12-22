import type { Requirement } from '../types'

const SOURCE_STYLE: Record<string, string> = {
  email: 'bg-rules text-white',
  drawing: 'bg-llm text-white',
}

function confidenceColor(confidence: number): string {
  if (confidence >= 0.8) return 'bg-eng'
  if (confidence >= 0.5) return 'bg-assumption'
  return 'bg-bad'
}

export default function RequirementsTable({ items }: { items: Requirement[] }) {
  return (
    <table className="w-full text-sm">
      <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wide">
        <tr>
          <th className="text-left font-medium px-4 py-2">Parameter</th>
          <th className="text-left font-medium px-4 py-2">Value</th>
          <th className="text-left font-medium px-4 py-2">Evidence</th>
          <th className="text-left font-medium px-4 py-2">Source</th>
          <th className="text-left font-medium px-4 py-2 w-24">Confidence</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-slate-100">
        {items.map((item, i) => (
          <tr key={i} className={`align-top ${item.note ? 'bg-bad-bg/40' : ''}`}>
            <td className="px-4 py-2.5 font-medium text-navy max-w-[150px]">{item.parameter}</td>
            <td className="px-4 py-2.5 text-slate-700">
              {item.value}
              {item.unit ? ` ${item.unit}` : ''}
              {item.note && <div className="text-xs text-bad mt-1 max-w-xs font-medium">⚠ {item.note}</div>}
            </td>
            <td className="px-4 py-2.5 text-xs text-slate-500 italic max-w-[160px] truncate" title={item.evidence}>
              {item.evidence ? `"${item.evidence}"` : '—'}
            </td>
            <td className="px-4 py-2.5">
              <span
                className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10.5px] font-bold uppercase tracking-wide ${SOURCE_STYLE[item.source]}`}
              >
                {item.source}
              </span>
            </td>
            <td className="px-4 py-2.5">
              <div className="flex items-center gap-2">
                <div className="w-11 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${confidenceColor(item.confidence)}`}
                    style={{ width: `${Math.round(item.confidence * 100)}%` }}
                  />
                </div>
                <span className="text-xs text-slate-500 tabular-nums">{Math.round(item.confidence * 100)}%</span>
              </div>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
