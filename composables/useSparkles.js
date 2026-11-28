/**
 * Tiny sparkle bursts drawn by <SparkleLayer /> (mount it once per page).
 *
 *   const sparkles = useSparkles()
 *   sparkles.burst(event.clientX, event.clientY)            // viewport coordinates
 *   sparkles.burst(x, y, { count: 5, spread: 22, size: 5 }) // a smaller pop
 *
 * Bursts remove themselves after their animation, at most a few exist at
 * once, and nothing is shown when the visitor prefers reduced motion.
 */
const COLORS = ['var(--gold-300)', 'var(--gold-500)', 'var(--red-500)', 'var(--pink-400)', 'var(--white)']
const MAX_BURSTS = 6
const SPARKLE_DURATION_MS = 900
let nextId = 1

export function useSparkles() {
  const bursts = useState('sparkles:bursts', () => [])

  function burst(x, y, { count = 8, spread = 60, size = 9 } = {}) {
    if (import.meta.server) return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return

    const id = nextId++
    const pieces = Array.from({ length: count }, (_, index) => {
      const angle = (index / count) * Math.PI * 2 + Math.random() * 0.6
      const distance = spread * (0.6 + Math.random() * 0.5)
      return {
        id: index,
        dx: `${Math.round(Math.cos(angle) * distance)}px`,
        dy: `${Math.round(Math.sin(angle) * distance)}px`,
        size: `${Math.round(size * (0.6 + Math.random() * 0.6))}px`,
        color: COLORS[index % COLORS.length],
        // Every third piece is a four-point star, the rest are soft dots.
        star: index % 3 === 0
      }
    })

    bursts.value = [...bursts.value, { id, x, y, pieces }].slice(-MAX_BURSTS)
    setTimeout(() => {
      bursts.value = bursts.value.filter((entry) => entry.id !== id)
    }, SPARKLE_DURATION_MS)
  }

  return { bursts: readonly(bursts), burst }
}
