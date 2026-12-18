import { afterEach, describe, expect, it, vi } from 'vitest'
import { secureSessionCookie } from '../server/utils/security'
afterEach(() => vi.unstubAllEnvs())
describe('cookie de sessão', () => {
  it('permite HTTP apenas na origem local explícita', () => {
    vi.stubEnv('APP_ORIGIN', 'http://127.0.0.1:3000'); vi.stubEnv('ALLOW_INSECURE_LOCAL', '1')
    expect(secureSessionCookie()).toBe(false)
    vi.stubEnv('APP_ORIGIN', 'http://outro-servidor:3000'); expect(secureSessionCookie()).toBe(true)
    vi.stubEnv('APP_ORIGIN', 'https://aplicacao.interna'); expect(secureSessionCookie()).toBe(true)
    vi.stubEnv('APP_ORIGIN', 'http://127.0.0.1:3000'); vi.stubEnv('ALLOW_INSECURE_LOCAL', '0'); expect(secureSessionCookie()).toBe(true)
  })
  it('permite HTTP em IP privado somente com opção explícita para rede de testes', () => {
    vi.stubEnv('ALLOW_INSECURE_LOCAL', '0'); vi.stubEnv('ALLOW_INSECURE_LAN', '1')
    vi.stubEnv('APP_ORIGIN', 'http://10.252.8.115:3000'); expect(secureSessionCookie()).toBe(false)
    vi.stubEnv('APP_ORIGIN', 'http://200.129.79.97:3000'); expect(secureSessionCookie()).toBe(true)
    vi.stubEnv('APP_ORIGIN', 'https://10.252.8.115:3000'); expect(secureSessionCookie()).toBe(true)
    vi.stubEnv('APP_ORIGIN', 'http://10.252.8.115:3000'); vi.stubEnv('ALLOW_INSECURE_LAN', '0'); expect(secureSessionCookie()).toBe(true)
  })
})
