import { requireUser } from '../../utils/security'
import { changeStock } from '../../services/stock'
export default defineEventHandler(async event => { const user = await requireUser(event); await changeStock(await readBody(event), user); return { ok: true } })
