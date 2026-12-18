import { z } from 'zod'

export const budgetSchema = z.object({
  identification: z.string().trim().min(1).max(200),
  project: z.string().trim().min(1).max(200),
  responsible: z.string().trim().min(1).max(200),
}).strict()
export const budgetUpdateSchema = budgetSchema.extend({ revision: z.number().int().min(1).max(Number.MAX_SAFE_INTEGER) }).strict()
export type BudgetInput = z.infer<typeof budgetSchema>
export type Budget = BudgetInput & { id: string, code: string, status: 'RASCUNHO' | 'EMITIDO', currentVersion: number, revision: number, createdAt: string, updatedAt: string, createdBy: string, updatedBy: string }
export function budgetCode(year: number, sequence: number): string {
  if (!Number.isSafeInteger(year) || year < 2000 || year > 9999 || !Number.isSafeInteger(sequence) || sequence < 1) throw new Error('Contador de orçamento inválido')
  return `ORC-${year}-${String(sequence).padStart(4, '0')}`
}
