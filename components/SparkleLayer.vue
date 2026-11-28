<script setup lang="ts">
/**
 * Draws the sparkle bursts requested through useSparkles(). Fixed over the
 * viewport, below the navbar and notifications, and never takes the pointer.
 */
const { bursts } = useSparkles()
</script>

<template>
  <div class="sparkle-layer" aria-hidden="true">
    <span
      v-for="burst in bursts"
      :key="burst.id"
      class="burst"
      :style="{ left: `${burst.x}px`, top: `${burst.y}px` }"
    >
      <span
        v-for="piece in burst.pieces"
        :key="piece.id"
        class="piece"
        :class="{ 'piece--star': piece.star }"
        :style="{ '--dx': piece.dx, '--dy': piece.dy, width: piece.size, height: piece.size, background: piece.color }"
      />
    </span>
  </div>
</template>

<style scoped>
.sparkle-layer {
  position: fixed;
  inset: 0;
  z-index: 30;
  overflow: hidden;
  pointer-events: none;
}

.burst {
  position: absolute;
  width: 0;
  height: 0;
}

.piece {
  position: absolute;
  left: 0;
  top: 0;
  margin: -4px 0 0 -4px;
  border-radius: 50%;
  opacity: 0;
  box-shadow: 0 0 6px rgba(246, 212, 138, 0.7);
  animation: sparkle-out 0.85s cubic-bezier(0.2, 0.7, 0.3, 1) forwards;
}

.piece--star {
  border-radius: 0;
  box-shadow: none;
  clip-path: polygon(50% 0, 62% 38%, 100% 50%, 62% 62%, 50% 100%, 38% 62%, 0 50%, 38% 38%);
}

@keyframes sparkle-out {
  0% { opacity: 1; transform: translate(0, 0) scale(0.3) rotate(0); }
  60% { opacity: 1; }
  100% { opacity: 0; transform: translate(var(--dx), var(--dy)) scale(1) rotate(90deg); }
}

@media (prefers-reduced-motion: reduce) {
  .sparkle-layer { display: none; }
}
</style>
