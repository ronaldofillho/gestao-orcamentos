import { createHash } from 'node:crypto'
import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import pg from 'pg'

const connectionString = process.env.DATABASE_URL
if (!connectionString) throw new Error('DATABASE_URL não configurada')
const client = new pg.Client({ connectionString })
await client.connect()
try {
  await client.query('SELECT pg_advisory_lock($1)', [714020261])
  await client.query('CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY, checksum text NOT NULL, applied_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP)')
  const dir = join(process.cwd(), 'database', 'migrations')
  const files = (await readdir(dir)).filter(name => /^\d+_[a-z0-9_]+\.sql$/.test(name)).sort()
  for (const name of files) {
    const sql = await readFile(join(dir, name), 'utf8')
    const checksum = createHash('sha256').update(sql).digest('hex')
    const previous = await client.query('SELECT checksum FROM schema_migrations WHERE name=$1', [name])
    if (previous.rowCount) {
      if (previous.rows[0].checksum !== checksum) throw new Error(`Migração já aplicada foi alterada: ${name}`)
      continue
    }
    await client.query('BEGIN')
    try { await client.query(sql); await client.query('INSERT INTO schema_migrations (name, checksum) VALUES ($1,$2)', [name, checksum]); await client.query('COMMIT') } catch (error) { await client.query('ROLLBACK'); throw error }
    process.stdout.write(`Migração aplicada: ${name}\n`)
  }
} finally { await client.end() }
