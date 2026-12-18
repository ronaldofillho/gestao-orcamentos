import type { UserProfile } from '~/shared/schemas'
export function useSession() {
  const profile = useState<UserProfile | null>('profile', () => null)
  const ready = useState('auth-ready', () => false)
  async function api<T>(url: string, options: Record<string, unknown> = {}): Promise<T> { return await $fetch(url, { ...options, credentials: 'same-origin' } as never) as T }
  async function refresh() { profile.value = await api<UserProfile>('/api/auth/me') }
  async function init() { if (ready.value) return; try { await refresh() } catch { profile.value = null }; ready.value = true }
  async function login(email: string, password: string) { await api('/api/auth/login', { method: 'POST', body: { email, password } }); await refresh(); ready.value = true }
  async function logout() { try { await api('/api/auth/logout', { method: 'POST' }) } finally { profile.value = null; await navigateTo('/login') } }
  return { profile, init, login, logout, api }
}
