// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2026-11-01',

  devtools: { enabled: false },

  ssr: true,

  // Pages that depend on a participant or organizer session ask the server
  // who is signed in from the browser, so they render on the client only.
  // That includes the participant sign-in and sign-up pages, which send
  // signed-in visitors straight to their dashboard.
  //
  // Signed-in pages also send "noindex" to stay out of search results; the
  // sign-in and sign-up pages stay indexable. Keep one entry per path: a
  // repeated key silently replaces the earlier one.
  routeRules: {
    '/login': { ssr: false },
    '/register': { ssr: false },
    '/dashboard': { ssr: false, headers: { 'X-Robots-Tag': 'noindex, nofollow' } },
    '/join': { ssr: false, headers: { 'X-Robots-Tag': 'noindex, nofollow' } },
    '/exchanges/**': { ssr: false, headers: { 'X-Robots-Tag': 'noindex, nofollow' } },
    '/organizer/**': { ssr: false },
    '/organizer': { headers: { 'X-Robots-Tag': 'noindex, nofollow' } },
    '/organizer/events/**': { headers: { 'X-Robots-Tag': 'noindex, nofollow' } }
  },

  css: ['~/assets/css/main.css'],

  app: {
    head: {
      htmlAttrs: { lang: 'en' },
      // The "Page · Monita" title template lives in app.vue.
      title: 'Monita',
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        {
          name: 'description',
          content: 'Organize a cozy Monito-Monita (Secret Santa) gift exchange: register, share your wishlist and reveal who you are gifting.'
        },
        { name: 'theme-color', content: '#c8203a' },
        // Link previews (Facebook, Messenger, Slack, X...). Pages may
        // override og:title / og:description with useSeoMeta.
        { property: 'og:site_name', content: 'Monita' },
        { property: 'og:type', content: 'website' },
        { property: 'og:locale', content: 'en_US' },
        { property: 'og:title', content: 'Monita' },
        {
          property: 'og:description',
          content: 'Organize a cozy Monito-Monita (Secret Santa) gift exchange: register, share your wishlist and reveal who you are gifting.'
        },
        { name: 'twitter:card', content: 'summary' },
        { name: 'application-name', content: 'Monita' },
        { name: 'apple-mobile-web-app-title', content: 'Monita' }
      ],
      link: [
        { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
        {
          rel: 'stylesheet',
          href: 'https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600&family=Nunito:wght@400;600;700&display=swap'
        }
      ]
    }
  },

  // Server-only settings. Every key can be overridden with a NUXT_*
  // environment variable (e.g. NUXT_MIN_PARTICIPANTS).
  runtimeConfig: {
    minParticipants: 4,
    // Organizer session lifetime (NUXT_ORGANIZER_SESSION_TTL_MINUTES).
    organizerSessionTtlMinutes: 480,
    // 'true' / 'false' (NUXT_SESSION_COOKIE_SECURE); empty means "production only".
    sessionCookieSecure: '',
    public: {
      // Contact address shown on /privacy and /terms (NUXT_PUBLIC_CONTACT_EMAIL).
      contactEmail: ''
    }
    // MongoDB: MONGODB_URI (and optionally MONGODB_DATABASE) are read by
    // server/utils/mongodb.ts at runtime only, so the connection string is
    // never copied into the build output or sent to the browser.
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
