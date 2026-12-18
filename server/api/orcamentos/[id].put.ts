import { requireUser } from '../../utils/security'
import { updateBudget } from '../../services/budget'
export default defineEventHandler(async event => { const user = await requireUser(event); await updateBudget(getRouterParam(event, 'id'), await readBody(event), user.id); return { ok: true } })
