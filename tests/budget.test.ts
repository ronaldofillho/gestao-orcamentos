import { describe, expect, it } from 'vitest'
import { budgetCode, budgetSchema, budgetUpdateSchema } from '../shared/budget'

describe('orçamentos', () => {
  it('formata códigos anuais sem limitar a quantidade de dígitos', () => {
    expect(budgetCode(2026, 1)).toBe('ORC-2026-0001')
    expect(budgetCode(2026, 10000)).toBe('ORC-2026-10000')
    expect(() => budgetCode(2026, 0)).toThrow()
    expect(() => budgetCode(2026, Number.MAX_SAFE_INTEGER + 1)).toThrow()
  })
  it('valida e normaliza os campos obrigatórios', () => {
    expect(budgetSchema.parse({ identification: ' A ', project: ' P ', responsible: ' R ' })).toEqual({ identification: 'A', project: 'P', responsible: 'R' })
    expect(budgetSchema.safeParse({ identification: ' ', project: 'P', responsible: 'R' }).success).toBe(false)
    expect(budgetSchema.safeParse({ identification: 'A', project: 'P', responsible: 'R', code: 'forjado' }).success).toBe(false)
  })
  it('exige revisão inteira para atualização', () => {
    const data = { identification: 'A', project: 'P', responsible: 'R' }
    expect(budgetUpdateSchema.safeParse({ ...data, revision: 1 }).success).toBe(true)
    expect(budgetUpdateSchema.safeParse({ ...data, revision: 1.5 }).success).toBe(false)
    expect(budgetUpdateSchema.safeParse(data).success).toBe(false)
  })
})
