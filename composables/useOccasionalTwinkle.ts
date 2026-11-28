import type { Ref } from 'vue'

/**
 * Every few seconds, makes one random on-screen decoration inside `rootRef`
 * (any element matching `selector`) twinkle: a quick, soft scale-and-glow.
 *
 * Uses the Web Animations API on the individual `scale` property, so it
 * layers over each decoration's own CSS animation instead of replacing it.
 * Pauses while the tab is hidden, never runs for reduced motion, and stops
 * when the component unmounts.
 */
export interface OccasionalTwinkleOptions {
  selector?: string
  minDelay?: number
  maxDelay?: number
}

export function useOccasionalTwinkle(
  rootRef: Ref<HTMLElement | null>,
  { selector = '[data-twinkle]', minDelay = 1800, maxDelay = 3600 }: OccasionalTwinkleOptions = {}
): void {
  const reducedMotion = usePrefersReducedMotion()
  let timer: ReturnType<typeof setTimeout> | undefined

  function isOnScreen(element: Element): boolean {
    const rect = element.getBoundingClientRect()
    return rect.width > 0 && rect.bottom > 0 && rect.top < window.innerHeight && rect.right > 0 && rect.left < window.innerWidth
  }

  function twinkleOne(): void {
    const root = rootRef.value
    if (!root || document.hidden || reducedMotion.value) return
    const candidates = [...root.querySelectorAll(selector)].filter(isOnScreen)
    if (!candidates.length) return
    const element = candidates[Math.floor(Math.random() * candidates.length)]
    element?.animate?.(
      [
        { scale: '1', filter: 'brightness(1)' },
        { scale: '1.28', filter: 'brightness(1.18)', offset: 0.4 },
        { scale: '1', filter: 'brightness(1)' }
      ],
      { duration: 800, easing: 'ease-in-out' }
    )
  }

  function schedule(): void {
    timer = setTimeout(() => {
      twinkleOne()
      schedule()
    }, minDelay + Math.random() * (maxDelay - minDelay))
  }

  onMounted(schedule)
  onBeforeUnmount(() => clearTimeout(timer))
}

/** A short playful wiggle for a decoration that was clicked (no-op for reduced motion). */
export function wiggleElement(element: Element | null | undefined): void {
  if (!element?.animate || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
  element.animate(
    [{ rotate: '0deg' }, { rotate: '-12deg' }, { rotate: '9deg' }, { rotate: '-5deg' }, { rotate: '0deg' }],
    { duration: 600, easing: 'ease-in-out' }
  )
}
