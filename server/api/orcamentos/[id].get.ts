import { requireUser } from '../../utils/security'
import { getBudget } from '../../services/composition'
export default defineEventHandler(async event => { await requireUser(event); return getBudget(getRouterParam(event, 'id')) })
