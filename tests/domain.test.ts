import { describe, expect, it } from 'vitest'
import { parseBRL } from '../shared/money'
import { catalogSchema, userCreateSchema } from '../shared/schemas'
import { accessAllowed } from '../shared/authorization'
describe('dinheiro e catálogo', () => {
  it('converte valores brasileiros em centavos exatos', () => { expect(parseBRL('1.234,56')).toBe(123456); expect(parseBRL('0,01')).toBe(1) })
  it('rejeita valores inválidos, negativos ou excessivos', () => { for (const v of ['-1', '1,234', '1.2', '1000000001,00']) expect(() => parseBRL(v)).toThrow() })
  it('valida campos e centavos inteiros', () => { expect(catalogSchema.safeParse({ description: ' ', manufacturer: '', model: '', priceCents: 1, active: true }).success).toBe(false); expect(catalogSchema.safeParse({ description: 'Item', manufacturer: '', model: '', priceCents: 1.5, active: true }).success).toBe(false); expect(catalogSchema.parse({ category: 'Automação', unit: 'peça', stockControlled: false, description: ' Item ', manufacturer: ' ', model: '', priceCents: 0, active: true }).manufacturer).toBe('') })
})
describe('acesso', () => {
  const user = { active: true, role: 'user' as const, mustChangePassword: false }
  it('restringe operações administrativas', () => { expect(accessAllowed(user)).toBe(true); expect(accessAllowed(user, { admin: true })).toBe(false); expect(accessAllowed({ ...user, role: 'admin' }, { admin: true })).toBe(true) })
  it('bloqueia usuário inativo e senha temporária', () => { expect(accessAllowed({ ...user, active: false })).toBe(false); expect(accessAllowed({ ...user, mustChangePassword: true })).toBe(false); expect(accessAllowed({ ...user, mustChangePassword: true }, { allowPasswordChange: true })).toBe(true) })
  it('exige senha temporária longa', () => { expect(userCreateSchema.safeParse({ name: 'Teste', email: 'a@b.com', role: 'user', temporaryPassword: 'curta' }).success).toBe(false) })
})
