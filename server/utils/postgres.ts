import pg from 'pg'
const { Pool } = pg
let pool: pg.Pool | undefined
export function postgres(): pg.Pool {
  if (!pool) {
    const connectionString = process.env.DATABASE_URL
    if (!connectionString) throw new Error('DATABASE_URL não configurada')
    pool = new Pool({ connectionString, max: 10, idleTimeoutMillis: 30000 })
  }
  return pool
}
export async function inTransaction<T>(work: (client: pg.PoolClient) => Promise<T>): Promise<T> {
  const client = await postgres().connect()
  try { await client.query('BEGIN'); const result = await work(client); await client.query('COMMIT'); return result } catch (error) { await client.query('ROLLBACK'); throw error } finally { client.release() }
}
export function safeInteger(value: unknown): number {
  if (typeof value !== 'number' && (typeof value !== 'string' || !/^-?\d+$/.test(value))) throw new Error('Número inválido')
  const number = Number(value)
  if (!Number.isSafeInteger(number)) throw new Error('Número fora dos limites permitidos')
  return number
}
