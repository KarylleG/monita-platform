<script setup lang="ts">
/**
 * Soft, decorative falling snow. Positions are fixed (not random) so server
 * and client render identical markup. Hidden for reduced-motion users.
 */
const props = defineProps({
  count: { type: Number, default: 18 }
})

const flakes = computed(() =>
  Array.from({ length: props.count }, (_, index) => ({
    id: index,
    left: `${(index * 37) % 100}%`,
    size: `${6 + ((index * 7) % 10)}px`,
    duration: `${9 + ((index * 5) % 9)}s`,
    delay: `-${(index * 3) % 12}s`,
    drift: `${((index % 5) - 2) * 14}px`
  }))
)
</script>

<template>
  <div class="snowfall" aria-hidden="true">
    <span
      v-for="flake in flakes"
      :key="flake.id"
      class="flake"
      :style="{
        left: flake.left,
        width: flake.size,
        height: flake.size,
        animationDuration: flake.duration,
        animationDelay: flake.delay,
        '--drift': flake.drift
      }"
    />
  </div>
</template>

<style scoped>
.snowfall {
  position: absolute;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
}

.flake {
  position: absolute;
  top: -20px;
  border-radius: 50%;
  background: var(--white);
  box-shadow: 0 0 6px rgba(247, 143, 171, 0.6);
  opacity: 0.85;
  animation-name: fall;
  animation-timing-function: linear;
  animation-iteration-count: infinite;
}

@keyframes fall {
  to { transform: translate(var(--drift), 110vh); }
}

@media (prefers-reduced-motion: reduce) {
  .snowfall { display: none; }
}
</style>
