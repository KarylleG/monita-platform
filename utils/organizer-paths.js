/** Page paths for one organizer event, e.g. organizerEventPath(id, '/participants'). */
export function organizerEventPath(eventId, suffix = '') {
  return `/organizer/events/${encodeURIComponent(eventId)}${suffix}`
}

/** The link participants open to join an event (absolute when `origin` is given). */
export function joinEventUrl(joinCode, origin = '') {
  return `${origin}/register?code=${encodeURIComponent(joinCode)}`
}

/** Groups a join code for reading aloud: ABCDE-FGHJK. */
export function formatJoinCode(code) {
  const value = String(code ?? '')
  return value.length === 10 ? `${value.slice(0, 5)}-${value.slice(5)}` : value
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
