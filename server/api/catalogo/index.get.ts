import { z } from 'zod'
import { pageSchema, pageSizeSchema, searchSchema } from '../../../shared/pagination'
import { requireUser } from '../../utils/security'
import { listCatalog } from '../../services/catalog'
import { validate } from '../../utils/validate'
const querySchema = z.object({ page: pageSchema, pageSize: pageSizeSchema, search: searchSchema, status: z.enum(['todos', 'ativos', 'inativos']).default('todos') })
export default defineEventHandler(async event => {
  await requireUser(event)
  return listCatalog(validate(querySchema, getQuery(event)))
})
