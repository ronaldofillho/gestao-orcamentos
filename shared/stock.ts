import { z } from 'zod'
export const categorySchema = z.enum(['Automação', 'Mecânica', 'Software'])
const id = z.uuid()
const quantity = z.number().min(0.1).max(1000000).refine(v => Math.abs(v * 10 - Math.round(v * 10)) < 1e-7)
export const stockActionSchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('approver'), category: categorySchema, userId: id }).strict(),
  z.object({ action: z.enum(['initial', 'entry', 'adjustment']), itemId: id, quantity: z.number().min(0).max(1000000).refine(v => Math.abs(v * 10 - Math.round(v * 10)) < 1e-7), reason: z.string().trim().min(1).max(300) }).strict(),
  z.object({ action: z.literal('request'), itemId: id, quantity, reservationId: id.optional() }).strict(),
  z.object({ action: z.enum(['approve', 'reject']), requestId: id }).strict(),
  z.object({ action: z.literal('release'), reservationId: id }).strict(),
])
export type StockAction = z.infer<typeof stockActionSchema>
