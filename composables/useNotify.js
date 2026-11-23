/**
 * App-wide toast notifications rendered by <ToastStack />.
 *
 *   const notify = useNotify()
 *   notify.success('Registration complete!')
 *   notify.error(error.message)
 */
const DEFAULT_DURATION = { success: 4500, info: 4500, error: 7000 }
const MAX_TOASTS = 4
let nextId = 1

export function useNotify() {
  const toasts = useState('notify:toasts', () => [])

  function dismiss(id) {
    toasts.value = toasts.value.filter((toast) => toast.id !== id)
  }

  function push(tone, message, { title = '', duration } = {}) {
    if (import.meta.server || !message) return null
    const id = nextId++
    toasts.value = [...toasts.value, { id, tone, title, message }].slice(-MAX_TOASTS)
    const timeout = duration ?? DEFAULT_DURATION[tone]
    if (timeout > 0) setTimeout(() => dismiss(id), timeout)
    return id
  }

  return {
    toasts: readonly(toasts),
    dismiss,
    success: (message, options) => push('success', message, options),
    info: (message, options) => push('info', message, options),
    error: (message, options) => push('error', message, options)
  }
}
