import { z } from 'zod'
const optionalText = z.string().trim().max(120).transform(v => v || '')
export const catalogSchema = z.object({ description: z.string().trim().min(1, 'Informe a descrição').max(200), manufacturer: optionalText, model: optionalText, priceCents: z.number().int().min(0).max(100000000000), active: z.boolean(), category: z.enum(['Automação', 'Mecânica', 'Software']), unit: z.enum(['peça', 'metro']), stockControlled: z.boolean() }).strict()
export const userCreateSchema = z.object({ name: z.string().trim().min(1).max(120), email: z.string().trim().email().max(254), role: z.enum(['admin', 'user']), temporaryPassword: z.string().min(12).max(128) }).strict()
export const userUpdateSchema = z.object({ name: z.string().trim().min(1).max(120), role: z.enum(['admin', 'user']), active: z.boolean() }).strict()
export const passwordSchema = z.object({ password: z.string().min(12).max(128) }).strict()
export type CatalogInput = z.infer<typeof catalogSchema>
export type UserProfile = { id: string, name: string, email: string, role: 'admin' | 'user', active: boolean, mustChangePassword: boolean }
export type CatalogItem = Omit<CatalogInput, 'category' | 'unit'> & { category: CatalogInput['category'] | null, unit: CatalogInput['unit'] | null, hasImage: boolean, available: number | null, id: string, createdAt: string, updatedAt: string, createdBy: string, updatedBy: string }
