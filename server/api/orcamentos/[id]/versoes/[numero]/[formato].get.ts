import { requireUser } from '../../../../../utils/security'
import { getVersion } from '../../../../../repositories/postgres/versioning'
import { reportData } from '../../../../../reports/data'
import { createPdf } from '../../../../../reports/pdf'
import { createExcel } from '../../../../../reports/excel'
export default defineEventHandler(async event => {
  await requireUser(event)
  const id = getRouterParam(event, 'id'); const number = getRouterParam(event, 'numero'); const format = getRouterParam(event, 'formato')
  if (!id || !/^[A-Za-z0-9_-]{1,150}$/.test(id) || !number || !/^[1-9]\d{0,14}$/.test(number) || !['pdf', 'xlsx'].includes(format || '')) throw createError({ statusCode: 400, statusMessage: 'Parâmetros inválidos' })
  const snapshot = await getVersion(id, Number(number))
  if (!snapshot) throw createError({ statusCode: 404, statusMessage: 'Versão emitida não encontrada' })
  let data
  try { data = reportData(snapshot); if (String(data.number) !== number) throw new Error('Número inválido') } catch { throw createError({ statusCode: 500, statusMessage: 'Dados da versão inconsistentes' }) }
  const file = format === 'pdf' ? await createPdf(data) : await createExcel(data)
  setHeader(event, 'Content-Type', format === 'pdf' ? 'application/pdf' : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
  setHeader(event, 'Content-Disposition', `attachment; filename="${data.code}-v${data.number}.${format}"`)
  setHeader(event, 'Cache-Control', 'private, no-store')
  return file
})
