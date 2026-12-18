import { randomUUID } from 'node:crypto'
import type { BudgetLine, CompositionAction } from '../../../shared/composition'
import { calculateTotals } from '../../../shared/composition'
import { inTransaction, safeInteger } from '../../utils/postgres'
export { getBudget } from './budget'
export async function applyComposition(id: string, action: CompositionAction, actor: string) {
  return inTransaction(async client => {
    const result = await client.query('SELECT status, revision, lines, additional_cents FROM budgets WHERE id::text=$1 FOR UPDATE', [id])
    const budget = result.rows[0]
    if (!budget) return 'missing' as const
    if (budget.status !== 'RASCUNHO' || safeInteger(budget.revision) !== action.revision) return 'conflict' as const
    const lines: BudgetLine[] = budget.lines; let additional = safeInteger(budget.additional_cents)
    if (action.action === 'add') {
      if (lines.length >= 100) return 'limit' as const
      const items = await client.query('SELECT id, description, manufacturer, model, price_cents, active, unit FROM catalog_items WHERE id::text=$1 FOR SHARE', [action.itemId])
      const item = items.rows[0]
      if (!item || !item.active || (item.unit !== 'metro' && !Number.isInteger(action.quantity))) return 'item' as const
      lines.push({ id: randomUUID(), itemId: item.id, description: item.description, manufacturer: item.manufacturer, model: item.model, priceCents: safeInteger(item.price_cents), quantity: action.quantity, ...(item.unit ? { unit: item.unit } : {}) })
    } else if (action.action === 'additional') additional = action.additionalCents
    else {
      const index = lines.findIndex(line => line.id === action.lineId)
      if (index < 0) return 'line' as const
      if (action.action === 'remove') lines.splice(index, 1)
      else { if (lines[index]!.unit !== 'metro' && !Number.isInteger(action.quantity)) return 'item' as const; lines[index] = { ...lines[index]!, quantity: action.quantity } }
    }
    let totals
    try { totals = calculateTotals(lines, additional) } catch { return 'invalid' as const }
    await client.query('UPDATE budgets SET lines=$2::jsonb, subtotal_cents=$3, additional_cents=$4, total_cents=$5, revision=revision+1, updated_at=CURRENT_TIMESTAMP, updated_by=$6 WHERE id::text=$1', [id, JSON.stringify(lines), totals.subtotalCents, totals.additionalCents, totals.totalCents, actor])
    return 'ok' as const
  })
}
