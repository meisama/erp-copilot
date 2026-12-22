import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Sparkles, FileText, Building2, Mail, Paperclip, ChevronRight } from 'lucide-react'
import { api } from '../api/client'
import type { Rfq } from '../types'
import StatusBadge from '../components/StatusBadge'
import RequirementsTable from '../components/RequirementsTable'
import Spinner from '../components/Spinner'
import PipelineStepper, { type PipelineStep } from '../components/PipelineStepper'
import { formatDateTime } from '../lib/format'

export default function RfqDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [rfq, setRfq] = useState<Rfq | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [analyzing, setAnalyzing] = useState(false)
  const [drafting, setDrafting] = useState(false)
  const [lightbox, setLightbox] = useState(false)

  function load() {
    if (!id) return
    api.getRfq(id).then(setRfq).catch((e) => setError(e.message))
  }

  useEffect(load, [id])

  async function handleAnalyze() {
    if (!id) return
    setAnalyzing(true)
    setError(null)
    try {
      const updated = await api.analyzeRfq(id)
      setRfq(updated)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setAnalyzing(false)
    }
  }

  async function handleDraftQuote() {
    if (!id) return
    setDrafting(true)
    setError(null)
    try {
      const quote = await api.draftQuote(id)
      navigate(`/quotes/${quote.id}`)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
      setDrafting(false)
    }
  }

  if (!rfq) {
    return (
      <div className="p-6 max-w-6xl mx-auto">
        {error ? <div className="text-sm text-bad">{error}</div> : <div className="text-sm text-slate-400">Loading...</div>}
      </div>
    )
  }

  const steps: PipelineStep[] = [
    { label: 'Read email + drawing', tag: 'llm', state: rfq.analysis ? 'done' : 'current' },
    { label: 'Draft BOM & quote', tag: 'llm', state: rfq.quote_id ? 'done' : rfq.analysis ? 'current' : 'pending' },
    {
      label: 'Review & edit',
      tag: 'eng',
      state: rfq.quote_id ? (rfq.status === 'sent' ? 'done' : 'current') : 'pending',
    },
    { label: 'Send to customer', tag: 'eng', state: rfq.status === 'sent' ? 'done' : 'pending' },
  ]

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <Link to="/rfqs" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700 mb-4">
        <ArrowLeft className="w-3.5 h-3.5" /> Back to RFQ Inbox
      </Link>

      <div className="flex items-start justify-between mb-4">
        <div>
          <h1 className="text-xl font-semibold text-navy">{rfq.subject}</h1>
          <div className="flex items-center gap-3 text-sm text-slate-500 mt-1">
            <span className="inline-flex items-center gap-1">
              <Building2 className="w-3.5 h-3.5" /> {rfq.customer_name}
            </span>
            <span>&middot;</span>
            <span>Qty {rfq.quantity}</span>
            <span>&middot;</span>
            <span>Due {rfq.due_by}</span>
          </div>
        </div>
        <StatusBadge status={rfq.status} />
      </div>

      <div className="mb-6">
        <PipelineStepper steps={steps} />
      </div>

      {error && <div className="text-sm text-bad mb-4 bg-bad-bg border border-bad/30 rounded-md px-3 py-2">{error}</div>}

      <div className="grid grid-cols-[380px_1fr] gap-6 items-start">
        {/* Left: email + attachment */}
        <div className="space-y-4 sticky top-6">
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-4 py-2.5 border-b border-slate-200 bg-slate-50 flex items-center gap-2 text-sm text-slate-600">
              <Mail className="w-4 h-4 text-slate-400 shrink-0" />
              <span className="font-medium text-slate-700 truncate">{rfq.email_from}</span>
            </div>
            <div className="text-xs text-slate-400 px-4 pt-2">{formatDateTime(rfq.received_at)}</div>
            <div className="px-4 py-3 text-sm text-slate-700 whitespace-pre-wrap leading-relaxed max-h-[420px] overflow-y-auto">
              {rfq.email_body}
            </div>
          </div>

          {rfq.attachment && (
            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-4 py-2.5 border-b border-slate-200 bg-slate-50 flex items-center gap-2 text-sm text-slate-600">
                <Paperclip className="w-4 h-4 text-slate-400 shrink-0" />
                <span className="font-medium text-slate-700 truncate">{rfq.attachment_label}</span>
              </div>
              <button
                className="block w-full cursor-zoom-in"
                onClick={() => setLightbox(true)}
                title="Click to enlarge"
              >
                <img
                  src={`/static/attachments/${rfq.attachment}`}
                  alt={rfq.attachment_label ?? 'Attached drawing'}
                  className="w-full border-t border-slate-100"
                />
              </button>
            </div>
          )}
        </div>

        {/* Right: AI Copilot panel */}
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-3 border-b border-slate-200 bg-llm/5 flex items-center gap-2">
            <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-llm text-white">AI</span>
            <span className="font-medium text-sm text-navy">AI Copilot</span>
          </div>

          <div className="p-5 space-y-4">
            {!rfq.analysis && (
              <>
                <p className="text-sm text-slate-500">
                  Extract structured technical requirements from the email text
                  {rfq.attachment ? ' and the attached drawing' : ''}.
                </p>
                <button
                  onClick={handleAnalyze}
                  disabled={analyzing}
                  className="inline-flex items-center justify-center gap-2 bg-accent hover:bg-accent-dark disabled:opacity-60 text-white text-sm font-medium rounded-md px-4 py-2.5"
                >
                  {analyzing ? <Spinner className="w-4 h-4" /> : <Sparkles className="w-4 h-4" />}
                  {analyzing ? 'Analyzing RFQ...' : 'Analyze RFQ'}
                </button>
              </>
            )}

            {rfq.analysis && (
              <>
                <div>
                  <div className="text-xs font-medium text-slate-400 uppercase tracking-wide mb-1">Summary</div>
                  <p className="text-sm text-slate-700">{rfq.analysis.summary}</p>
                </div>

                <div className="border border-slate-200 rounded-md overflow-x-auto">
                  <RequirementsTable items={rfq.analysis.items} />
                </div>

                {rfq.quote_id ? (
                  <Link
                    to={`/quotes/${rfq.quote_id}`}
                    className="inline-flex items-center justify-center gap-2 bg-eng hover:bg-eng/90 text-white text-sm font-medium rounded-md px-4 py-2.5"
                  >
                    <FileText className="w-4 h-4" /> View Draft Quote <ChevronRight className="w-4 h-4" />
                  </Link>
                ) : (
                  <button
                    onClick={handleDraftQuote}
                    disabled={drafting}
                    className="inline-flex items-center justify-center gap-2 bg-eng hover:bg-eng/90 disabled:opacity-60 text-white text-sm font-medium rounded-md px-4 py-2.5"
                  >
                    {drafting ? <Spinner className="w-4 h-4" /> : <FileText className="w-4 h-4" />}
                    {drafting ? 'Drafting Quote...' : 'Generate Draft Quote'}
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {lightbox && rfq.attachment && (
        <div
          className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-8 cursor-zoom-out"
          onClick={() => setLightbox(false)}
        >
          <img
            src={`/static/attachments/${rfq.attachment}`}
            alt={rfq.attachment_label ?? 'Attached drawing'}
            className="max-w-full max-h-full bg-white rounded shadow-2xl"
          />
        </div>
      )}
    </div>
  )
}
