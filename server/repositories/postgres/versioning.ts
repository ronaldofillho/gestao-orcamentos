import { randomUUID } from 'node:crypto'
import type { BudgetLine } from '../../../shared/composition'
import { calculateTotals } from '../../../shared/composition'
import { validateIssue } from '../../../shared/versioning'
import { inTransaction, postgres, safeInteger } from '../../utils/postgres'
export async function listVersions(id: string) {
  const db = postgres(); const found = await db.query('SELECT 1 FROM budgets WHERE id::text=$1', [id])
  if (!found.rowCount) return null
  const result = await db.query('SELECT snapshot FROM budget_versions WHERE budget_id::text=$1 ORDER BY number DESC', [id])
  return result.rows.map(row => row.snapshot)
}
export async function getVersion(id: string, number: number) {
  const result = await postgres().query('SELECT snapshot FROM budget_versions WHERE budget_id::text=$1 AND number=$2', [id, number])
  return result.rows[0]?.snapshot ?? null
}
export async function transition(id: string, revision: number, actor: string, action: 'issue' | 'new', reserve = false) {
  return inTransaction(async client => {
    const result = await client.query('SELECT * FROM budgets WHERE id::text=$1 FOR UPDATE', [id]); const data = result.rows[0]
    if (!data) return 'missing' as const
    if (safeInteger(data.revision) !== revision || (action === 'issue' ? data.status !== 'RASCUNHO' : data.status !== 'EMITIDO')) return 'conflict' as const
    const number = safeInteger(data.current_version)
    if (number < 1 || number >= Number.MAX_SAFE_INTEGER) return 'invalid' as const
    if (action === 'issue') {
      const lines: BudgetLine[] = data.lines
      let totals
      try { totals = validateIssue({ code: data.code, identification: data.identification, project: data.project, responsible: data.responsible, lines, additionalCents: safeInteger(data.additional_cents) }) } catch { return 'invalid' as const }
      const items = await client.query('SELECT id::text, active FROM catalog_items WHERE id::text = ANY($1::text[]) ORDER BY id FOR UPDATE', [lines.map(line => line.itemId)])
      if (lines.some(line => line.requiresReview || !items.rows.some(item => item.id === line.itemId && item.active))) return 'inactive' as const
      if (reserve) {
        const amounts = new Map<string, number>()
        for (const line of lines) amounts.set(line.itemId, (amounts.get(line.itemId) ?? 0) + Math.round(line.quantity * 10))
        const records = await client.query(`SELECT id::text, description, category, unit, stock_controlled FROM catalog_items WHERE id::text=ANY($1::text[]) ORDER BY id FOR UPDATE`, [[...amounts.keys()]])
        const problems: string[] = []
        for (const item of records.rows) {
          if (!item.stock_controlled) continue
          const b = await client.query('SELECT * FROM stock_balances WHERE item_id=$1 FOR UPDATE', [item.id])
          const qty = amounts.get(item.id)!
          if (!item.category || !item.unit || !b.rowCount) problems.push(`${item.description}: falta classificação ou conferência inicial`)
          else if (item.unit === 'peça' && qty % 10 !== 0) problems.push(`${item.description}: peças exigem quantidade inteira`)
          else if (safeInteger(b.rows[0].quantity_tenths)-safeInteger(b.rows[0].reserved_tenths)<qty) problems.push(`${item.description}: saldo insuficiente`)
        }
        if (problems.length) return { message: problems.join('; ') }
        for (const item of records.rows) {
          if (!item.stock_controlled) continue
          const qty = amounts.get(item.id)!; const reservationId = randomUUID()
          await client.query('UPDATE stock_balances SET reserved_tenths=reserved_tenths+$2 WHERE item_id=$1', [item.id,qty])
          await client.query('INSERT INTO stock_reservations(id,item_id,budget_id,version,remaining_tenths,created_by) VALUES($1,$2,$3,$4,$5,$6)', [reservationId,item.id,data.id,number,qty,actor])
          await client.query("INSERT INTO stock_movements(id,item_id,kind,quantity_tenths,actor_id,reservation_id) VALUES($1,$2,'reservation',$3,$4,$5)", [randomUUID(),item.id,qty,actor,reservationId])
        }
      }
      const issuedAt = new Date().toISOString()
      const snapshot = { number, code: data.code, identification: data.identification, project: data.project, responsible: data.responsible, lines, ...totals, issuedAt, issuedBy: actor, createdAt: data.created_at.toISOString(), createdBy: data.created_by }
      await client.query('INSERT INTO budget_versions (budget_id,number,snapshot,issued_at,issued_by) VALUES ($1,$2,$3::jsonb,$4,$5)', [data.id, number, JSON.stringify(snapshot), issuedAt, actor])
      await client.query("UPDATE budgets SET status='EMITIDO', subtotal_cents=$2, additional_cents=$3, total_cents=$4, issued_at=$5, issued_by=$6, revision=revision+1, updated_at=$5, updated_by=$6 WHERE id=$1", [data.id, totals.subtotalCents, totals.additionalCents, totals.totalCents, issuedAt, actor])
    } else {
      const versions = await client.query('SELECT snapshot FROM budget_versions WHERE budget_id=$1 AND number=$2', [data.id, number]); const previous = versions.rows[0]?.snapshot
      if (!previous) return 'invalid' as const
      const oldLines: BudgetLine[] = previous.lines
      const items = await client.query('SELECT id::text, description, manufacturer, model, price_cents, active, unit FROM catalog_items WHERE id::text=ANY($1::text[]) FOR SHARE', [oldLines.map(line => line.itemId)])
      const lines = oldLines.map(line => { const item = items.rows.find(row => row.id === line.itemId); return item?.active ? { ...line, description: item.description, manufacturer: item.manufacturer, model: item.model, priceCents: safeInteger(item.price_cents), unit: item.unit || undefined, requiresReview: false } : { ...line, requiresReview: true } })
      let totals
      try { totals = calculateTotals(lines, previous.additionalCents) } catch { return 'invalid' as const }
      await client.query("UPDATE budgets SET identification=$2, project=$3, responsible=$4, lines=$5::jsonb, subtotal_cents=$6, additional_cents=$7, total_cents=$8, current_version=current_version+1, status='RASCUNHO', revision=revision+1, updated_at=CURRENT_TIMESTAMP, updated_by=$9 WHERE id=$1", [data.id, previous.identification, previous.project, previous.responsible, JSON.stringify(lines), totals.subtotalCents, totals.additionalCents, totals.totalCents, actor])
    }
    return 'ok' as const
  })
}
