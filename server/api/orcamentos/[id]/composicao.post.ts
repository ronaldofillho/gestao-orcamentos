import { requireUser } from '../../../utils/security'
import { changeComposition } from '../../../services/composition'
export default defineEventHandler(async event => { const user = await requireUser(event); await changeComposition(getRouterParam(event, 'id'), await readBody(event), user.id); return { ok: true } })
