import { z } from 'zod'
import { postgres } from '../../../utils/postgres'
import { requireUser } from '../../../utils/security'
import { validate } from '../../../utils/validate'
const schema = z.object({ data: z.string().max(2800000).nullable() }).strict()
export default defineEventHandler(async event => {
  const user = await requireUser(event); const { data } = validate(schema, await readBody(event))
  let bytes: Buffer | null = null; let type: string | null = null
  if (data) {
    const match = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/]+={0,2})$/.exec(data)
    if (!match) throw createError({ statusCode: 400, statusMessage: 'Imagem inválida' })
    bytes = Buffer.from(match[2]!, 'base64'); type = match[1]!
    const valid = type === 'image/png' ? bytes.subarray(0,8).equals(Buffer.from('89504e470d0a1a0a','hex')) : type === 'image/jpeg' ? bytes.subarray(0,3).equals(Buffer.from('ffd8ff','hex')) : bytes.subarray(0,4).toString() === 'RIFF' && bytes.subarray(8,12).toString() === 'WEBP'
    if (!valid || bytes.length > 2 * 1024 * 1024) throw createError({ statusCode: 400, statusMessage: 'Imagem inválida ou maior que 2 MB' })
  }
  const result = await postgres().query('UPDATE catalog_items SET image=$2,image_type=$3,updated_by=$4,updated_at=CURRENT_TIMESTAMP WHERE id::text=$1', [getRouterParam(event, 'id'),bytes,type,user.id])
  if (!result.rowCount) throw createError({ statusCode: 404, statusMessage: 'Item não encontrado' })
  return { ok: true }
})
