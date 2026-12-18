import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { randomUUID } from 'node:crypto'
import { postgres } from '../server/utils/postgres'
import { hashPassword } from '../server/utils/password'
const enabled = process.env.RUN_APP_TESTS === '1'
const base = 'http://127.0.0.1:3000'
describe.skipIf(!enabled)('login local com PostgreSQL', () => {
  const id = randomUUID(); const email = `local-${id}@example.com`; const initial = `Teste-${randomUUID()}`; const changed = `Alterada-${randomUUID()}`
  let cookie = ''
  async function request(path: string, method = 'GET', body?: unknown, origin = base) {
    return fetch(`${base}${path}`, { method, headers: { ...(cookie ? { Cookie: cookie } : {}), ...(method !== 'GET' ? { Origin: origin } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) })
  }
  beforeAll(async () => {
    const url = new URL(process.env.DATABASE_URL || '')
    if (url.protocol !== 'postgresql:' || url.hostname !== '127.0.0.1' || url.port !== '54329' || url.pathname !== '/gestao_testes' || process.env.APP_ORIGIN !== base) throw new Error('Use apenas o PostgreSQL e servidor de testes locais')
    const hash = await hashPassword(initial)
    await postgres().query("INSERT INTO app_users (id,name,email,password_hash,role,created_by,updated_by) VALUES ($1,'Teste local',$2,$3,'admin',$4,$4)", [id, email, hash, id])
  }, 30000)
  afterAll(async () => { await postgres().query('DELETE FROM app_users WHERE id=$1', [id]); await postgres().end() })
  it('exige autenticação, troca de senha, origem correta e revoga sessão', async () => {
    expect((await request('/api/catalogo')).status).toBe(401)
    expect((await request('/api/auth/login', 'POST', { email, password: initial }, 'https://origem-invalida.example')).status).toBe(403)
    let response = await request('/api/auth/login', 'POST', { email, password: initial }); expect(response.status).toBe(200)
    cookie = response.headers.get('set-cookie')?.split(';')[0] || ''; expect(cookie).toMatch(/^gestao_session=/)
    expect((await request('/api/catalogo')).status).toBe(403)
    expect((await request('/api/auth/password', 'POST', { password: changed })).status).toBe(200)
    expect((await request('/api/catalogo')).status).toBe(401)
    cookie = ''; response = await request('/api/auth/login', 'POST', { email, password: initial }); expect(response.status).toBe(401)
    response = await request('/api/auth/login', 'POST', { email, password: changed }); expect(response.status).toBe(200); cookie = response.headers.get('set-cookie')?.split(';')[0] || ''
    response = await request('/api/catalogo?page=1&pageSize=10'); expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({ items: expect.any(Array), total: expect.any(Number), page: 1 })
    for (const path of ['/api/orcamentos?page=1&pageSize=25', '/api/usuarios?page=1&pageSize=50']) {
      response = await request(path); expect(response.status).toBe(200)
      expect(await response.json()).toMatchObject({ items: expect.any(Array), total: expect.any(Number), page: 1 })
    }
    expect((await request('/api/orcamentos?pageSize=100')).status).toBe(400)
    expect((await request('/api/estoque?itemsSize=10&requestsSize=25&reservationsSize=50&movementsSize=10')).status).toBe(200)
    await postgres().query('UPDATE app_users SET active=false WHERE id=$1', [id]); expect((await request('/api/catalogo')).status).toBe(403)
    expect((await request('/api/auth/logout', 'POST')).status).toBe(200)
    expect((await request('/api/catalogo')).status).toBe(401)
  }, 30000)
})
