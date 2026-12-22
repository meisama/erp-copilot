import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Copy, Mail, Printer, Save, Send, Trash2, TriangleAlert, Wand2 } from 'lucide-react'
import { api } from '../api/client'
import type { BomLine, PartCatalogItem, Quote } from '../types'
import StatusBadge from '../components/StatusBadge'
import Spinner from '../components/Spinner'
import { formatCurrency, formatDateTime } from '../lib/format'
import { computeTotals } from '../lib/pricing'

export default function QuoteDraft() {
  const { id } = useParams<{ id: string }>()
  const [quote, setQuote] = useState<Quote | null>(null)
  const [catalog, setCatalog] = useState<PartCatalogItem[]>([])
  const [bom, setBom] = useState<BomLine[]>([])
  const [laborCost, setLaborCost] = useState(0)
  const [marginPct, setMarginPct] = useState(0)
  const [discountPct, setDiscountPct] = useState(0)
  const [leadTime, setLeadTime] = useState(0)
  const [emailDraft, setEmailDraft] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [sending, setSending] = useState(false)
  const [dirty, setDirty] = useState(false)
  const [copied, setCopied] = useState(false)
  const [feedback, setFeedback] = useState('')
  const [revising, setRevising] = useState(false)

  useEffect(() => {
    if (!id) return
    api
      .getQuote(id)
      .then((q) => {
        setQuote(q)
        setBom(q.bom)
        setLaborCost(q.labor_cost_per_unit)
        setMarginPct(q.margin_pct)
        setDiscountPct(q.discount_pct)
        setLeadTime(q.lead_time_weeks)
        setEmailDraft(q.customer_email_draft)
      })
      .catch((e) => setError(e.message))
  }, [id])

  useEffect(() => {
    api.listCatalog().then(setCatalog).catch(() => {})
  }, [])

  const locked = quote?.status === 'sent'

  const preview = useMemo(
    () => (quote ? computeTotals(bom, laborCost, marginPct, quote.order_quantity, discountPct) : null),
    [bom, laborCost, marginPct, discountPct, quote],
  )

  function updateLine(index: number, patch: Partial<BomLine>) {
    setBom((prev) => prev.map((line, i) => (i === index ? { ...line, ...patch } : line)))
    setDirty(true)
  }

  function updatePart(index: number, partNo: string) {
    const part = catalog.find((p) => p.part_no === partNo)
    if (!part) return
    updateLine(index, { part_no: part.part_no, name: part.name, unit_cost: part.unit_cost })
  }

  function addPart(partNo: string) {
    const part = catalog.find((p) => p.part_no === partNo)
    if (!part) return
    setBom((prev) => [
      ...prev,
      { part_no: part.part_no, name: part.name, qty: 1, unit_cost: part.unit_cost, rationale: 'Added by engineer' },
    ])
    setDirty(true)
  }

  function removeLine(index: number) {
    setBom((prev) => prev.filter((_, i) => i !== index))
    setDirty(true)
  }

  async function handleSave(nextStatus?: 'sent') {
    if (!id) return
    nextStatus === 'sent' ? setSending(true) : setSaving(true)
    setError(null)
    try {
      const updated = await api.updateQuote(id, {
        bom,
        labor_cost_per_unit: laborCost,
        margin_pct: marginPct,
        discount_pct: discountPct,
        lead_time_weeks: leadTime,
        customer_email_draft: emailDraft,
        ...(nextStatus ? { status: nextStatus } : {}),
      })
      setQuote(updated)
      setBom(updated.bom)
      setEmailDraft(updated.customer_email_draft)
      setDiscountPct(updated.discount_pct)
      setDirty(false)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setSaving(false)
      setSending(false)
    }
  }

  async function handleRevise() {
    if (!id || !feedback.trim()) return
    setRevising(true)
    setError(null)
    try {
      const updated = await api.reviseQuote(id, feedback)
      setQuote(updated)
      setBom(updated.bom)
      setLaborCost(updated.labor_cost_per_unit)
      setMarginPct(updated.margin_pct)
      setLeadTime(updated.lead_time_weeks)
      setEmailDraft(updated.customer_email_draft)
      setFeedback('')
      setDirty(false)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setRevising(false)
    }
  }

  async function handleCopyEmail() {
    await navigator.clipboard.writeText(emailDraft)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  if (!quote || !preview) {
    return (
      <div className="p-6 max-w-5xl mx-auto">
        {error ? <div className="text-sm text-bad">{error}</div> : <div className="text-sm text-slate-400">Loading...</div>}
      </div>
    )
  }

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <Link
        to={`/rfqs/${quote.rfq_id}`}
        className="no-print inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700 mb-4"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Back to RFQ
      </Link>

      <div className="no-print flex items-center gap-3 mb-5">
        <button
          onClick={() => handleSave()}
          disabled={saving || !dirty || locked}
          className="inline-flex items-center gap-2 bg-navy hover:bg-navy-light disabled:opacity-50 text-white text-sm font-medium rounded-md px-4 py-2.5"
        >
          {saving ? <Spinner className="w-4 h-4" /> : <Save className="w-4 h-4" />} Save Changes
        </button>
        <button
          onClick={() => handleSave('sent')}
          disabled={sending || locked}
          className="inline-flex items-center gap-2 bg-eng hover:bg-eng/90 disabled:opacity-50 text-white text-sm font-medium rounded-md px-4 py-2.5"
        >
          {sending ? <Spinner className="w-4 h-4" /> : <Send className="w-4 h-4" />}
          {locked ? 'Sent to Customer' : 'Mark as Sent'}
        </button>
        <button
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 border border-slate-300 hover:bg-slate-100 text-slate-700 text-sm font-medium rounded-md px-4 py-2.5 ml-auto"
        >
          <Printer className="w-4 h-4" /> Export / Print
        </button>
      </div>

      {error && <div className="no-print text-sm text-bad mb-4 bg-bad-bg border border-bad/30 rounded-md px-3 py-2">{error}</div>}
      {locked && (
        <div className="no-print text-sm text-eng mb-4 bg-eng-bg border border-eng/30 rounded-md px-3 py-2">
          This quote was sent to the customer and is locked from further edits.
        </div>
      )}

      {/* Letterhead-style quote document */}
      <div className="bg-white border border-slate-200 rounded-lg shadow-sm p-7">
        <div className="flex items-start justify-between border-b-[3px] border-navy pb-3 mb-4">
          <div>
            <div className="text-lg font-extrabold text-navy">PrecisionMotion GmbH</div>
            <div className="text-xs text-slate-500">Gearboxes &middot; Servo Motors &middot; Industrial Actuators</div>
          </div>
          <div className="text-right">
            <div className="text-lg font-extrabold text-navy">QUOTATION {quote.id.toUpperCase()}</div>
            <div className="text-xs text-slate-500">Drafted {formatDateTime(quote.created_at)}</div>
          </div>
        </div>

        <div className="flex items-center justify-between mb-5 text-sm">
          <div className="text-slate-600">
            <span className="text-slate-400">Prepared for</span>{' '}
            <span className="font-semibold text-navy">{quote.customer_name}</span>
            <span className="text-slate-400"> &middot; re: </span>
            {quote.rfq_subject}
          </div>
          <StatusBadge status={quote.status} />
        </div>

        <div className="border border-slate-200 rounded-lg overflow-hidden mb-6">
          <div className="px-4 py-2 border-b border-slate-200 bg-slate-50 font-medium text-sm text-slate-700 flex items-center justify-between">
            Bill of Materials <span className="text-xs font-normal text-slate-400">per unit &middot; order qty {quote.order_quantity}</span>
          </div>
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wide">
              <tr>
                <th className="text-left font-medium px-4 py-2">Part No.</th>
                <th className="text-left font-medium px-4 py-2">Description</th>
                <th className="text-right font-medium px-4 py-2 w-20">Qty / unit</th>
                <th className="no-print text-right font-medium px-4 py-2 w-28">Unit Cost</th>
                <th className="no-print text-right font-medium px-4 py-2 w-32">Line Total (order)</th>
                <th className="no-print w-8"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {bom.map((line, i) => (
                <tr key={i} className="align-top">
                  <td className="px-4 py-2.5 font-mono text-xs text-slate-500 whitespace-nowrap">
                    <span className="hidden print:inline">{line.part_no}</span>
                    <select
                      value={line.part_no}
                      disabled={locked}
                      onChange={(e) => updatePart(i, e.target.value)}
                      className="no-print border border-slate-200 rounded px-1 py-1 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-accent/30 disabled:bg-slate-50 disabled:opacity-70"
                    >
                      {catalog.map((p) => (
                        <option key={p.part_no} value={p.part_no}>
                          {p.part_no}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-2.5">
                    <div className="text-slate-700">{line.name}</div>
                    {line.rationale && <div className="text-xs text-slate-400 mt-0.5">{line.rationale}</div>}
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <input
                      type="number"
                      min={0}
                      value={line.qty}
                      disabled={locked}
                      onChange={(e) => updateLine(i, { qty: Number(e.target.value) })}
                      className="w-16 text-right border border-slate-200 rounded px-1.5 py-1 focus:outline-none focus:ring-2 focus:ring-accent/30 disabled:bg-slate-50 print:border-none print:p-0 print:bg-transparent"
                    />
                    {quote.order_quantity > 1 && (
                      <div className="no-print text-[10px] text-slate-400 mt-0.5">
                        = {line.qty * quote.order_quantity} total
                      </div>
                    )}
                  </td>
                  <td className="no-print px-4 py-2.5 text-right">
                    <div className="inline-flex items-center gap-1">
                      <span className="text-slate-400">€</span>
                      <input
                        type="number"
                        min={0}
                        step={0.01}
                        value={line.unit_cost}
                        disabled={locked}
                        onChange={(e) => updateLine(i, { unit_cost: Number(e.target.value) })}
                        className="w-20 text-right border border-slate-200 rounded px-1.5 py-1 focus:outline-none focus:ring-2 focus:ring-accent/30 disabled:bg-slate-50"
                      />
                    </div>
                  </td>
                  <td className="no-print px-4 py-2.5 text-right text-slate-700 font-medium">
                    {formatCurrency(line.qty * line.unit_cost * quote.order_quantity)}
                  </td>
                  <td className="no-print px-2 py-2.5 text-right">
                    <button
                      type="button"
                      title="Remove line"
                      disabled={locked}
                      onClick={() => removeLine(i)}
                      className="text-slate-300 hover:text-bad disabled:opacity-40 disabled:hover:text-slate-300"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
              <tr className="no-print bg-slate-50/50">
                <td colSpan={6} className="px-4 py-2">
                  <select
                    value=""
                    disabled={locked}
                    onChange={(e) => {
                      if (e.target.value) addPart(e.target.value)
                    }}
                    className="inline-flex items-center gap-1 text-xs border border-slate-200 rounded px-2 py-1.5 text-slate-600 disabled:opacity-50 bg-white"
                  >
                    <option value="">+ Add part from catalog...</option>
                    {catalog.map((p) => (
                      <option key={p.part_no} value={p.part_no}>
                        {p.part_no} &mdash; {p.name}
                      </option>
                    ))}
                  </select>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="grid grid-cols-2 print:grid-cols-1 gap-6">
          <div className="border border-slate-200 rounded-lg p-5">
            <div className="font-medium text-sm text-navy mb-3">Pricing Summary</div>
            <dl className="space-y-2.5 text-sm">
              <Row label="Material cost / unit" className="no-print">{formatCurrency(preview.materialCostPerUnit)}</Row>
              <Row label="Labor cost / unit" className="no-print">
                <div className="inline-flex items-center gap-1">
                  <span className="text-slate-400">€</span>
                  <input
                    type="number"
                    min={0}
                    step={0.01}
                    value={laborCost}
                    disabled={locked}
                    onChange={(e) => {
                      setLaborCost(Number(e.target.value))
                      setDirty(true)
                    }}
                    className="w-20 text-right border border-slate-200 rounded px-1.5 py-1 focus:outline-none focus:ring-2 focus:ring-accent/30 disabled:bg-slate-50"
                  />
                </div>
              </Row>
              <Row label="Margin %" className="no-print">
                <input
                  type="number"
                  min={0}
                  step={0.5}
                  value={marginPct}
                  disabled={locked}
                  onChange={(e) => {
                    setMarginPct(Number(e.target.value))
                    setDirty(true)
                  }}
                  className="w-24 text-right border border-slate-200 rounded px-1.5 py-1 focus:outline-none focus:ring-2 focus:ring-accent/30 disabled:bg-slate-50"
                />
              </Row>
              <Row label="Lead time (weeks)">
                <input
                  type="number"
                  min={0}
                  value={leadTime}
                  disabled={locked}
                  onChange={(e) => {
                    setLeadTime(Number(e.target.value))
                    setDirty(true)
                  }}
                  className="w-24 text-right border border-slate-200 rounded px-1.5 py-1 focus:outline-none focus:ring-2 focus:ring-accent/30 disabled:bg-slate-50 print:border-none print:p-0 print:bg-transparent"
                />
              </Row>
              <div className="no-print border-t border-slate-100 my-1" />
              <Row label="Subtotal (material + labor × qty)" className="no-print">{formatCurrency(preview.subtotal)}</Row>
              <Row label="List price (pre-discount)" className="no-print">{formatCurrency(preview.listTotal)}</Row>
              <Row label="Discount % (0-20)" className="no-print">
                <input
                  type="number"
                  min={0}
                  max={20}
                  step={0.5}
                  value={discountPct}
                  disabled={locked}
                  onChange={(e) => {
                    setDiscountPct(Math.min(20, Math.max(0, Number(e.target.value))))
                    setDirty(true)
                  }}
                  className="w-24 text-right border border-slate-200 rounded px-1.5 py-1 focus:outline-none focus:ring-2 focus:ring-accent/30 disabled:bg-slate-50"
                />
              </Row>
              <div className="border-t-2 border-navy my-1" />
              <Row label={<span className="font-bold text-navy">Total quote price</span>}>
                <span className="font-bold text-navy text-base">{formatCurrency(preview.total)}</span>
              </Row>
            </dl>
          </div>

          <div className="no-print border border-slate-200 rounded-lg p-5">
            <div className="font-medium text-sm text-navy mb-3 flex items-center gap-2">
              <TriangleAlert className="w-4 h-4 text-assumption" /> AI Notes &amp; Risk Flags
            </div>
            {quote.ai_notes.length === 0 ? (
              <p className="text-sm text-slate-400">No flags raised by the copilot for this quote.</p>
            ) : (
              <ul className="space-y-2">
                {quote.ai_notes.map((note, i) => (
                  <li key={i} className="text-sm text-assumption bg-assumption-bg border border-assumption/20 rounded-md px-3 py-2">
                    {note}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      <div className="no-print bg-white border border-slate-200 rounded-lg p-5 mt-6">
        <div className="font-medium text-sm text-navy mb-3 flex items-center gap-2">
          <Wand2 className="w-4 h-4 text-llm" /> Ask AI to Revise
        </div>
        {locked ? (
          <p className="text-sm text-slate-400">This quote has been sent and is locked from further edits.</p>
        ) : (
          <>
            <p className="text-xs text-slate-400 mb-3">
              Tell the copilot what's wrong with the current draft - it regenerates the BOM, pricing, lead time,
              and customer email, still picking parts only from the catalog.
            </p>
            <textarea
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              rows={3}
              placeholder="e.g. Margin is too thin for a first-time customer, bump it to 25%. The bearing in line 2 isn't rated for this duty cycle - check the catalog for a heavier option."
              className="w-full text-sm text-slate-700 border border-slate-200 rounded-md p-3 font-sans leading-relaxed focus:outline-none focus:ring-2 focus:ring-accent/30 mb-3"
            />
            <button
              onClick={handleRevise}
              disabled={revising || !feedback.trim()}
              className="inline-flex items-center gap-2 bg-llm hover:bg-llm/90 disabled:opacity-50 text-white text-sm font-medium rounded-md px-4 py-2.5"
            >
              {revising ? <Spinner className="w-4 h-4" /> : <Wand2 className="w-4 h-4" />}
              {revising ? 'Revising...' : 'Send Feedback to AI'}
            </button>
          </>
        )}
      </div>

      <div className="no-print bg-white border border-slate-200 rounded-lg p-5 mt-6">
        <div className="flex items-center justify-between mb-3">
          <div className="font-medium text-sm text-navy flex items-center gap-2">
            <Mail className="w-4 h-4 text-llm" /> Email to Customer
          </div>
          <button
            onClick={handleCopyEmail}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-navy border border-slate-300 rounded-md px-2.5 py-1.5"
          >
            <Copy className="w-3.5 h-3.5" /> {copied ? 'Copied!' : 'Copy'}
          </button>
        </div>
        <p className="text-xs text-slate-400 mb-3">
          Drafted by the copilot - lists assumptions and open questions for the customer to confirm. Edit
          before sending; pricing is intentionally left to the attached quote above.
        </p>
        <textarea
          value={emailDraft}
          disabled={locked}
          onChange={(e) => {
            setEmailDraft(e.target.value)
            setDirty(true)
          }}
          rows={10}
          className="w-full text-sm text-slate-700 border border-slate-200 rounded-md p-3 font-sans leading-relaxed focus:outline-none focus:ring-2 focus:ring-accent/30 disabled:bg-slate-50"
        />
      </div>
    </div>
  )
}

function Row({ label, children, className = '' }: { label: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={`flex items-center justify-between gap-4 ${className}`}>
      <dt className="text-slate-500">{label}</dt>
      <dd>{children}</dd>
    </div>
  )
}
