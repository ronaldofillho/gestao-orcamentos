import { randomUUID } from 'node:crypto'
import type { BudgetInput } from '../../../shared/budget'
import { budgetCode } from '../../../shared/budget'
import { inTransaction, postgres, safeInteger } from '../../utils/postgres'
const fields = `id, code, identification, project, responsible, status, current_version AS "currentVersion", revision, lines, subtotal_cents AS "subtotalCents", additional_cents AS "additionalCents", total_cents AS "totalCents", created_at AS "createdAt", updated_at AS "updatedAt", created_by AS "createdBy", updated_by AS "updatedBy", issued_at AS "issuedAt", issued_by AS "issuedBy"`
export function normalizeBudget(row: Record<string, unknown>): Record<string, unknown> & { currentVersion: number, revision: number, subtotalCents: number, additionalCents: number, totalCents: number } {
  return { ...row, currentVersion: safeInteger(row.currentVersion), revision: safeInteger(row.revision), subtotalCents: safeInteger(row.subtotalCents), additionalCents: safeInteger(row.additionalCents), totalCents: safeInteger(row.totalCents) }
}
export async function listBudgets(options: { page: number, pageSize: number, search: string }) {
  const db = postgres()
  const filter = `WHERE ($1 = '' OR strpos(lower(code),lower($1)) > 0 OR strpos(lower(identification),lower($1)) > 0 OR strpos(lower(project),lower($1)) > 0 OR strpos(lower(responsible),lower($1)) > 0)`
  const count = await db.query(`SELECT count(*)::int AS total FROM budgets ${filter}`, [options.search])
  const { rows } = await db.query(`SELECT ${fields} FROM budgets ${filter} ORDER BY created_at DESC, id DESC LIMIT $2 OFFSET $3`, [options.search, options.pageSize, (options.page - 1) * options.pageSize])
  return { items: rows.map(normalizeBudget), total: count.rows[0].total, page: options.page }
}
export async function getBudget(id: string) {
  const { rows } = await postgres().query(`SELECT ${fields} FROM budgets WHERE id::text=$1`, [id])
  return rows[0] ? normalizeBudget(rows[0]) : null
}
export async function createBudget(data: BudgetInput, actor: string) {
  return inTransaction(async client => {
    const id = randomUUID(); const year = new Date().getUTCFullYear()
    const count = await client.query('INSERT INTO budget_counters (year, sequence) VALUES ($1,1) ON CONFLICT (year) DO UPDATE SET sequence=budget_counters.sequence+1 RETURNING sequence', [year])
    const code = budgetCode(year, safeInteger(count.rows[0].sequence))
    await client.query("INSERT INTO budgets (id,code,identification,project,responsible,status,created_by,updated_by) VALUES ($1,$2,$3,$4,$5,'RASCUNHO',$6,$6)", [id, code, data.identification, data.project, data.responsible, actor])
    return id
  })
}
export async function updateBudget(id: string, data: BudgetInput, revision: number, actor: string) {
  return inTransaction(async client => {
    const result = await client.query('SELECT status, revision FROM budgets WHERE id::text=$1 FOR UPDATE', [id])
    if (!result.rows.length) return 'missing' as const
    if (result.rows[0].status !== 'RASCUNHO' || safeInteger(result.rows[0].revision) !== revision || revision >= Number.MAX_SAFE_INTEGER) return 'conflict' as const
    await client.query('UPDATE budgets SET identification=$2, project=$3, responsible=$4, revision=revision+1, updated_at=CURRENT_TIMESTAMP, updated_by=$5 WHERE id::text=$1', [id, data.identification, data.project, data.responsible, actor])
    return 'ok' as const
  })
}
