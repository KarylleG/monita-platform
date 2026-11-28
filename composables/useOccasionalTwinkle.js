/**
 * Every few seconds, makes one random on-screen decoration inside `rootRef`
 * (any element matching `selector`) twinkle: a quick, soft scale-and-glow.
 *
 * Uses the Web Animations API on the individual `scale` property, so it
 * layers over each decoration's own CSS animation instead of replacing it.
 * Pauses while the tab is hidden, never runs for reduced motion, and stops
 * when the component unmounts.
 */
export function useOccasionalTwinkle(rootRef, { selector = '[data-twinkle]', minDelay = 1800, maxDelay = 3600 } = {}) {
  const reducedMotion = usePrefersReducedMotion()
  let timer = null

  function isOnScreen(element) {
    const rect = element.getBoundingClientRect()
    return rect.width > 0 && rect.bottom > 0 && rect.top < window.innerHeight && rect.right > 0 && rect.left < window.innerWidth
  }

  function twinkleOne() {
    const root = rootRef.value
    if (!root || document.hidden || reducedMotion.value) return
    const candidates = [...root.querySelectorAll(selector)].filter(isOnScreen)
    if (!candidates.length) return
    const element = candidates[Math.floor(Math.random() * candidates.length)]
    element.animate?.(
      [
        { scale: '1', filter: 'brightness(1)' },
        { scale: '1.28', filter: 'brightness(1.18)', offset: 0.4 },
        { scale: '1', filter: 'brightness(1)' }
      ],
      { duration: 800, easing: 'ease-in-out' }
    )
  }

  function schedule() {
    timer = setTimeout(() => {
      twinkleOne()
      schedule()
    }, minDelay + Math.random() * (maxDelay - minDelay))
  }

  onMounted(schedule)
  onBeforeUnmount(() => clearTimeout(timer))
}

/** A short playful wiggle for a decoration that was clicked (no-op for reduced motion). */
export function wiggleElement(element) {
  if (!element?.animate || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
  element.animate(
    [{ rotate: '0deg' }, { rotate: '-12deg' }, { rotate: '9deg' }, { rotate: '-5deg' }, { rotate: '0deg' }],
    { duration: 600, easing: 'ease-in-out' }
  )
}
