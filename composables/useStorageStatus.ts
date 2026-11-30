import type { HealthResponse } from '~~/shared/types/api'

/**
 * Whether the server keeps data only in temporary memory (no MONGODB_URI).
 * Asked once per page load from GET /api/health; the "Development preview"
 * notices only appear once the server has confirmed temporary storage.
 */
export function useStorageStatus() {
  const persistent = useState<boolean | null>('storage:persistent', () => null)
  const requested = useState<boolean>('storage:requested', () => false)

  if (import.meta.client && !requested.value) {
    requested.value = true
    $fetch<HealthResponse, string>('/api/health', { cache: 'no-store' })
      .then((health) => {
        persistent.value = health.storage.persistent
      })
      .catch(() => {
        // Unknown: show no notice rather than a possibly wrong one.
      })
  }

  return {
    temporaryStorage: computed(() => persistent.value === false)
  }
}
