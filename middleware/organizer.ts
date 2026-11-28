/**
 * Guards organizer-only pages: requires a live organizer session, checked
 * with the server (the session cookie is HttpOnly, so only the server can
 * tell). Every organizer request is still authorized by the backend, which
 * also checks that the organizer owns the event being viewed.
 */
import type { PublicOrganizer } from '~~/shared/types/api'

export default defineNuxtRouteMiddleware(async (to) => {
  const auth = useAuth()
  let organizer: PublicOrganizer | null = null
  try {
    organizer = await auth.ensureOrganizerSession()
  } catch {
    // Server unreachable: send them to sign in, where the error is explained.
  }
  if (!organizer) {
    return navigateTo({ path: '/organizer/login', query: { redirect: to.fullPath } })
  }
})
