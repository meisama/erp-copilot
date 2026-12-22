export interface PipelineStep {
  label: string
  tag: 'llm' | 'eng'
  state: 'done' | 'current' | 'pending'
}

const TAG_STYLE: Record<string, string> = {
  llm: 'bg-llm text-white',
  eng: 'bg-eng text-white',
}

const TAG_LABEL: Record<string, string> = {
  llm: 'AI',
  eng: 'ENGINEER',
}

export default function PipelineStepper({ steps }: { steps: PipelineStep[] }) {
  return (
    <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-lg px-4 py-2.5 overflow-x-auto no-print">
      {steps.map((step, i) => (
        <div key={i} className="flex items-center gap-1.5">
          <div
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md border whitespace-nowrap text-xs font-semibold transition-colors ${
              step.state === 'pending'
                ? 'border-slate-200 text-slate-400'
                : 'border-slate-300 bg-slate-50 text-navy'
            }`}
          >
            <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${TAG_STYLE[step.tag]}`}>
              {TAG_LABEL[step.tag]}
            </span>
            {i + 1} &middot; {step.label}
          </div>
          {i < steps.length - 1 && <span className="text-slate-300 px-0.5">&rarr;</span>}
        </div>
      ))}
    </div>
  )
}
