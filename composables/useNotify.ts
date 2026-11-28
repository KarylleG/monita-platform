/**
 * App-wide toast notifications rendered by <ToastStack />.
 *
 *   const notify = useNotify()
 *   notify.success('Registration complete!')
 *   notify.error(error.message)
 *   notify.festive('Wishing you a joyful season!', { title: 'See you next time!', key: 'signed-out' })
 *
 * Options: `title`, `duration` (ms, 0 keeps the toast until dismissed) and
 * `key`. A toast pushed with a key that is already on screen is not added a
 * second time; the visible one simply restarts its countdown.
 *
 * Countdowns pause while the pointer or keyboard focus is on a toast (see
 * pause/resume), so nobody loses a message they are still reading.
 */

export type ToastTone = 'success' | 'info' | 'error' | 'festive'

export interface Toast {
  id: number
  tone: ToastTone
  title: string
  message: string
  /** De-duplication key; '' when none was given. */
  key: string
}

export interface ToastOptions {
  title?: string
  /** Milliseconds before it closes by itself; 0 keeps it until dismissed. */
  duration?: number
  key?: string
}

interface ToastTimer {
  remaining: number
  startedAt: number
  /** Null while paused. */
  handle: ReturnType<typeof setTimeout> | null
}

const DEFAULT_DURATION: Readonly<Record<ToastTone, number>> = { success: 4500, info: 4500, festive: 4500, error: 7000 }
const MAX_TOASTS = 4
// Time a paused toast still gets after it resumes, even if it had almost run out.
const MIN_RESUME_MS = 1500
let nextId = 1

// Pending auto-dismiss timers by toast id (client only; toasts never render on the server).
const timers = new Map<number, ToastTimer>()

export function useNotify() {
  const toasts = useState<Toast[]>('notify:toasts', () => [])

  function clearTimer(id: number): void {
    const timer = timers.get(id)
    if (timer?.handle) clearTimeout(timer.handle)
    timers.delete(id)
  }

  function startTimer(id: number, duration: number): void {
    clearTimer(id)
    if (!(duration > 0)) return
    timers.set(id, {
      remaining: duration,
      startedAt: Date.now(),
      handle: setTimeout(() => dismiss(id), duration)
    })
  }

  function dismiss(id: number): void {
    clearTimer(id)
    toasts.value = toasts.value.filter((toast) => toast.id !== id)
  }

  /** Stops a toast's countdown (pointer over it or focus inside it). */
  function pause(id: number): void {
    const timer = timers.get(id)
    if (!timer?.handle) return
    clearTimeout(timer.handle)
    timer.handle = null
    timer.remaining -= Date.now() - timer.startedAt
  }

  /** Continues a paused countdown. */
  function resume(id: number): void {
    const timer = timers.get(id)
    if (!timer || timer.handle) return
    const remaining = Math.max(timer.remaining, MIN_RESUME_MS)
    timer.remaining = remaining
    timer.startedAt = Date.now()
    timer.handle = setTimeout(() => dismiss(id), remaining)
  }

  function push(tone: ToastTone, message: string, { title = '', duration, key = '' }: ToastOptions = {}): number | null {
    if (import.meta.server || !message) return null
    const timeout = duration ?? DEFAULT_DURATION[tone]

    if (key) {
      const existing = toasts.value.find((toast) => toast.key === key)
      if (existing) {
        startTimer(existing.id, timeout)
        return existing.id
      }
    }

    const id = nextId++
    const next = [...toasts.value, { id, tone, title, message, key }]
    while (next.length > MAX_TOASTS) {
      const dropped = next.shift()
      if (dropped) clearTimer(dropped.id)
    }
    toasts.value = next
    startTimer(id, timeout)
    return id
  }

  return {
    toasts: readonly(toasts),
    dismiss,
    pause,
    resume,
    success: (message: string, options?: ToastOptions) => push('success', message, options),
    info: (message: string, options?: ToastOptions) => push('info', message, options),
    error: (message: string, options?: ToastOptions) => push('error', message, options),
    /** Celebratory message with a Christmas illustration (e.g. after signing out). */
    festive: (message: string, options?: ToastOptions) => push('festive', message, options)
  }
}
