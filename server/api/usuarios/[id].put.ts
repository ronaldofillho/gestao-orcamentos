import { userUpdateSchema } from '../../../shared/schemas'
import { postgres } from '../../utils/postgres'
import { requireUser } from '../../utils/security'
import { validate } from '../../utils/validate'
export default defineEventHandler(async event => {
  const actor = await requireUser(event, { admin: true }); const data = validate(userUpdateSchema, await readBody(event)); const id = getRouterParam(event, 'id')
  if (!id || !/^[A-Za-z0-9_-]{1,150}$/.test(id)) throw createError({ statusCode: 400, statusMessage: 'Identificador inválido' })
  if (id === actor.id && (!data.active || data.role !== 'admin')) throw createError({ statusCode: 400, statusMessage: 'Não é possível remover o próprio acesso administrativo' })
  const result = await postgres().query('UPDATE app_users SET name=$2, role=$3, active=$4, updated_at=CURRENT_TIMESTAMP, updated_by=$5 WHERE id::text=$1', [id, data.name, data.role, data.active, actor.id])
  if (!result.rowCount) throw createError({ statusCode: 404, statusMessage: 'Usuário não encontrado' })
  return { ok: true }
})
