import { issueSchema, revisionSchema } from '../../shared/versioning'
import { validate } from '../utils/validate'
import * as repository from '../repositories/postgres/versioning'
function validId(id: string | undefined) { if (!id || !/^[A-Za-z0-9_-]{1,150}$/.test(id)) throw createError({ statusCode: 400, statusMessage: 'Identificador inválido' }); return id }
export async function listVersions(id: string | undefined) { const result = await repository.listVersions(validId(id)); if (!result) throw createError({ statusCode: 404, statusMessage: 'Orçamento não encontrado' }); return result }
export async function transition(id: string | undefined, body: unknown, actor: string, action: 'issue' | 'new') {
  const input = action === 'issue' ? validate(issueSchema, body) : validate(revisionSchema, body)
  const result = await repository.transition(validId(id), input.revision, actor, action, 'reserve' in input && input.reserve === true)
  if (result === 'missing') throw createError({ statusCode: 404, statusMessage: 'Orçamento não encontrado' })
  if (result === 'conflict') throw createError({ statusCode: 409, statusMessage: 'Orçamento alterado. Atualize a página.' })
  if (typeof result === 'object') throw createError({ statusCode: 400, statusMessage: result.message })
  if (result === 'inactive') throw createError({ statusCode: 400, statusMessage: 'Há itens inativos ou removidos. Substitua-os antes da emissão.' })
  if (result !== 'ok') throw createError({ statusCode: 400, statusMessage: 'Orçamento incompleto ou valores inválidos.' })
}
