import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { randomUUID } from 'node:crypto'
import { postgres } from '../server/utils/postgres'
import { listBudgets } from '../server/repositories/postgres/budget'
import { listCatalog } from '../server/repositories/postgres/catalog'
import { listUsers } from '../server/repositories/postgres/users'
const marker = `paginacao-${randomUUID()}`
let ready = false
describe.skipIf(process.env.RUN_POSTGRES_TESTS !== '1')('paginação no PostgreSQL isolado', () => {
  beforeAll(async () => {
    const url = new URL(process.env.DATABASE_URL || '')
    if (url.protocol !== 'postgresql:' || url.hostname !== '127.0.0.1' || url.port !== '54329' || url.pathname !== '/gestao_testes') throw new Error('Use apenas o banco local gestao_testes na porta 54329')
    ready = true
    const db = postgres()
    await db.query(`INSERT INTO budgets(id,code,identification,project,responsible,status,created_at,created_by,updated_by) SELECT gen_random_uuid(),$1 || '-' || n,$1 || ' ' || n,'Projeto','Teste','RASCUNHO',CURRENT_TIMESTAMP - n * interval '1 minute',$1,$1 FROM generate_series(1, 511) n`, [marker])
    await db.query(`INSERT INTO catalog_items(id,description,manufacturer,model,price_cents,created_by,updated_by,category,unit) SELECT gen_random_uuid(),$1 || ' ' || n,'','',100,$1,$1,'Mecânica','peça' FROM generate_series(1, 55) n`, [marker])
    await db.query(`INSERT INTO app_users(id,name,email,password_hash,role,created_by,updated_by) SELECT gen_random_uuid(),$1 || ' ' || n,$1 || '-' || n || '@example.test','test-only','user',$1,$1 FROM generate_series(1, 55) n`, [marker])
  }, 30000)
  afterAll(async () => {
    if (!ready) return
    const db = postgres()
    await db.query('DELETE FROM budgets WHERE created_by=$1', [marker])
    await db.query('DELETE FROM catalog_items WHERE created_by=$1', [marker])
    await db.query('DELETE FROM app_users WHERE created_by=$1', [marker])
    await db.end()
  })
  it('consulta páginas completas e pesquisa registros além dos primeiros 500', async () => {
    const first = await listBudgets({ page: 1, pageSize: 10, search: marker }); expect(first.total).toBe(511); expect(first.items).toHaveLength(10)
    const last = await listBudgets({ page: 52, pageSize: 10, search: marker }); expect(last.items).toHaveLength(1)
    const old = await listBudgets({ page: 1, pageSize: 10, search: `${marker} 511` }); expect(old.total).toBe(1)
    const catalog = await listCatalog({ page: 2, pageSize: 25, search: marker, status: 'todos' }); expect(catalog.total).toBe(55); expect(catalog.items).toHaveLength(25)
    const users = await listUsers({ page: 2, pageSize: 50, search: marker, adminsOnly: false }); expect(users.total).toBe(55); expect(users.items).toHaveLength(5)
  }, 30000)
})
