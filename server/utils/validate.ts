import type { ZodType } from 'zod'
export function validate<T>(schema: ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value)
  if (!result.success) throw createError({ statusCode: 400, statusMessage: 'Dados inválidos', data: result.error.flatten() })
  return result.data
}
