import { requireUser } from '../../utils/security'
import { updateCatalog } from '../../services/catalog'
export default defineEventHandler(async event => {
  const user = await requireUser(event)
  await updateCatalog(getRouterParam(event, 'id'), await readBody(event), user.id)
  return { ok: true }
})
