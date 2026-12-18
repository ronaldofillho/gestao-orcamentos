import { z } from 'zod'
import { calculateTotals } from '../../shared/composition'
const lineSchema = z.object({ id: z.string(), itemId: z.string(), description: z.string(), manufacturer: z.string(), model: z.string(), quantity: z.number().positive(), priceCents: z.number().int().nonnegative() }).passthrough()
const versionSchema = z.object({ number: z.number().int().positive(), code: z.string().regex(/^ORC-\d{4}-\d{4,}$/), identification: z.string().min(1), project: z.string().min(1), responsible: z.string().min(1), issuedAt: z.iso.datetime(), lines: z.array(lineSchema).min(1).max(100), subtotalCents: z.number().int().nonnegative(), additionalCents: z.number().int().nonnegative(), totalCents: z.number().int().nonnegative() }).passthrough()
export type ReportData = z.infer<typeof versionSchema>
export function reportData(value: unknown): ReportData {
  const data = versionSchema.parse(value)
  const totals = calculateTotals(data.lines, data.additionalCents)
  if (totals.subtotalCents !== data.subtotalCents || totals.totalCents !== data.totalCents) throw new Error('Totais inconsistentes')
  return data
}
