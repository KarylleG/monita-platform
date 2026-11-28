// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2026-11-01',

  devtools: { enabled: false },

  ssr: true,

  // Pages behind participant or organizer credentials depend on Web Storage,
  // which only exists in the browser, so they render on the client only.
  routeRules: {
    '/dashboard': { ssr: false },
    '/reveal': { ssr: false },
    '/organizer/**': { ssr: false }
  },

  css: ['~/assets/css/main.css'],

  app: {
    head: {
      htmlAttrs: { lang: 'en' },
      title: 'Monita Platform',
      titleTemplate: '%s · Monita Platform',
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        {
          name: 'description',
          content: 'Organize a cozy Monito-Monita (Secret Santa) gift exchange: register, share your wishlist and reveal who you are gifting.'
        },
        { name: 'theme-color', content: '#c8203a' }
      ],
      link: [
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
        {
          rel: 'stylesheet',
          href: 'https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600&family=Nunito:wght@400;600;700&display=swap'
        }
      ]
    }
  },

  // Server-only secrets and settings. Every key can be overridden with a
  // NUXT_* environment variable (e.g. NUXT_ORGANIZER_API_KEY).
  runtimeConfig: {
    organizerApiKey: '',
    minParticipants: 3,
    // Organizer session lifetime (NUXT_ORGANIZER_SESSION_TTL_MINUTES).
    organizerSessionTtlMinutes: 480,
    // 'true' / 'false' (NUXT_SESSION_COOKIE_SECURE); empty means "production only".
    sessionCookieSecure: '',
    public: {
      // False while server/repositories/index.js uses the temporary in-memory
      // adapters, so the UI can warn that accounts and events are not kept.
      persistentStorage: false
    }
  },

  nitro: {
    // Never ship source maps of server code to production.
    sourceMap: false
  },

  hooks: {
    // Run the sanitising /api error handler before Nuxt's own handler.
    // Nitro tries handlers in order and stops at the first that responds,
    // so page (non-API) errors still reach Nuxt's error page.
    'nitro:config'(nitroConfig) {
      const apiErrorHandler = '~/server/error-handler'
      const existing = [nitroConfig.errorHandler].flat().filter(Boolean)
      nitroConfig.errorHandler = [apiErrorHandler, ...existing]
    }
  }
})
