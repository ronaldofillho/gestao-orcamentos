import { compositionAction } from '../../shared/composition'
import { validate } from '../utils/validate'
import * as repository from '../repositories/postgres/composition'
function validId(id: string | undefined): string {
  if (!id || !/^[A-Za-z0-9_-]{1,150}$/.test(id)) throw createError({ statusCode: 400, statusMessage: 'Identificador inválido' })
  return id
}
export async function getBudget(id: string | undefined) {
  const result = await repository.getBudget(validId(id))
  if (!result) throw createError({ statusCode: 404, statusMessage: 'Orçamento não encontrado' })
  return result
}
export async function changeComposition(id: string | undefined, body: unknown, actor: string) {
  const result = await repository.applyComposition(validId(id), validate(compositionAction, body), actor)
  if (result === 'missing') throw createError({ statusCode: 404, statusMessage: 'Orçamento não encontrado' })
  if (result === 'conflict') throw createError({ statusCode: 409, statusMessage: 'Orçamento alterado. Atualize a página.' })
  if (result !== 'ok') throw createError({ statusCode: 400, statusMessage: 'Item, quantidade ou total inválido.' })
}
