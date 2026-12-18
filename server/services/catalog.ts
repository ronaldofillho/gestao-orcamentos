import { catalogSchema } from '../../shared/schemas'
import { validate } from '../utils/validate'
import * as repository from '../repositories/postgres/catalog'
export const listCatalog = repository.listCatalog
export async function createCatalog(body: unknown, actorId: string) {
  return repository.createCatalogItem(validate(catalogSchema, body), actorId)
}
export async function updateCatalog(id: string | undefined, body: unknown, actorId: string) {
  if (!id || id.includes('/')) throw createError({ statusCode: 400, statusMessage: 'Identificador inválido' })
  if (!await repository.updateCatalogItem(id, validate(catalogSchema, body), actorId)) throw createError({ statusCode: 404, statusMessage: 'Item não encontrado' })
}
