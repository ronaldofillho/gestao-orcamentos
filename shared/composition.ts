import { z } from 'zod'
const revision = z.number().int().min(1).max(Number.MAX_SAFE_INTEGER - 1)
const quantity = z.number().min(0.1).max(1000000).refine(v => Number.isSafeInteger(Math.round(v * 10)) && Math.abs(v * 10 - Math.round(v * 10)) < 1e-7)
const id = z.string().min(1).max(150).regex(/^[A-Za-z0-9_-]+$/)
export const compositionAction = z.discriminatedUnion('action', [
  z.object({ action: z.literal('add'), revision, itemId: id, quantity }).strict(),
  z.object({ action: z.literal('quantity'), revision, lineId: id, quantity }).strict(),
  z.object({ action: z.literal('remove'), revision, lineId: id }).strict(),
  z.object({ action: z.literal('additional'), revision, additionalCents: z.number().int().min(0).max(100000000000) }).strict(),
])
export type CompositionAction = z.infer<typeof compositionAction>
export type BudgetLine = { id: string, itemId: string, description: string, manufacturer: string, model: string, priceCents: number, quantity: number, requiresReview?: boolean, unit?: 'peça' | 'metro' }
export function calculateTotals(lines: BudgetLine[], additionalCents: number) {
  if (!Number.isSafeInteger(additionalCents) || additionalCents < 0 || additionalCents > 100000000000) throw new Error('Valor adicional inválido')
  let subtotal = 0
  for (const line of lines) {
    if (!Number.isFinite(line.quantity) || line.quantity < 0.1 || Math.abs(line.quantity * 10 - Math.round(line.quantity * 10)) > 1e-7 || (line.unit !== 'metro' && !Number.isInteger(line.quantity)) || line.quantity > 1000000 || !Number.isSafeInteger(line.priceCents) || line.priceCents < 0 || line.priceCents > 100000000000) throw new Error('Valor ou quantidade inválida')
    const tenths = Math.round(line.quantity * 10)
    const product = tenths * line.priceCents
    if (!Number.isSafeInteger(product)) throw new Error('Total excede o limite permitido')
    const amount = Math.round(product / 10)
    if (!Number.isSafeInteger(amount) || !Number.isSafeInteger(subtotal + amount)) throw new Error('Total excede o limite permitido')
    subtotal += amount
  }
  if (!Number.isSafeInteger(subtotal + additionalCents)) throw new Error('Total excede o limite permitido')
  return { subtotalCents: subtotal, additionalCents, totalCents: subtotal + additionalCents }
}
