import type { BomLine } from '../types'

export function computeTotals(
  bom: BomLine[],
  laborCostPerUnit: number,
  marginPct: number,
  orderQuantity: number,
  discountPct: number,
) {
  // marginPct is a true gross margin (fraction of price), not a cost markup; discountPct
  // is a commercial concession applied on top of list_total - must match the identical
  // formulas in backend/app/services/pricing.py.
  const materialCostPerUnit = round2(bom.reduce((sum, line) => sum + line.qty * line.unit_cost, 0))
  const perUnit = materialCostPerUnit + laborCostPerUnit
  const subtotal = round2(perUnit * orderQuantity)
  const safeMargin = Math.min(Math.max(marginPct, 0), 95)
  const listTotal = round2(subtotal / (1 - safeMargin / 100))
  const safeDiscount = Math.min(Math.max(discountPct, 0), 20)
  const total = round2(listTotal * (1 - safeDiscount / 100))
  return { materialCostPerUnit, subtotal, listTotal, total }
}

function round2(n: number): number {
  return Math.round(n * 100) / 100
}
