export default defineEventHandler(event => {
  if (!event.path.startsWith('/api/') || ['GET', 'HEAD', 'OPTIONS'].includes(event.method)) return
  const expected = process.env.APP_ORIGIN
  if (!expected) throw createError({ statusCode: 503, statusMessage: 'Origem da aplicação não configurada' })
  const origin = getHeader(event, 'origin')
  if (!origin || origin !== expected) throw createError({ statusCode: 403, statusMessage: 'Origem não autorizada' })
})
