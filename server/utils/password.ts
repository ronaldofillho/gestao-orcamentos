import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
const params = { N: 131072, r: 8, p: 1, maxmem: 256 * 1024 * 1024 }
function derive(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => scrypt(password, salt, 64, params, (error, key) => error ? reject(error) : resolve(key as Buffer)))
}
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16); const hash = await derive(password, salt)
  return `scrypt$131072$8$1$${salt.toString('hex')}$${hash.toString('hex')}`
}
export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [algorithm, n, r, p, saltHex, hashHex] = stored.split('$')
  if (algorithm !== 'scrypt' || n !== '131072' || r !== '8' || p !== '1' || !saltHex || !/^[a-f0-9]{32}$/.test(saltHex) || !hashHex || !/^[a-f0-9]{128}$/.test(hashHex)) return false
  const expected = Buffer.from(hashHex, 'hex'); const actual = await derive(password, Buffer.from(saltHex, 'hex'))
  return timingSafeEqual(expected, actual)
}
