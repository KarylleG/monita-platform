import type { Ref } from 'vue'

/**
 * Gentle mouse parallax. While a mouse moves over the page, sets `--px` and
 * `--py` (each -1…1, relative to the element's centre) on the element in
 * `targetRef`. Children shift with CSS such as
 *
 *   translate: calc(var(--px) * var(--depth)) calc(var(--py) * var(--depth));
 *
 * Only runs for fine pointers that can hover and when reduced motion is not
 * requested. Updates are batched to one per animation frame, and the listener
 * is removed when the component unmounts.
 */
export function useMouseParallax(targetRef: Ref<HTMLElement | null>, { reach = 600 }: { reach?: number } = {}): void {
  const reducedMotion = usePrefersReducedMotion()
  let frameId = 0
  let pointer: { x: number, y: number } | null = null
  let finePointer: MediaQueryList | null = null

  function apply(): void {
    frameId = 0
    const element = targetRef.value
    if (!element || !pointer) return
    const rect = element.getBoundingClientRect()
    const clamp = (value: number) => Math.max(-1, Math.min(1, value))
    const x = clamp((pointer.x - (rect.left + rect.width / 2)) / reach)
    const y = clamp((pointer.y - (rect.top + rect.height / 2)) / reach)
    element.style.setProperty('--px', x.toFixed(3))
    element.style.setProperty('--py', y.toFixed(3))
  }

  function onPointerMove(event: PointerEvent): void {
    if (event.pointerType !== 'mouse' || reducedMotion.value || !finePointer?.matches) return
    pointer = { x: event.clientX, y: event.clientY }
    if (!frameId) frameId = requestAnimationFrame(apply)
  }

  watch(reducedMotion, (reduced) => {
    if (!reduced) return
    targetRef.value?.style.removeProperty('--px')
    targetRef.value?.style.removeProperty('--py')
  })

  onMounted(() => {
    finePointer = window.matchMedia?.('(hover: hover) and (pointer: fine)') ?? null
    window.addEventListener('pointermove', onPointerMove, { passive: true })
  })

  onBeforeUnmount(() => {
    window.removeEventListener('pointermove', onPointerMove)
    if (frameId) cancelAnimationFrame(frameId)
  })
}
