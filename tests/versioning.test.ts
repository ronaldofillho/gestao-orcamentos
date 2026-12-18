import { describe, expect, it } from 'vitest'
import { revisionSchema, validateIssue } from '../shared/versioning'
const line = { id: 'x', itemId: 'y', description: 'Item', manufacturer: '', model: '', quantity: 2, priceCents: 50 }
const budget = { code: 'ORC-2026-0001', identification: 'A', project: 'P', responsible: 'R', lines: [line], additionalCents: 5 }
describe('emissão', () => {
  it('valida dados e recalcula valores', () => { expect(validateIssue(budget).totalCents).toBe(105); expect(() => validateIssue({ ...budget, lines: [] })).toThrow(); expect(() => validateIssue({ ...budget, code: '' })).toThrow(); expect(() => validateIssue({ ...budget, responsible: ' ' })).toThrow() })
  it('rejeita revisão inválida e campos extras', () => { expect(revisionSchema.safeParse({ revision: 1 }).success).toBe(true); expect(revisionSchema.safeParse({ revision: 0 }).success).toBe(false); expect(revisionSchema.safeParse({ revision: 1, status: 'EMITIDO' }).success).toBe(false) })
})
