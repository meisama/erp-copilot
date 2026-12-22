export type RfqStatus = 'new' | 'analyzed' | 'draft' | 'sent'
export type QuoteStatus = 'draft' | 'sent'
export type Source = 'email' | 'drawing'

export interface Customer {
  id: string
  name: string
  contact_name: string
  email: string
  phone: string
  city: string
  country: string
  industry: string
  notes: string
  rfq_count?: number
  rfqs?: Rfq[]
}

export interface PartCatalogItem {
  part_no: string
  name: string
  category: string
  spec: string
  unit_cost: number
  lead_time_days: number
}

export interface Requirement {
  parameter: string
  value: string
  unit: string
  source: Source
  evidence: string
  confidence: number
  note: string
}

export interface RfqAnalysis {
  summary: string
  items: Requirement[]
}

export interface Rfq {
  id: string
  customer_id: string
  customer_name: string
  customer?: Customer
  subject: string
  received_at: string
  due_by: string
  email_from: string
  email_body: string
  attachment: string | null
  attachment_label: string | null
  quantity: number
  status: RfqStatus
  analysis: RfqAnalysis | null
  quote_id: string | null
}

export interface BomLine {
  part_no: string
  name: string
  qty: number
  unit_cost: number
  rationale: string
}

export interface Quote {
  id: string
  rfq_id: string
  rfq_subject: string
  customer_name: string
  created_at: string
  bom: BomLine[]
  labor_cost_per_unit: number
  margin_pct: number
  discount_pct: number
  lead_time_weeks: number
  ai_notes: string[]
  customer_email_draft: string
  order_quantity: number
  material_cost_per_unit: number
  subtotal: number
  list_total: number
  total: number
  status: QuoteStatus
}

export interface DashboardStats {
  open_rfqs: number
  awaiting_review: number
  quotes_sent: number
  avg_turnaround_days: number | null
  recent_rfqs: {
    id: string
    subject: string
    customer_name: string
    received_at: string
    status: RfqStatus
  }[]
}
