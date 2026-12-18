import { randomUUID } from 'node:crypto'
import { userCreateSchema } from '../../../shared/schemas'
import { postgres } from '../../utils/postgres'
import { hashPassword } from '../../utils/password'
import { requireUser } from '../../utils/security'
import { validate } from '../../utils/validate'
export default defineEventHandler(async event => {
  const actor = await requireUser(event, { admin: true }); const data = validate(userCreateSchema, await readBody(event))
  const id = randomUUID(); const hash = await hashPassword(data.temporaryPassword)
  try { await postgres().query('INSERT INTO app_users (id,name,email,password_hash,role,created_by,updated_by) VALUES ($1,$2,$3,$4,$5,$6,$6)', [id, data.name, data.email.trim().toLowerCase(), hash, data.role, actor.id]) } catch (error) { if ((error as { code?: string }).code === '23505') throw createError({ statusCode: 400, statusMessage: 'Não foi possível criar a conta. Verifique o e-mail.' }); throw error }
  return { id }
})
