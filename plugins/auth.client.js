/**
 * Restores a persisted participant session before the first route
 * middleware runs, and starts checking for an organizer session cookie so
 * the navigation can show the right links. Organizer pages await the same
 * check through their route middleware.
 */
export default defineNuxtPlugin({
  name: 'monita-auth',
  enforce: 'pre',
  setup() {
    const auth = useAuth()
    auth.restore()
    auth.ensureOrganizerSession().catch(() => {
      // Offline or server down: organizer pages will explain when visited.
    })
  }
})
