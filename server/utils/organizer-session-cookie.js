import { deleteCookie, getCookie, setCookie } from 'h3'
import { shouldUseSecureCookies } from './config.js'

/**
 * The organizer session cookie.
 *
 * - HttpOnly: page scripts (and any injected script) cannot read it.
 * - SameSite=Lax: not sent on cross-site POST/PATCH/DELETE, which blocks
 *   classic CSRF; 01.security.js additionally rejects foreign Origins.
 * - Secure in production, so it never travels over plain HTTP.
 * - Max-Age/Expires match the server-side session expiry.
 *
 * The session token lives only here and in the server's hashed session
 * store, never in localStorage or sessionStorage.
 */
export const SESSION_COOKIE = 'monita_organizer_session'

const baseOptions = () => ({ httpOnly: true, sameSite: 'lax', secure: shouldUseSecureCookies(), path: '/' })

export function readSessionCookie(event) {
  return getCookie(event, SESSION_COOKIE) ?? null
}

export function writeSessionCookie(event, token, expiresAt) {
  const expires = new Date(expiresAt)
  const maxAge = Math.max(0, Math.floor((expires.getTime() - Date.now()) / 1000))
  setCookie(event, SESSION_COOKIE, token, { ...baseOptions(), maxAge, expires })
}

export function clearSessionCookie(event) {
  deleteCookie(event, SESSION_COOKIE, baseOptions())
}
