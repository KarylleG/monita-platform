<script setup lang="ts">
import type { PropType } from 'vue'
/**
 * Hand-drawn style Christmas illustrations as inline SVG.
 * Decorative by default; pass `label` to expose it as an image.
 */
defineProps({
  name: {
    type: String as PropType<'gift' | 'tree' | 'ornament' | 'snowflake' | 'stocking'>,
    required: true,
    validator: (value: string) => ['gift', 'tree', 'ornament', 'snowflake', 'stocking'].includes(value)
  },
  size: { type: [Number, String], default: 120 },
  label: { type: String, default: '' },
  /** Tree only: adds softly twinkling garland lights and a glowing star. */
  twinkle: { type: Boolean, default: false }
})

// Garland light positions on the tree (points along its two garlands).
const TREE_LIGHTS = [
  { x: 43, y: 77.5, color: '#f6d48a' },
  { x: 60.5, y: 75.5, color: '#ffffff' },
  { x: 78, y: 79, color: '#f78fab' },
  { x: 49, y: 53.4, color: '#ffffff' },
  { x: 60, y: 52, color: '#f6d48a' },
  { x: 71, y: 53.4, color: '#f78fab' }
]
</script>

<template>
  <svg
    class="festive"
    :width="size"
    :height="size"
    viewBox="0 0 120 120"
    :role="label ? 'img' : undefined"
    :aria-label="label || undefined"
    :aria-hidden="label ? undefined : 'true'"
    focusable="false"
  >
    <template v-if="name === 'gift'">
      <ellipse cx="60" cy="108" rx="40" ry="6" fill="#f6c9d5" opacity="0.6" />
      <rect x="20" y="50" width="80" height="56" rx="10" fill="#ffd0dc" />
      <rect x="14" y="38" width="92" height="20" rx="8" fill="#f78fab" />
      <rect x="52" y="38" width="16" height="68" fill="#c8203a" />
      <path d="M60 38 C44 18 26 24 34 36 C38 42 52 40 60 38 Z" fill="#c8203a" />
      <path d="M60 38 C76 18 94 24 86 36 C82 42 68 40 60 38 Z" fill="#a91a31" />
      <circle cx="60" cy="38" r="6" fill="#8a1428" />
      <circle cx="34" cy="76" r="3" fill="#fff" />
      <circle cx="84" cy="88" r="3" fill="#fff" />
      <circle cx="40" cy="94" r="2" fill="#fff" />
    </template>

    <template v-else-if="name === 'tree'">
      <ellipse cx="60" cy="110" rx="36" ry="5" fill="#d7eedf" />
      <rect x="53" y="92" width="14" height="16" rx="3" fill="#a5754a" />
      <path d="M60 14 L94 64 H26 Z" fill="#5aa874" />
      <path d="M60 36 L100 92 H20 Z" fill="#3f8a5a" />
      <path d="M60 14 L94 64 H26 Z" fill="#5aa874" opacity="0.9" />
      <path d="M36 80 Q60 70 86 82" stroke="#ffd0dc" stroke-width="4" fill="none" stroke-linecap="round" />
      <path d="M42 56 Q60 48 78 56" stroke="#ffd0dc" stroke-width="4" fill="none" stroke-linecap="round" />
      <circle cx="44" cy="84" r="5" fill="#c8203a" />
      <circle cx="74" cy="86" r="5" fill="#f6d48a" />
      <circle cx="60" cy="60" r="5" fill="#c8203a" />
      <circle cx="50" cy="44" r="4" fill="#f6d48a" />
      <template v-if="twinkle">
        <g v-for="(light, index) in TREE_LIGHTS" :key="index" class="tree-light" :style="{ animationDelay: `${index * 0.37}s` }">
          <circle :cx="light.x" :cy="light.y" r="5" :fill="light.color" opacity="0.35" />
          <circle :cx="light.x" :cy="light.y" r="2.2" :fill="light.color" />
        </g>
        <circle class="star-glow" cx="60" cy="15" r="13" fill="#f6d48a" />
      </template>
      <path d="M60 4 L63 12 L71 12 L65 17 L67 25 L60 20 L53 25 L55 17 L49 12 L57 12 Z" fill="#f6d48a" />
    </template>

    <template v-else-if="name === 'ornament'">
      <path d="M60 8 V24" stroke="#d9a43b" stroke-width="3" />
      <rect x="50" y="22" width="20" height="12" rx="3" fill="#d9a43b" />
      <circle cx="60" cy="72" r="40" fill="#c8203a" />
      <path d="M22 62 Q60 50 98 62" stroke="#ffd0dc" stroke-width="7" fill="none" />
      <path d="M24 86 Q60 98 96 86" stroke="#ffd0dc" stroke-width="7" fill="none" />
      <circle cx="44" cy="74" r="4" fill="#fff" />
      <circle cx="60" cy="76" r="4" fill="#fff" />
      <circle cx="76" cy="74" r="4" fill="#fff" />
      <ellipse cx="44" cy="50" rx="8" ry="5" fill="#fff" opacity="0.45" transform="rotate(-30 44 50)" />
    </template>

    <template v-else-if="name === 'snowflake'">
      <g stroke="#f78fab" stroke-width="6" stroke-linecap="round" fill="none">
        <path d="M60 12 V108" />
        <path d="M18 36 L102 84" />
        <path d="M18 84 L102 36" />
        <path d="M48 20 L60 32 L72 20" />
        <path d="M48 100 L60 88 L72 100" />
        <path d="M20 52 L36 46 L30 30" />
        <path d="M100 68 L84 74 L90 90" />
        <path d="M20 68 L36 74 L30 90" />
        <path d="M100 52 L84 46 L90 30" />
      </g>
      <circle cx="60" cy="60" r="8" fill="#fff" stroke="#f78fab" stroke-width="4" />
    </template>

    <template v-else-if="name === 'stocking'">
      <path d="M40 14 H80 V64 L92 78 C100 88 94 106 78 106 C70 106 64 100 58 94 L36 70 Z" fill="#c8203a" />
      <rect x="34" y="10" width="52" height="18" rx="9" fill="#fff" stroke="#ffd0dc" stroke-width="3" />
      <path d="M58 94 C64 100 70 106 78 106 C90 106 96 96 94 86 C84 90 70 88 60 80 Z" fill="#fff" opacity="0.9" />
      <circle cx="56" cy="48" r="4" fill="#ffd0dc" />
      <circle cx="68" cy="60" r="4" fill="#ffd0dc" />
      <circle cx="52" cy="66" r="3" fill="#ffd0dc" />
    </template>
  </svg>
</template>

<style scoped>
.festive {
  display: block;
  flex: none;
}

.tree-light { animation: light-twinkle 2.2s ease-in-out infinite; }

.star-glow {
  opacity: 0.25;
  transform-box: fill-box;
  transform-origin: center;
  animation: star-glow 3s ease-in-out infinite;
}

@keyframes light-twinkle {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.35; }
}

@keyframes star-glow {
  0%, 100% { opacity: 0.2; transform: scale(0.85); }
  50% { opacity: 0.55; transform: scale(1.15); }
}

@media (prefers-reduced-motion: reduce) {
  .tree-light,
  .star-glow { animation: none; }
}
</style>
