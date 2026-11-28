import { deleteCookie, getCookie, setCookie } from 'h3'
import type { H3Event } from 'h3'
import type { ParticipantSessionInfo } from '../../shared/types/api.ts'
import { shouldUseSecureCookies } from './config.ts'

/**
 * The participant session cookie. Same protections as the organizer cookie
 * (HttpOnly, SameSite=Lax, Secure in production) but a different name, so
 * the two roles never share a session.
 *
 * - "Keep me signed in": Max-Age/Expires match the server-side expiry, so
 *   the browser keeps the cookie across restarts.
 * - Otherwise: no Max-Age, so the browser drops the cookie when it closes
 *   (the server-side session also ends after a few hours).
 *
 * The session token lives only here and, hashed, on the server; it is never
 * in localStorage or sessionStorage.
 */
export const PARTICIPANT_SESSION_COOKIE = 'monita_participant_session'

const baseOptions = () => ({ httpOnly: true, sameSite: 'lax' as const, secure: shouldUseSecureCookies(), path: '/' })

export function readParticipantSessionCookie(event: H3Event): string | null {
  return getCookie(event, PARTICIPANT_SESSION_COOKIE) ?? null
}

export function writeParticipantSessionCookie(
  event: H3Event,
  token: string,
  { expiresAt, persistent }: Pick<ParticipantSessionInfo, 'expiresAt' | 'persistent'>
): void {
  if (!persistent) {
    setCookie(event, PARTICIPANT_SESSION_COOKIE, token, baseOptions())
    return
  }
  const expires = new Date(expiresAt)
  const maxAge = Math.max(0, Math.floor((expires.getTime() - Date.now()) / 1000))
  setCookie(event, PARTICIPANT_SESSION_COOKIE, token, { ...baseOptions(), maxAge, expires })
}

export function clearParticipantSessionCookie(event: H3Event): void {
  deleteCookie(event, PARTICIPANT_SESSION_COOKIE, baseOptions())
}
