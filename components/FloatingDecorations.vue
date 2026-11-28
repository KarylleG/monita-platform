<script setup lang="ts">
import type { PropType } from 'vue'
/**
 * Small floating Christmas decorations (snowflakes, stars, ornaments, tiny
 * sparkles) scattered around a section. Place it inside a positioned section
 * that forms a stacking context; it sits behind the section's content.
 *
 * Decorations never take the pointer and follow the mouse a little. Items
 * marked `small: false` are hidden on narrow screens to keep phones calm.
 * Clicking near one is handled by the page (`data-sparkle`), and the page's
 * occasional twinkle picks them up through `data-twinkle`.
 */
const props = defineProps({
  /** Which preset layout to use. */
  preset: { type: String as PropType<'steps' | 'cta'>, required: true, validator: (value: string) => ['steps', 'cta'].includes(value) }
})

type DecorationPreset = 'steps' | 'cta'

interface Decoration {
  kind: 'snowflake' | 'star' | 'ornament' | 'sparkle' | 'gift'
  /** Pixels. */
  size: number
  top?: string
  bottom?: string
  left?: string
  right?: string
  /** Parallax shift in pixels at full mouse offset. */
  depth: number
  motion: 'float' | 'sway' | 'spin'
  /** Animation delay in seconds. */
  delay: number
  /** Also shown on narrow screens. */
  small?: boolean
}

// Positions are fixed so server and client render the same markup.
const PRESETS: Record<DecorationPreset, Decoration[]> = {
  steps: [
    { kind: 'snowflake', size: 34, top: '2%', left: '3%', depth: 16, motion: 'spin', delay: 0 },
    { kind: 'star', size: 16, top: '16%', left: '15%', depth: 22, motion: 'float', delay: 0.8, small: true },
    { kind: 'ornament', size: 40, top: '0%', right: '6%', depth: 12, motion: 'sway', delay: 0.4 },
    { kind: 'star', size: 12, top: '20%', right: '18%', depth: 24, motion: 'float', delay: 1.6, small: true },
    { kind: 'sparkle', size: 8, top: '10%', left: '26%', depth: 28, motion: 'float', delay: 2.2 },
    { kind: 'sparkle', size: 6, top: '4%', right: '28%', depth: 30, motion: 'float', delay: 1.1 }
  ],
  cta: [
    { kind: 'star', size: 18, top: '-4%', left: '1%', depth: 18, motion: 'float', delay: 0.3, small: true },
    { kind: 'snowflake', size: 28, bottom: '18%', right: '0%', depth: 14, motion: 'spin', delay: 0 },
    { kind: 'sparkle', size: 7, top: '2%', right: '12%', depth: 26, motion: 'float', delay: 1.4 },
    { kind: 'gift', size: 34, bottom: '10%', left: '-1%', depth: 12, motion: 'float', delay: 0.9 }
  ]
}

const items = computed(() => PRESETS[props.preset])

const rootRef = ref<HTMLElement | null>(null)
useMouseParallax(rootRef)
</script>

<template>
  <div ref="rootRef" class="decor" aria-hidden="true">
    <span
      v-for="(item, index) in items"
      :key="index"
      class="decor-item"
      :class="[`decor-item--${item.motion}`, { 'decor-item--wide-only': !item.small }]"
      :style="{
        top: item.top,
        bottom: item.bottom,
        left: item.left,
        right: item.right,
        '--depth': `${item.depth}px`,
        animationDelay: `${item.delay}s`
      }"
      data-sparkle
      data-twinkle
    >
      <FestiveIllustration v-if="item.kind === 'snowflake' || item.kind === 'ornament' || item.kind === 'gift'" :name="item.kind" :size="item.size" />
      <svg v-else-if="item.kind === 'star'" class="decor-star" :width="item.size" :height="item.size" viewBox="0 0 24 24" focusable="false">
        <path d="M12 0C13 8 16 11 24 12C16 13 13 16 12 24C11 16 8 13 0 12C8 11 11 8 12 0Z" />
      </svg>
      <span v-else class="decor-sparkle" :style="{ width: `${item.size}px`, height: `${item.size}px` }" />
    </span>
  </div>
</template>

<style scoped>
.decor {
  --px: 0;
  --py: 0;
  position: absolute;
  inset: 0;
  z-index: -1;
  pointer-events: none;
}

.decor-item {
  position: absolute;
  display: block;
  opacity: 0.85;
  translate: calc(var(--px) * var(--depth)) calc(var(--py) * var(--depth));
  transition: translate 0.6s cubic-bezier(0.22, 1, 0.36, 1);
}

.decor-item--float { animation: decor-float 5s ease-in-out infinite; }
.decor-item--sway { transform-origin: top center; animation: decor-sway 5.5s ease-in-out infinite; }
.decor-item--spin { animation: decor-spin 18s linear infinite; }

.decor-star { display: block; fill: var(--gold-500); }

.decor-sparkle {
  display: block;
  border-radius: 50%;
  background: var(--gold-300);
  box-shadow: 0 0 8px 2px rgba(246, 212, 138, 0.7);
}

@keyframes decor-float {
  0%, 100% { transform: translateY(0) rotate(0); }
  50% { transform: translateY(-10px) rotate(6deg); }
}

@keyframes decor-sway {
  0%, 100% { transform: rotate(-6deg); }
  50% { transform: rotate(6deg); }
}

@keyframes decor-spin {
  to { transform: rotate(360deg); }
}

/* Fewer decorations on narrow screens, where the content fills the width. */
@media (max-width: 760px) {
  .decor-item--wide-only { display: none; }
  .decor-item { opacity: 0.6; }
}

@media (prefers-reduced-motion: reduce) {
  .decor-item { animation: none; translate: none; transition: none; }
}
</style>
