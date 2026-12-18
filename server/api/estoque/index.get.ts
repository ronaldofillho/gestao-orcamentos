import { z } from 'zod'
import { requireUser } from '../../utils/security'
import { listStock } from '../../services/stock'
import { validate } from '../../utils/validate'
const page = z.coerce.number().int().min(1).max(1000000).default(1)
const schema = z.object({ items: page, requests: page, reservations: page, movements: page, search: z.string().trim().max(200).default(''), itemId: z.uuid().optional() })
export default defineEventHandler(async event => { await requireUser(event); return listStock(validate(schema, getQuery(event))) })
