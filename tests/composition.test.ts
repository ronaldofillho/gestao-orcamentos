import { describe, expect, it } from 'vitest'
import { calculateTotals, compositionAction } from '../shared/composition'
const line = { id: 'a', itemId: 'b', description: 'Item', manufacturer: '', model: '', priceCents: 123, quantity: 3 }
describe('composição financeira', () => {
  it('calcula totais inteiros incluindo adicional', () => { expect(calculateTotals([line], 15)).toEqual({ subtotalCents: 369, additionalCents: 15, totalCents: 384 }); expect(calculateTotals([], 0).totalCents).toBe(0) })
  it('rejeita quantidade fracionária, zero, valores negativos e estouro', () => { expect(() => calculateTotals([{ ...line, quantity: 0.5 }], 0)).toThrow(); expect(() => calculateTotals([{ ...line, quantity: 0 }], 0)).toThrow(); expect(() => calculateTotals([line], -1)).toThrow(); expect(() => calculateTotals([{ ...line, quantity: 1000000, priceCents: 100000000000 }], 0)).toThrow() })
  it('calcula metros fracionados em centavos', () => { expect(calculateTotals([{ ...line, unit: 'metro', quantity: 1.5, priceCents: 123 }], 0).totalCents).toBe(185); expect(() => calculateTotals([{ ...line, unit: 'metro', quantity: 1.55 }], 0)).toThrow() })
  it('rejeita preços e totais fornecidos pelo cliente', () => { expect(compositionAction.safeParse({ action: 'add', revision: 1, itemId: 'abc', quantity: 2, priceCents: 0 }).success).toBe(false); expect(compositionAction.safeParse({ action: 'add', revision: 1, itemId: 'abc', quantity: 1.55 }).success).toBe(false) })
})
