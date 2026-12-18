import { postgres } from '../../utils/postgres'
export async function listUsers(options: { page: number, pageSize: number, search: string, adminsOnly: boolean }) {
  const db = postgres()
  const filter = `WHERE ($1 = '' OR strpos(lower(name),lower($1)) > 0 OR strpos(lower(email),lower($1)) > 0) AND (NOT $2::boolean OR (role='admin' AND active))`
  const count = await db.query(`SELECT count(*)::int AS total FROM app_users ${filter}`, [options.search, options.adminsOnly])
  const result = await db.query(`SELECT id,name,email,role,active,must_change_password AS "mustChangePassword" FROM app_users ${filter} ORDER BY name,id LIMIT $3 OFFSET $4`, [options.search, options.adminsOnly, options.pageSize, (options.page - 1) * options.pageSize])
  return { items: result.rows, total: count.rows[0].total, page: options.page }
}
