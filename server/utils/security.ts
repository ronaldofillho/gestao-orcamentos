import { createHash, randomBytes } from 'node:crypto'
import { isIP } from 'node:net'
import type { H3Event } from 'h3'
import type { UserProfile } from '../../shared/schemas'
import { postgres } from './postgres'
import { accessAllowed } from '../../shared/authorization'
const cookieName = 'gestao_session'
const lifetime = 8 * 60 * 60
export function secureSessionCookie() {
  if (process.env.ALLOW_INSECURE_LOCAL === '1' && process.env.APP_ORIGIN === 'http://127.0.0.1:3000') return false
  if (process.env.ALLOW_INSECURE_LAN === '1') {
    try {
      const origin = new URL(process.env.APP_ORIGIN || '')
      const octets = origin.hostname.split('.').map(Number)
      const privateIp = isIP(origin.hostname) === 4 && (octets[0] === 10 || (octets[0] === 172 && octets[1]! >= 16 && octets[1]! <= 31) || (octets[0] === 192 && octets[1] === 168))
      if (privateIp && origin.protocol === 'http:' && origin.origin === process.env.APP_ORIGIN) return false
    } catch { /* Invalid origins never disable Secure cookies. */ }
  }
  return true
}
export const tokenHash = (value: string) => createHash('sha256').update(value).digest('hex')
export async function createSession(event: H3Event, userId: string) {
  const token = randomBytes(32).toString('base64url')
  await postgres().query("INSERT INTO app_sessions (token_hash, user_id, expires_at) VALUES ($1,$2, CURRENT_TIMESTAMP + interval '8 hours')", [tokenHash(token), userId])
  setCookie(event, cookieName, token, { httpOnly: true, secure: secureSessionCookie(), sameSite: 'strict', path: '/', maxAge: lifetime })
}
export async function destroySession(event: H3Event) {
  const token = getCookie(event, cookieName)
  if (token) await postgres().query('DELETE FROM app_sessions WHERE token_hash=$1', [tokenHash(token)])
  deleteCookie(event, cookieName, { path: '/', secure: secureSessionCookie(), sameSite: 'strict' })
}
export async function requireUser(event: H3Event, options: { admin?: boolean, allowPasswordChange?: boolean } = {}): Promise<UserProfile> {
  const token = getCookie(event, cookieName)
  if (!token || !/^[A-Za-z0-9_-]{43}$/.test(token)) throw createError({ statusCode: 401, statusMessage: 'Autenticação necessária' })
  const result = await postgres().query('SELECT u.id, u.name, u.email, u.role, u.active, u.must_change_password AS "mustChangePassword" FROM app_sessions s JOIN app_users u ON u.id=s.user_id WHERE s.token_hash=$1 AND s.expires_at>CURRENT_TIMESTAMP', [tokenHash(token)])
  const user = result.rows[0] as UserProfile | undefined
  if (!user) throw createError({ statusCode: 401, statusMessage: 'Sessão inválida' })
  if (!accessAllowed(user, options)) throw createError({ statusCode: 403, statusMessage: 'Acesso não autorizado ou senha inicial pendente' })
  return user
}
