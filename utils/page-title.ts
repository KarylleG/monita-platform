/** The site name shown in browser tabs (the default title is set in nuxt.config.ts). */
export const SITE_NAME = 'Monita'

/**
 * Title template: "Page · Monita" for pages with their own title, plain
 * "Monita" otherwise, so a client-only page never shows "Monita · Monita"
 * before it sets its title. Used by app.vue and error.vue (Nuxt renders
 * error.vue in place of app.vue).
 */
export function siteTitle(title?: string | null): string {
  return title && title !== SITE_NAME ? `${title} · ${SITE_NAME}` : SITE_NAME
}
