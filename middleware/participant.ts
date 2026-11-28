/**
 * Guards participant-only pages: requires a live PARTICIPANT session, checked
 * with the server (the session cookie is HttpOnly). An organizer session does
 * not count. The backend still authorizes every request, including whether
 * a registration belongs to the signed-in account.
 */
import type { PublicParticipantAccount } from '~~/shared/types/api'

export default defineNuxtRouteMiddleware(async (to) => {
  const auth = useAuth()
  let account: PublicParticipantAccount | null = null
  try {
    account = await auth.ensureParticipantSession()
  } catch {
    // Server unreachable: send them to sign in, where the error is explained.
  }
  if (!account) {
    return navigateTo({ path: '/login', query: { redirect: to.fullPath } })
  }
})
