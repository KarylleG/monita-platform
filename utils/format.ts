/** Formats an ISO timestamp for display, e.g. "Nov 23, 2026, 8:15 PM". */
export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}

/** Formats an ISO timestamp as a date only, e.g. "Nov 23, 2026". */
export function formatDate(iso: string | null | undefined): string {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(date)
}

/** First name for friendly greetings. */
export function firstName(fullName: string | null | undefined): string {
  return String(fullName ?? '').trim().split(/\s+/)[0] || ''
}
