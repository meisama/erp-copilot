import type { LucideIcon } from 'lucide-react'

interface Props {
  label: string
  value: string | number
  icon: LucideIcon
  accent?: 'slate' | 'amber' | 'emerald' | 'sky'
}

const ACCENTS: Record<string, string> = {
  slate: 'bg-slate-100 text-slate-600',
  amber: 'bg-assumption-bg text-assumption',
  emerald: 'bg-eng-bg text-eng',
  sky: 'bg-accent/10 text-accent-dark',
}

export default function StatCard({ label, value, icon: Icon, accent = 'slate' }: Props) {
  return (
    <div className="bg-white border border-slate-200 rounded-lg p-4 flex items-center gap-4">
      <div className={`w-10 h-10 rounded-md flex items-center justify-center ${ACCENTS[accent]}`}>
        <Icon className="w-5 h-5" strokeWidth={2} />
      </div>
      <div>
        <div className="text-2xl font-semibold text-navy leading-none">{value}</div>
        <div className="text-xs text-slate-500 mt-1">{label}</div>
      </div>
    </div>
  )
}
