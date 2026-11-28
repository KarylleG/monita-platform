<script setup lang="ts">
/**
 * One-shot festive confetti burst. Purely decorative and fully hidden for
 * users who prefer reduced motion. Pieces use fixed, deterministic values so
 * server and client markup always match.
 */
const props = defineProps({
  pieces: { type: Number, default: 36 }
})

const COLORS = ['#c8203a', '#f78fab', '#3f8a5a', '#f6d48a', '#ffd0dc', '#ffffff']

const confetti = computed(() =>
  Array.from({ length: props.pieces }, (_, index) => {
    const angle = (index / props.pieces) * Math.PI * 2
    const distance = 140 + ((index * 53) % 160)
    return {
      id: index,
      color: COLORS[index % COLORS.length],
      x: `${Math.round(Math.cos(angle) * distance)}px`,
      y: `${Math.round(Math.sin(angle) * distance * 0.8 - 60)}px`,
      rotate: `${(index * 47) % 360}deg`,
      delay: `${(index % 6) * 30}ms`,
      round: index % 3 === 0
    }
  })
)
</script>

<template>
  <div class="confetti" aria-hidden="true">
    <span
      v-for="piece in confetti"
      :key="piece.id"
      class="piece"
      :class="{ 'piece--round': piece.round }"
      :style="{
        background: piece.color,
        '--x': piece.x,
        '--y': piece.y,
        '--r': piece.rotate,
        animationDelay: piece.delay
      }"
    />
  </div>
</template>

<style scoped>
.confetti {
  position: absolute;
  top: 30%;
  left: 50%;
  width: 0;
  height: 0;
  pointer-events: none;
  z-index: 5;
}

.piece {
  position: absolute;
  width: 10px;
  height: 14px;
  border-radius: 2px;
  opacity: 0;
  box-shadow: 0 0 0 1px rgba(58, 37, 48, 0.06);
  animation: burst 1.6s cubic-bezier(0.2, 0.7, 0.3, 1) forwards;
}

.piece--round { border-radius: 50%; width: 10px; height: 10px; }

@keyframes burst {
  0% { opacity: 1; transform: translate(0, 0) rotate(0) scale(0.6); }
  70% { opacity: 1; }
  100% { opacity: 0; transform: translate(var(--x), calc(var(--y) + 120px)) rotate(var(--r)) scale(1); }
}

@media (prefers-reduced-motion: reduce) {
  .confetti { display: none; }
}
</style>
