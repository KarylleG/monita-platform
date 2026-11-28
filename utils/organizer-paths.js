/** Page paths for one organizer event, e.g. organizerEventPath(id, '/participants'). */
export function organizerEventPath(eventId, suffix = '') {
  return `/organizer/events/${encodeURIComponent(eventId)}${suffix}`
}

/**
 * The invite link participants open to join an event (absolute when `origin`
 * is given). Without a participant session it leads through sign-in or
 * account creation and back.
 */
export function joinEventUrl(joinCode, origin = '') {
  return `${origin}/join?code=${encodeURIComponent(joinCode)}`
}

/**
 * Quick client-side check that typed text has the WORD-4DIGITS shape used by
 * event codes (MERRY-4821)
 * (e.g. "merry 4821"). Only for friendly feedback: the server normalises
 * and validates every code itself.
 */
export function looksLikeMemorableCode(value) {
  return /^[a-z]+[\s_-]?[0-9oil]{4}$/i.test(String(value ?? '').trim())
}

/** "Friday, 19 December 2026" for a YYYY-MM-DD date, or '' when unset. */
export function formatEventDate(isoDate) {
  if (!isoDate) return ''
  const [year, month, day] = isoDate.split('-').map(Number)
  return new Date(year, month - 1, day).toLocaleDateString(undefined, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  })
}
