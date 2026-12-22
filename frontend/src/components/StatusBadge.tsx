const STYLES: Record<string, string> = {
  new: 'bg-slate-100 text-slate-600',
  analyzed: 'bg-llm/10 text-llm',
  draft: 'bg-assumption-bg text-assumption',
  sent: 'bg-eng-bg text-eng',
}

const LABELS: Record<string, string> = {
  new: 'New',
  analyzed: 'Analyzed',
  draft: 'Draft',
  sent: 'Sent',
}

export default function StatusBadge({ status }: { status: string }) {
  const cls = STYLES[status] ?? 'bg-slate-100 text-slate-600'
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${cls}`}>
      {LABELS[status] ?? status}
    </span>
  )
}
