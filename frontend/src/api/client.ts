import type { Customer, DashboardStats, PartCatalogItem, Quote, Rfq } from '../types'

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  })
  if (!res.ok) {
    const body = await res.json().catch(() => ({ detail: res.statusText }))
    throw new Error(body.detail || `Request failed: ${res.status}`)
  }
  return res.json()
}

export const api = {
  listRfqs: () => request<Rfq[]>('/api/rfqs'),
  getRfq: (id: string) => request<Rfq>(`/api/rfqs/${id}`),
  analyzeRfq: (id: string) => request<Rfq>(`/api/rfqs/${id}/analyze`, { method: 'POST' }),
  draftQuote: (id: string) => request<Quote>(`/api/rfqs/${id}/draft-quote`, { method: 'POST' }),

  listQuotes: () => request<Quote[]>('/api/quotes'),
  getQuote: (id: string) => request<Quote>(`/api/quotes/${id}`),
  updateQuote: (id: string, patch: Partial<Quote>) =>
    request<Quote>(`/api/quotes/${id}`, { method: 'PATCH', body: JSON.stringify(patch) }),
  reviseQuote: (id: string, feedback: string) =>
    request<Quote>(`/api/quotes/${id}/revise`, { method: 'POST', body: JSON.stringify({ feedback }) }),

  listCatalog: () => request<PartCatalogItem[]>('/api/catalog'),

  listCustomers: () => request<Customer[]>('/api/customers'),
  getCustomer: (id: string) => request<Customer>(`/api/customers/${id}`),

  getDashboardStats: () => request<DashboardStats>('/api/dashboard/stats'),
}
