import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { randomUUID } from 'node:crypto'
import { createError } from 'h3'
import { postgres } from '../server/utils/postgres'
import * as catalog from '../server/repositories/postgres/catalog'
import * as budget from '../server/repositories/postgres/budget'
import * as composition from '../server/repositories/postgres/composition'
import * as versions from '../server/repositories/postgres/versioning'
import { changeStock, listStock } from '../server/repositories/postgres/stock'
import type { UserProfile } from '../shared/schemas'
const enabled = process.env.RUN_POSTGRES_TESTS === '1'
describe.skipIf(!enabled)('estoque transacional em PostgreSQL isolado', () => {
  const admin: UserProfile = { id: randomUUID(), name: 'Aprovador de teste', email: `${randomUUID()}@example.test`, role: 'admin', active: true, mustChangePassword: false }
  const requester: UserProfile = { id: randomUUID(), name: 'Solicitante de teste', email: `${randomUUID()}@example.test`, role: 'user', active: true, mustChangePassword: false }
  const itemIds: string[] = []; const budgetIds: string[] = []; let previousApprover: string | null = null; let initialized = false
  beforeAll(async () => {
    const raw = process.env.DATABASE_URL
    if (!raw) throw new Error('DATABASE_URL ausente')
    const url = new URL(raw)
    if (url.protocol !== 'postgresql:' || url.hostname !== '127.0.0.1' || url.port !== '54329' || url.pathname !== '/gestao_testes') throw new Error('Use apenas o banco local gestao_testes na porta 54329')
    vi.stubGlobal('createError', createError)
    const db = postgres(); const previous = await db.query("SELECT user_id FROM stock_approvers WHERE category='Automação'"); previousApprover = previous.rows[0]?.user_id ?? null; initialized = true
    for (const u of [admin, requester]) await db.query('INSERT INTO app_users(id,name,email,password_hash,role,active,must_change_password,created_by,updated_by) VALUES($1::uuid,$2,$3,$4,$5,true,false,$1::uuid::text,$1::uuid::text)', [u.id,u.name,u.email,'test-only',u.role])
    await changeStock({ action: 'approver', category: 'Automação', userId: admin.id }, admin)
  })
  afterAll(async () => {
    if (!initialized) return
    const db = postgres()
    await db.query('DELETE FROM stock_movements WHERE item_id=ANY($1::uuid[])', [itemIds])
    await db.query('DELETE FROM stock_requests WHERE item_id=ANY($1::uuid[])', [itemIds])
    await db.query('DELETE FROM stock_reservations WHERE item_id=ANY($1::uuid[])', [itemIds])
    await db.query('DELETE FROM stock_balances WHERE item_id=ANY($1::uuid[])', [itemIds])
    await db.query('DELETE FROM budget_versions WHERE budget_id=ANY($1::uuid[])', [budgetIds])
    await db.query('DELETE FROM budgets WHERE id=ANY($1::uuid[])', [budgetIds])
    await db.query('DELETE FROM catalog_items WHERE id=ANY($1::uuid[])', [itemIds])
    if (previousApprover) await db.query("UPDATE stock_approvers SET user_id=$1 WHERE category='Automação'", [previousApprover])
    else await db.query("DELETE FROM stock_approvers WHERE category='Automação' AND user_id=$1", [admin.id])
    await db.query('DELETE FROM app_users WHERE id=ANY($1::uuid[])', [[admin.id,requester.id]])
    await db.end(); vi.unstubAllGlobals()
  })
  it('reserva concorrentemente, exige aprovação do setor e registra baixa parcial', async () => {
    const itemId = await catalog.createCatalogItem({ description: 'Cabo de teste', manufacturer: '', model: '', priceCents: 101, active: true, category: 'Automação', unit: 'metro', stockControlled: true }, admin.id); itemIds.push(itemId)
    await changeStock({ action:'initial', itemId, quantity: 3, reason: 'Conferência' }, admin)
    const catalogPage = await catalog.listCatalog({ page: 1, search: 'Cabo de teste', status: 'ativos' }); expect(catalogPage.items.some(item => item.id === itemId)).toBe(true)
    const stockPage = await listStock({ items: 1, requests: 1, reservations: 1, movements: 1, search: 'Cabo de teste' }); expect(stockPage.items.some(item => item.id === itemId)).toBe(true)
    for (let i = 0; i < 2; i++) {
      const id = await budget.createBudget({ identification: 'Teste estoque', project: 'Projeto', responsible: 'Responsável' }, admin.id); budgetIds.push(id)
      expect(await composition.applyComposition(id, { action:'add', revision:1, itemId, quantity: 2 }, admin.id)).toBe('ok')
    }
    const outcomes = await Promise.all(budgetIds.map(id => versions.transition(id, 2, admin.id, 'issue', true)))
    expect(outcomes.filter(o => o === 'ok')).toHaveLength(1)
    expect(outcomes.filter(o => typeof o === 'object')).toHaveLength(1)
    const db = postgres(); const balance = await db.query('SELECT * FROM stock_balances WHERE item_id=$1', [itemId]); expect(Number(balance.rows[0].reserved_tenths)).toBe(20)
    const res = await db.query('SELECT id FROM stock_reservations WHERE item_id=$1', [itemId]); const reservationId = res.rows[0].id
    await changeStock({ action:'request', itemId, quantity: 1.5, reservationId }, requester)
    const requests = await db.query('SELECT id FROM stock_requests WHERE item_id=$1', [itemId]); const requestId = requests.rows[0].id
    await expect(changeStock({ action:'approve', requestId }, requester)).rejects.toMatchObject({ statusCode: 403 })
    expect(Number((await db.query('SELECT quantity_tenths FROM stock_balances WHERE item_id=$1', [itemId])).rows[0].quantity_tenths)).toBe(30)
    await changeStock({ action:'approve', requestId }, admin)
    const after = (await db.query('SELECT * FROM stock_balances WHERE item_id=$1', [itemId])).rows[0]
    expect(Number(after.quantity_tenths)).toBe(15); expect(Number(after.reserved_tenths)).toBe(5)
    const audit = await db.query('SELECT requested_by, decided_by, requested_at, decided_at FROM stock_requests WHERE id=$1', [requestId]); expect(audit.rows[0]).toMatchObject({ requested_by: requester.id, decided_by: admin.id }); expect(audit.rows[0].requested_at).toBeTruthy(); expect(audit.rows[0].decided_at).toBeTruthy()
    await changeStock({ action:'release', reservationId }, admin)
    expect(Number((await db.query('SELECT reserved_tenths FROM stock_balances WHERE item_id=$1', [itemId])).rows[0].reserved_tenths)).toBe(0)
  }, 30000)
})
