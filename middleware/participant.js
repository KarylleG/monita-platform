/**
 * Guards participant-only pages: requires a participant session.
 * The backend still enforces ownership on every request; this guard only
 * keeps signed-out visitors away from pages that cannot work for them.
 */
export default defineNuxtRouteMiddleware((to) => {
  const auth = useAuth()
  auth.restore()
  if (!auth.isParticipant.value) {
    return navigateTo({ path: '/login', query: { redirect: to.fullPath } })
  }
})
