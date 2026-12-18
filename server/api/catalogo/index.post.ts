import { requireUser } from '../../utils/security'
import { createCatalog } from '../../services/catalog'
export default defineEventHandler(async event => {
  const user = await requireUser(event)
  return { id: await createCatalog(await readBody(event), user.id) }
})
