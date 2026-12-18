import { describe, expect, it } from 'vitest'
import { safeInteger } from '../server/utils/postgres'
describe('números do PostgreSQL', () => {
  it('converte inteiros retornados como texto sem perder precisão', () => {
    expect(safeInteger('125')).toBe(125)
    expect(safeInteger('9007199254740991')).toBe(Number.MAX_SAFE_INTEGER)
  })
  it('rejeita valores fora do intervalo seguro ou fracionados', () => {
    expect(() => safeInteger('9007199254740992')).toThrow()
    expect(() => safeInteger('1.5')).toThrow()
    expect(() => safeInteger('inválido')).toThrow()
    expect(() => safeInteger(null)).toThrow()
  })
})
