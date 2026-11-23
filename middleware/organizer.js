/**
 * Guards organizer-only pages: requires a verified organizer session.
 * Every organizer request is still authorized by the backend.
 */
export default defineNuxtRouteMiddleware((to) => {
  const auth = useAuth()
  auth.restore()
  if (!auth.isOrganizer.value) {
    return navigateTo({ path: '/organizer/login', query: { redirect: to.fullPath } })
  }
})
