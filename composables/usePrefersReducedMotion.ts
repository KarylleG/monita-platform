import type { DeepReadonly, Ref } from 'vue'

/**
 * Reactive `prefers-reduced-motion: reduce` flag for components that animate
 * with JavaScript (CSS animations are already covered in main.css).
 *
 * It is false on the server and until the component mounts, then follows the
 * operating-system setting live. The media query listener is removed when the
 * calling component unmounts.
 */
export function usePrefersReducedMotion(): DeepReadonly<Ref<boolean>> {
  const reduced = ref(false)
  let query: MediaQueryList | null = null

  const update = (): void => {
    reduced.value = Boolean(query?.matches)
  }

  onMounted(() => {
    if (typeof window.matchMedia !== 'function') return
    query = window.matchMedia('(prefers-reduced-motion: reduce)')
    update()
    query.addEventListener('change', update)
  })

  onBeforeUnmount(() => {
    query?.removeEventListener('change', update)
    query = null
  })

  return readonly(reduced)
}
