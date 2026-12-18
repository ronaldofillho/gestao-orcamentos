import { describe, expect, it } from 'vitest'
import { hashPassword, verifyPassword } from '../server/utils/password'
describe('senhas locais', () => {
  it('gera hashes com salt aleatório e valida sem salvar a senha', async () => {
    const password = 'uma-senha-temporaria-de-teste'
    const first = await hashPassword(password); const second = await hashPassword(password)
    expect(first).not.toBe(second); expect(first).not.toContain(password)
    expect(await verifyPassword(password, first)).toBe(true)
    expect(await verifyPassword('senha-incorreta', first)).toBe(false)
    expect(await verifyPassword(password, 'formato-inválido')).toBe(false)
  }, 30000)
})
