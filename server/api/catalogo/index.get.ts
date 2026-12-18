import { z } from 'zod'
import { requireUser } from '../../utils/security'
import { listCatalog } from '../../services/catalog'
import { validate } from '../../utils/validate'
const querySchema = z.object({ page: z.coerce.number().int().min(1).max(1000000).default(1), search: z.string().trim().max(200).default(''), status: z.enum(['todos', 'ativos', 'inativos']).default('todos') })
export default defineEventHandler(async event => {
  await requireUser(event)
  return listCatalog(validate(querySchema, getQuery(event)))
})
