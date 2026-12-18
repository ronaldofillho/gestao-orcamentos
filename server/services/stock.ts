import { stockActionSchema } from '../../shared/stock'
import { validate } from '../utils/validate'
import * as repository from '../repositories/postgres/stock'
import type { UserProfile } from '../../shared/schemas'
export const listStock = repository.listStock
export async function changeStock(body: unknown, actor: UserProfile) {
  const action = validate(stockActionSchema, body)
  if (['approver', 'initial', 'entry', 'adjustment', 'release'].includes(action.action) && actor.role !== 'admin') throw createError({ statusCode: 403, statusMessage: 'Ação exclusiva de administrador' })
  await repository.changeStock(action, actor)
}
