import { z } from 'zod'
import { budgetSchema } from './budget'
import { calculateTotals, type BudgetLine } from './composition'
export const revisionSchema = z.object({ revision: z.number().int().min(1).max(Number.MAX_SAFE_INTEGER - 1) }).strict()
export const issueSchema = revisionSchema.extend({ reserve: z.boolean().default(false) }).strict()
export function validateIssue(data: { code: unknown, identification: unknown, project: unknown, responsible: unknown, lines: BudgetLine[], additionalCents: number }) {
  if (typeof data.code !== 'string' || !/^ORC-\d{4}-\d{4,}$/.test(data.code) || !budgetSchema.safeParse({ identification: data.identification, project: data.project, responsible: data.responsible }).success || !data.lines.length) throw new Error('Orçamento incompleto')
  return calculateTotals(data.lines, data.additionalCents)
}
