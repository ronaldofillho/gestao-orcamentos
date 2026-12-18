import { z } from 'zod'
import { inTransaction } from '../../utils/postgres'
import { verifyPassword } from '../../utils/password'
import { createSession } from '../../utils/security'
import { validate } from '../../utils/validate'
const schema = z.object({ email: z.email().max(254), password: z.string().min(1).max(128) }).strict()
const dummy = `scrypt$131072$8$1$${'0'.repeat(32)}$${'0'.repeat(128)}`
export default defineEventHandler(async event => {
  const input = validate(schema, await readBody(event)); const email = input.email.trim().toLowerCase()
  const id = await inTransaction(async client => {
    const result = await client.query('SELECT id, password_hash, active, failed_attempts, locked_until FROM app_users WHERE lower(email)=$1 FOR UPDATE', [email])
    const user = result.rows[0]
    const correct = await verifyPassword(input.password, user?.password_hash || dummy)
    if (!user || !user.active || (user.locked_until && user.locked_until > new Date())) return null
    if (!correct) { await client.query("UPDATE app_users SET failed_attempts=failed_attempts+1, locked_until=CASE WHEN failed_attempts+1 >= 5 THEN CURRENT_TIMESTAMP + interval '15 minutes' ELSE NULL END WHERE id=$1", [user.id]); return null }
    await client.query('UPDATE app_users SET failed_attempts=0, locked_until=NULL WHERE id=$1', [user.id])
    return user.id as string
  })
  if (!id) throw createError({ statusCode: 401, statusMessage: 'Credenciais inválidas ou acesso indisponível' })
  await createSession(event, id)
  return { ok: true }
})
