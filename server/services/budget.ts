import { budgetSchema, budgetUpdateSchema } from '../../shared/budget'
import { validate } from '../utils/validate'
import * as repository from '../repositories/postgres/budget'
export const listBudgets = repository.listBudgets
export async function createBudget(body: unknown, actor: string) {
  return repository.createBudget(validate(budgetSchema, body), actor)
}
export async function updateBudget(id: string | undefined, body: unknown, actor: string) {
  if (!id || id.includes('/')) throw createError({ statusCode: 400, statusMessage: 'Identificador inválido' })
  const { revision, ...data } = validate(budgetUpdateSchema, body)
  const result = await repository.updateBudget(id, data, revision, actor)
  if (result === 'missing') throw createError({ statusCode: 404, statusMessage: 'Orçamento não encontrado' })
  if (result === 'conflict') throw createError({ statusCode: 409, statusMessage: 'Orçamento alterado ou indisponível para edição. Recarregue os dados.' })
}
