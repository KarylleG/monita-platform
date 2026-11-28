import { deleteCookie, getCookie, setCookie } from 'h3'
import type { H3Event } from 'h3'
import { shouldUseSecureCookies } from './config.ts'

/**
 * The organizer session cookie.
 *
 * - HttpOnly: page scripts (and any injected script) cannot read it.
 * - SameSite=Lax: not sent on cross-site POST/PATCH/DELETE, which blocks
 *   classic CSRF; 01.security.ts additionally rejects foreign Origins.
 * - Secure in production, so it never travels over plain HTTP.
 * - Max-Age/Expires match the server-side session expiry.
 *
 * The session token lives only here and in the server's hashed session
 * store, never in localStorage or sessionStorage.
 */
export const SESSION_COOKIE = 'monita_organizer_session'

const baseOptions = () => ({ httpOnly: true, sameSite: 'lax' as const, secure: shouldUseSecureCookies(), path: '/' })

export function readSessionCookie(event: H3Event): string | null {
  return getCookie(event, SESSION_COOKIE) ?? null
}

export function writeSessionCookie(event: H3Event, token: string, expiresAt: string): void {
  const expires = new Date(expiresAt)
  const maxAge = Math.max(0, Math.floor((expires.getTime() - Date.now()) / 1000))
  setCookie(event, SESSION_COOKIE, token, { ...baseOptions(), maxAge, expires })
}

export function clearSessionCookie(event: H3Event): void {
  deleteCookie(event, SESSION_COOKIE, baseOptions())
}
