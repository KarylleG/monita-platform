/**
 * For the participant sign-in and account registration pages: participants
 * who are already signed in go straight to their gift exchanges (or to the
 * page they were heading to, such as /join?code=...).
 */
export default defineNuxtRouteMiddleware(async (to) => {
  const auth = useAuth()
  try {
    if (await auth.ensureParticipantSession()) {
      const target = safeRedirect(to.query.redirect, '/dashboard')
      return navigateTo(target.startsWith('/organizer') ? '/dashboard' : target)
    }
  } catch {
    // Cannot check right now; let them see the form.
  }
})
