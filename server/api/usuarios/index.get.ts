import { postgres } from '../../utils/postgres'
import { requireUser } from '../../utils/security'
export default defineEventHandler(async event => {
  await requireUser(event, { admin: true })
  const result = await postgres().query('SELECT id,name,email,role,active,must_change_password AS "mustChangePassword" FROM app_users ORDER BY name LIMIT 500')
  return result.rows
})
