import { z } from 'zod'
export const pageSchema = z.coerce.number().int().min(1).max(1000000).default(1)
export const pageSizeSchema = z.coerce.number().pipe(z.union([z.literal(10), z.literal(25), z.literal(50)])).default(10)
export const searchSchema = z.string().trim().max(200).default('')
export type PageResult<T> = { items: T[], total: number, page: number }
