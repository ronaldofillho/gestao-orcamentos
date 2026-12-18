import { requireUser } from '../../../utils/security'
import { listVersions } from '../../../services/versioning'
export default defineEventHandler(async event => { await requireUser(event); return listVersions(getRouterParam(event, 'id')) })
