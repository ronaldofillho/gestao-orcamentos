import { passwordSchema } from '../../../shared/schemas'
import { hashPassword } from '../../utils/password'
import { inTransaction } from '../../utils/postgres'
import { requireUser, destroySession } from '../../utils/security'
import { validate } from '../../utils/validate'
export default defineEventHandler(async event => {
  const user = await requireUser(event, { allowPasswordChange: true })
  if (!user.mustChangePassword) throw createError({ statusCode: 400, statusMessage: 'Troca inicial já realizada' })
  const { password } = validate(passwordSchema, await readBody(event)); const hash = await hashPassword(password)
  await inTransaction(async client => {
    const result = await client.query('UPDATE app_users SET password_hash=$2, must_change_password=false, updated_at=CURRENT_TIMESTAMP, updated_by=$3 WHERE id=$1 AND must_change_password=true RETURNING id', [user.id, hash, user.id])
    if (!result.rowCount) throw createError({ statusCode: 409, statusMessage: 'Troca inicial já realizada' })
    await client.query('DELETE FROM app_sessions WHERE user_id=$1', [user.id])
  })
  await destroySession(event)
  return { ok: true }
})
