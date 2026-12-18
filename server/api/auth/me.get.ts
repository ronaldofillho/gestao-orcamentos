import { requireUser } from '../../utils/security'
export default defineEventHandler(event => requireUser(event, { allowPasswordChange: true }))
