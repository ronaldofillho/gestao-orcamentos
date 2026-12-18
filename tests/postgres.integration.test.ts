import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { randomUUID } from 'node:crypto'
import { postgres } from '../server/utils/postgres'
import * as catalog from '../server/repositories/postgres/catalog'
import * as budget from '../server/repositories/postgres/budget'
import * as composition from '../server/repositories/postgres/composition'
import * as versions from '../server/repositories/postgres/versioning'
const enabled = process.env.RUN_POSTGRES_TESTS === '1'
describe.skipIf(!enabled)('persistência PostgreSQL de teste', () => {
  const actor = `teste-${randomUUID()}`
  let itemId = ''; let budgetId = ''
  beforeAll(() => {
    const raw = process.env.DATABASE_URL
    if (!raw) throw new Error('DATABASE_URL ausente')
    const url = new URL(raw)
    if (url.protocol !== 'postgresql:' || url.hostname !== '127.0.0.1' || url.port !== '54329' || url.pathname !== '/gestao_testes') throw new Error('Use apenas o banco local gestao_testes na porta 54329')
  })
  afterAll(async () => {
    if (budgetId) { await postgres().query('DELETE FROM budget_versions WHERE budget_id=$1', [budgetId]); await postgres().query('DELETE FROM budgets WHERE id=$1', [budgetId]) }
    if (itemId) await postgres().query('DELETE FROM catalog_items WHERE id=$1', [itemId])
    await postgres().end()
  })
  it('persiste composição, concorrência, emissão e histórico', async () => {
    const item = { category: 'Automação' as const, unit: 'peça' as const, stockControlled: false, description: 'Item de teste', manufacturer: '', model: '', priceCents: 125, active: true }
    itemId = await catalog.createCatalogItem(item, actor)
    budgetId = await budget.createBudget({ identification: actor, project: 'Projeto', responsible: 'Responsável' }, actor)
    const action = { action: 'add' as const, revision: 1, itemId, quantity: 2 }
    expect((await Promise.all([composition.applyComposition(budgetId, action, actor), composition.applyComposition(budgetId, action, actor)])).sort()).toEqual(['conflict', 'ok'])
    expect(await versions.transition(budgetId, 2, actor, 'issue')).toBe('ok')
    expect(await budget.updateBudget(budgetId, { identification: 'Novo', project: 'P', responsible: 'R' }, 3, actor)).toBe('conflict')
    expect(await catalog.updateCatalogItem(itemId, { ...item, priceCents: 250 }, actor)).toBe(true)
    expect(await versions.transition(budgetId, 3, actor, 'new')).toBe('ok')
    const draft = await budget.getBudget(budgetId)
    expect((draft?.lines as { priceCents: number }[])[0]?.priceCents).toBe(250)
    expect((await versions.getVersion(budgetId, 1)).lines[0].priceCents).toBe(125)
    expect(await catalog.updateCatalogItem(itemId, { ...item, active: false }, actor)).toBe(true)
    expect(await versions.transition(budgetId, 4, actor, 'issue')).toBe('inactive')
  }, 30000)
})
