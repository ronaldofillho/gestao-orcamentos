import { randomUUID } from 'node:crypto'
import type { StockAction } from '../../../shared/stock'
import type { UserProfile } from '../../../shared/schemas'
import { inTransaction, postgres, safeInteger } from '../../utils/postgres'
const fail = (message: string): never => { throw createError({ statusCode: 400, statusMessage: message }) }
export async function listStock(pages: { items: number, requests: number, reservations: number, movements: number, itemsSize?: number, requestsSize?: number, reservationsSize?: number, movementsSize?: number, search: string, itemId?: string }) {
  const db = postgres()
  const sizes = { items: pages.itemsSize ?? 10, requests: pages.requestsSize ?? 10, reservations: pages.reservationsSize ?? 10, movements: pages.movementsSize ?? 10 }
  const [items, requests, reservations, movements, approvers, counts] = await Promise.all([
    db.query(`SELECT c.id,c.description,c.category,c.unit,c.stock_controlled AS "stockControlled", b.quantity_tenths::float8 / 10 AS physical, b.reserved_tenths::float8 / 10 AS reserved, (b.quantity_tenths-b.reserved_tenths)::float8 / 10 AS available FROM catalog_items c LEFT JOIN stock_balances b ON b.item_id=c.id WHERE c.stock_controlled AND ($2='' OR strpos(lower(c.description),lower($2))>0) ORDER BY c.description,c.id LIMIT $3 OFFSET $1`, [(pages.items - 1) * sizes.items, pages.search, sizes.items]),
    db.query(`SELECT r.id,r.item_id AS "itemId", c.description,c.category,r.quantity_tenths::float8/10 AS quantity,r.status,r.reservation_id AS "reservationId",u.name AS requester,r.requested_at AS "requestedAt",a.name AS approver,r.decided_at AS "decidedAt" FROM stock_requests r JOIN catalog_items c ON c.id=r.item_id JOIN app_users u ON u.id=r.requested_by LEFT JOIN app_users a ON a.id=r.decided_by ORDER BY r.requested_at DESC,r.id LIMIT $2 OFFSET $1`, [(pages.requests - 1) * sizes.requests, sizes.requests]),
    db.query(`SELECT r.id,r.item_id AS "itemId",c.description,b.code,r.version,r.remaining_tenths::float8/10 AS remaining FROM stock_reservations r JOIN catalog_items c ON c.id=r.item_id JOIN budgets b ON b.id=r.budget_id WHERE r.remaining_tenths>0 AND ($2::text IS NULL OR r.item_id::text=$2) ORDER BY r.created_at DESC,r.id LIMIT $3 OFFSET $1`, [(pages.reservations - 1) * sizes.reservations, pages.itemId ?? null, sizes.reservations]),
    db.query(`SELECT m.kind,m.quantity_tenths::float8/10 AS quantity,m.reason,m.created_at AS "createdAt",c.description,u.name AS actor,req.name AS requester,ap.name AS approver,r.requested_at AS "requestedAt",r.decided_at AS "decidedAt" FROM stock_movements m JOIN catalog_items c ON c.id=m.item_id JOIN app_users u ON u.id=m.actor_id LEFT JOIN stock_requests r ON r.id=m.request_id LEFT JOIN app_users req ON req.id=r.requested_by LEFT JOIN app_users ap ON ap.id=r.decided_by ORDER BY m.created_at DESC,m.id LIMIT $2 OFFSET $1`, [(pages.movements - 1) * sizes.movements, sizes.movements]),
    db.query('SELECT a.category,a.user_id AS "userId",u.name FROM stock_approvers a JOIN app_users u ON u.id=a.user_id'),
    db.query(`SELECT (SELECT count(*)::int FROM catalog_items WHERE stock_controlled AND ($1='' OR strpos(lower(description),lower($1))>0)) AS items, (SELECT count(*)::int FROM stock_requests) AS requests, (SELECT count(*)::int FROM stock_reservations WHERE remaining_tenths>0 AND ($2::text IS NULL OR item_id::text=$2)) AS reservations, (SELECT count(*)::int FROM stock_movements) AS movements`, [pages.search, pages.itemId ?? null]),
  ])
  return { items: items.rows, requests: requests.rows, reservations: reservations.rows, movements: movements.rows, approvers: approvers.rows, totals: counts.rows[0] }
}
export async function changeStock(action: StockAction, actor: UserProfile) {
  await inTransaction(async client => {
    if (action.action === 'approver') {
      const user = await client.query("SELECT 1 FROM app_users WHERE id=$1 AND role='admin' AND active=true", [action.userId])
      if (!user.rowCount) fail('Selecione um administrador ativo')
      await client.query('INSERT INTO stock_approvers(category,user_id) VALUES($1,$2) ON CONFLICT(category) DO UPDATE SET user_id=EXCLUDED.user_id', [action.category, action.userId]); return
    }
    if (action.action === 'approve' || action.action === 'reject') {
      const result = await client.query(`SELECT r.*,c.category FROM stock_requests r JOIN catalog_items c ON c.id=r.item_id WHERE r.id=$1 FOR UPDATE OF r`, [action.requestId]); const req = result.rows[0]
      if (!req || req.status !== 'pending') fail('Solicitação não encontrada ou já decidida')
      const approver = await client.query("SELECT 1 FROM stock_approvers a JOIN app_users u ON u.id=a.user_id WHERE a.category=$1 AND a.user_id=$2 AND u.active AND u.role='admin'", [req.category, actor.id])
      if (!approver.rowCount) throw createError({ statusCode: 403, statusMessage: 'Somente o responsável pelo setor pode decidir esta solicitação' })
      if (action.action === 'approve') {
        const balance = await client.query('SELECT * FROM stock_balances WHERE item_id=$1 FOR UPDATE', [req.item_id]); const b = balance.rows[0]; const qty = safeInteger(req.quantity_tenths)
        if (!b) fail('Saldo inicial não conferido')
        if (req.reservation_id) {
          const result = await client.query('SELECT * FROM stock_reservations WHERE id=$1 FOR UPDATE', [req.reservation_id]); const reservation = result.rows[0]
          if (!reservation || safeInteger(reservation.remaining_tenths) < qty) fail('Reserva insuficiente ou cancelada')
          await client.query('UPDATE stock_reservations SET remaining_tenths=remaining_tenths-$2 WHERE id=$1', [req.reservation_id, qty])
          await client.query('UPDATE stock_balances SET quantity_tenths=quantity_tenths-$2,reserved_tenths=reserved_tenths-$2 WHERE item_id=$1', [req.item_id, qty])
        } else {
          if (safeInteger(b.quantity_tenths)-safeInteger(b.reserved_tenths)<qty) fail('Saldo disponível insuficiente')
          await client.query('UPDATE stock_balances SET quantity_tenths=quantity_tenths-$2 WHERE item_id=$1', [req.item_id, qty])
        }
        await client.query("INSERT INTO stock_movements(id,item_id,kind,quantity_tenths,actor_id,request_id,reservation_id) VALUES($1,$2,'withdrawal',$3,$4,$5,$6)", [randomUUID(), req.item_id, qty, actor.id, req.id, req.reservation_id])
      }
      await client.query('UPDATE stock_requests SET status=$2,decided_by=$3,decided_at=CURRENT_TIMESTAMP WHERE id=$1', [req.id, action.action === 'approve' ? 'approved' : 'rejected', actor.id]); return
    }
    if (action.action === 'release') {
      const found = await client.query('SELECT item_id FROM stock_reservations WHERE id=$1', [action.reservationId]); if (!found.rowCount) fail('Reserva não encontrada')
      await client.query('SELECT item_id FROM stock_balances WHERE item_id=$1 FOR UPDATE', [found.rows[0].item_id])
      const res = await client.query('SELECT * FROM stock_reservations WHERE id=$1 FOR UPDATE', [action.reservationId]); const row = res.rows[0]; const qty = safeInteger(row.remaining_tenths)
      if (!qty) fail('Reserva já encerrada')
      await client.query('UPDATE stock_reservations SET remaining_tenths=0 WHERE id=$1', [row.id])
      await client.query('UPDATE stock_balances SET reserved_tenths=reserved_tenths-$2 WHERE item_id=$1', [row.item_id,qty])
      await client.query("INSERT INTO stock_movements(id,item_id,kind,quantity_tenths,actor_id,reservation_id) VALUES($1,$2,'release',$3,$4,$5)", [randomUUID(),row.item_id,qty,actor.id,row.id]); return
    }
    if (!('itemId' in action)) return
    const items = await client.query('SELECT * FROM catalog_items WHERE id=$1 FOR UPDATE', [action.itemId]); const item = items.rows[0]
    if (!item || !item.stock_controlled || !item.unit || !item.category) fail('Item sem controle de estoque ou classificação')
    const qty = Math.round(action.quantity * 10)
    if (item.unit === 'peça' && qty % 10 !== 0) fail('Peças exigem quantidade inteira')
    const found = await client.query('SELECT * FROM stock_balances WHERE item_id=$1 FOR UPDATE', [action.itemId]); const balance = found.rows[0]
    if (action.action === 'request') {
      if (!balance || qty <= 0) fail('Saldo inicial não conferido')
      if (action.reservationId) {
        const res = await client.query('SELECT remaining_tenths FROM stock_reservations WHERE id=$1 AND item_id=$2 FOR UPDATE', [action.reservationId,action.itemId])
        if (!res.rowCount || safeInteger(res.rows[0].remaining_tenths)<qty) fail('Reserva insuficiente')
      } else if (safeInteger(balance.quantity_tenths)-safeInteger(balance.reserved_tenths)<qty) fail('Saldo disponível insuficiente')
      await client.query('INSERT INTO stock_requests(id,item_id,reservation_id,quantity_tenths,requested_by) VALUES($1,$2,$3,$4,$5)', [randomUUID(),action.itemId,action.reservationId ?? null,qty,actor.id]); return
    }
    if (action.action === 'initial') {
      if (balance) fail('Saldo inicial já registrado')
      await client.query('INSERT INTO stock_balances(item_id,quantity_tenths) VALUES($1,$2)', [action.itemId,qty])
    } else {
      if (!balance) fail('Saldo inicial não conferido')
      if (action.action === 'entry' && qty === 0) fail('Quantidade deve ser positiva')
      const next = action.action === 'entry' ? safeInteger(balance.quantity_tenths)+qty : qty
      if (next < safeInteger(balance.reserved_tenths)) fail('Saldo não pode ser inferior às reservas')
      await client.query('UPDATE stock_balances SET quantity_tenths=$2 WHERE item_id=$1', [action.itemId,next])
    }
    await client.query('INSERT INTO stock_movements(id,item_id,kind,quantity_tenths,reason,actor_id) VALUES($1,$2,$3,$4,$5,$6)', [randomUUID(),action.itemId,action.action,qty,action.reason,actor.id])
  })
}
