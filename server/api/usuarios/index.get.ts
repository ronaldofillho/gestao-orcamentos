import { z } from 'zod'
import { pageSchema, pageSizeSchema, searchSchema } from '../../../shared/pagination'
import { listUsers } from '../../services/users'
import { requireUser } from '../../utils/security'
import { validate } from '../../utils/validate'
const schema = z.object({ page: pageSchema, pageSize: pageSizeSchema, search: searchSchema, adminsOnly: z.enum(['true', 'false']).default('false') })
export default defineEventHandler(async event => {
  await requireUser(event, { admin: true })
  const query = validate(schema, getQuery(event))
  return listUsers({ ...query, adminsOnly: query.adminsOnly === 'true' })
})
