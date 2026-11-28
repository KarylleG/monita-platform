/**
 * For the organizer sign-in and registration pages: organizers who are
 * already signed in go straight to their dashboard (or the page they were
 * heading to).
 */
export default defineNuxtRouteMiddleware(async (to) => {
  const auth = useAuth()
  try {
    if (await auth.ensureOrganizerSession()) {
      const target = safeRedirect(to.query.redirect, '/organizer')
      return navigateTo(target.startsWith('/organizer') ? target : '/organizer')
    }
  } catch {
    // Cannot check right now; let them see the form.
  }
})
