import { z } from 'zod'
import { pageSchema, pageSizeSchema } from '../../../shared/pagination'
import { requireUser } from '../../utils/security'
import { listStock } from '../../services/stock'
import { validate } from '../../utils/validate'
const page = pageSchema
const schema = z.object({ items: page, requests: page, reservations: page, movements: page, itemsSize: pageSizeSchema, requestsSize: pageSizeSchema, reservationsSize: pageSizeSchema, movementsSize: pageSizeSchema, search: z.string().trim().max(200).default(''), itemId: z.uuid().optional() })
export default defineEventHandler(async event => { await requireUser(event); return listStock(validate(schema, getQuery(event))) })
