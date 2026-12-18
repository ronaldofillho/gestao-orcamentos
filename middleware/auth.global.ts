export default defineNuxtRouteMiddleware(async to => {
  const session = useSession()
  await session.init()
  if (!session.profile.value && to.path !== '/login') return navigateTo('/login')
  if (session.profile.value?.mustChangePassword && to.path !== '/alterar-senha') return navigateTo('/alterar-senha')
  if (session.profile.value && !session.profile.value.mustChangePassword && ['/login', '/alterar-senha'].includes(to.path)) return navigateTo('/')
  if (to.path.startsWith('/usuarios') && session.profile.value?.role !== 'admin') return navigateTo('/')
})
