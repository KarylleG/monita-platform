/**
 * Restores a persisted participant or organizer session before the first
 * route middleware runs, so protected pages can check it immediately.
 */
export default defineNuxtPlugin({
  name: 'monita-auth',
  enforce: 'pre',
  setup() {
    useAuth().restore()
  }
})
