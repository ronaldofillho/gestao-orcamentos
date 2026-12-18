import { describe, expect, it } from 'vitest'
import { stockActionSchema } from '../shared/stock'
import { calculateTotals } from '../shared/composition'
const id = '00000000-0000-4000-8000-000000000001'
describe('regras de estoque e metros', () => {
  it('aceita décimos e rejeita mais de uma casa decimal', () => {
    expect(stockActionSchema.safeParse({ action: 'request', itemId: id, quantity: 2.1 }).success).toBe(true)
    expect(stockActionSchema.safeParse({ action: 'request', itemId: id, quantity: 2.11 }).success).toBe(false)
    expect(stockActionSchema.safeParse({ action: 'request', itemId: id, quantity: 0 }).success).toBe(false)
  })
  it('arredonda cada linha de metros em centavos', () => {
    const line = { id, itemId: id, description: '', manufacturer: '', model: '', unit: 'metro' as const, priceCents: 101, quantity: 0.5 }
    expect(calculateTotals([line, line], 0).subtotalCents).toBe(102)
    expect(() => calculateTotals([{ ...line, unit: 'peça' }], 0)).toThrow()
  })
})
