import { requireUser } from '../../utils/security'
import { listBudgets } from '../../services/budget'
export default defineEventHandler(async event => { await requireUser(event); return listBudgets() })
