import { z } from 'zod'
import { pageSchema, pageSizeSchema, searchSchema } from '../../../shared/pagination'
import { requireUser } from '../../utils/security'
import { listBudgets } from '../../services/budget'
import { validate } from '../../utils/validate'
const query = z.object({ page: pageSchema, pageSize: pageSizeSchema, search: searchSchema })
export default defineEventHandler(async event => { await requireUser(event); return listBudgets(validate(query, getQuery(event))) })
