import { requireUser } from '../../utils/security'
import { createBudget } from '../../services/budget'
export default defineEventHandler(async event => { const user = await requireUser(event); return { id: await createBudget(await readBody(event), user.id) } })
