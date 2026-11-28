/**
 * Cleans up leftovers from older versions and starts checking for organizer
 * and participant session cookies, so the navigation can show the right
 * links. Protected pages await the same checks through their middleware.
 */
export default defineNuxtPlugin({
  name: 'monita-auth',
  enforce: 'pre',
  setup() {
    const auth = useAuth()
    auth.restore()
    const ignoreOffline = () => {
      // Offline or server down: protected pages explain when visited.
    }
    auth.ensureOrganizerSession().catch(ignoreOffline)
    auth.ensureParticipantSession().catch(ignoreOffline)
  }
})
