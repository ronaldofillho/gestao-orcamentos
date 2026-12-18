import { requireUser } from '../../../utils/security'
import { transition } from '../../../services/versioning'
export default defineEventHandler(async event => { const user = await requireUser(event); await transition(getRouterParam(event, 'id'), await readBody(event), user.id, 'issue'); return { ok: true } })
