import { randomUUID } from 'node:crypto'
import type { CatalogInput } from '../../../shared/schemas'
import { postgres, safeInteger } from '../../utils/postgres'
export async function listCatalog(options: { page: number, search: string, status: 'todos' | 'ativos' | 'inativos', pageSize?: number }) {
  const size = options.pageSize ?? 10
  const offset = (options.page - 1) * size
  const filter = `WHERE ($1 = '' OR strpos(lower(c.description), lower($1)) > 0 OR strpos(lower(c.manufacturer), lower($1)) > 0 OR strpos(lower(c.model), lower($1)) > 0) AND ($2 = 'todos' OR c.active = ($2 = 'ativos'))`
  const db = postgres()
  const count = await db.query(`SELECT count(*)::int AS total FROM catalog_items c ${filter}`, [options.search, options.status])
  const { rows } = await db.query(`SELECT c.id, c.description, c.manufacturer, c.model, c.price_cents AS "priceCents", c.active, c.category, c.unit, c.stock_controlled AS "stockControlled", (c.image IS NOT NULL) AS "hasImage", c.created_at AS "createdAt", c.updated_at AS "updatedAt", c.created_by AS "createdBy", c.updated_by AS "updatedBy", (b.quantity_tenths-b.reserved_tenths)::float8 / 10 AS available FROM catalog_items c LEFT JOIN stock_balances b ON b.item_id=c.id ${filter} ORDER BY c.description,c.id LIMIT $4 OFFSET $3`, [options.search, options.status, offset, size])
  return { items: rows.map(row => ({ ...row, priceCents: safeInteger(row.priceCents) })), total: count.rows[0].total, page: options.page }
}
export async function createCatalogItem(data: CatalogInput, actorId: string) {
  const id = randomUUID()
  await postgres().query('INSERT INTO catalog_items (id, description, manufacturer, model, price_cents, active, created_by, updated_by, category, unit, stock_controlled) VALUES ($1,$2,$3,$4,$5,$6,$7,$7,$8,$9,$10)', [id, data.description, data.manufacturer, data.model, data.priceCents, data.active, actorId, data.category ?? null, data.unit ?? null, data.stockControlled ?? false])
  return id
}
export async function updateCatalogItem(id: string, data: CatalogInput, actorId: string) {
  const result = await postgres().query('UPDATE catalog_items SET description=$2, manufacturer=$3, model=$4, price_cents=$5, active=$6, updated_at=CURRENT_TIMESTAMP, updated_by=$7, category=$8, unit=$9, stock_controlled=$10 WHERE id::text=$1 AND (unit IS NOT DISTINCT FROM $9 OR NOT EXISTS (SELECT 1 FROM stock_balances WHERE item_id=catalog_items.id)) AND (stock_controlled=$10 OR NOT EXISTS (SELECT 1 FROM stock_balances WHERE item_id=catalog_items.id))', [id, data.description, data.manufacturer, data.model, data.priceCents, data.active, actorId, data.category ?? null, data.unit ?? null, data.stockControlled ?? false])
  return result.rowCount === 1
}
