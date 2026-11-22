// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2026-11-01',

  devtools: { enabled: false },

  // Backend-only phase: no SSR pages are rendered yet.
  ssr: true,

  // Server-only secrets and settings. Every key can be overridden with a
  // NUXT_* environment variable (e.g. NUXT_ORGANIZER_API_KEY).
  runtimeConfig: {
    organizerApiKey: '',
    minParticipants: 3
  },

  nitro: {
    // Never ship source maps of server code to production.
    sourceMap: false
  }
})
