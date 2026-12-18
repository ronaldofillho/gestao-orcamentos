import { postgres } from '../../../utils/postgres'
import { requireUser } from '../../../utils/security'
export default defineEventHandler(async event => {
  await requireUser(event)
  const result = await postgres().query('SELECT image,image_type FROM catalog_items WHERE id::text=$1', [getRouterParam(event, 'id')])
  const row = result.rows[0]
  if (!row?.image) throw createError({ statusCode: 404, statusMessage: 'Imagem não encontrada' })
  setHeader(event, 'Content-Type', row.image_type); setHeader(event, 'Cache-Control', 'private, no-store'); setHeader(event, 'X-Content-Type-Options', 'nosniff')
  return row.image
})
