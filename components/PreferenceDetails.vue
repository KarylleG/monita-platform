<script setup>
/**
 * Read-only view of a participant's gift preferences. Text is rendered with
 * interpolation (never v-html), so user content can never inject markup.
 */
defineProps({
  wishlist: { type: String, default: '' },
  dislikes: { type: String, default: '' },
  notes: { type: String, default: '' },
  headingLevel: { type: Number, default: 3 }
})

const sections = [
  { key: 'wishlist', label: 'Wishlist & gift preferences', icon: '🎁', empty: 'No wishlist shared yet.' },
  { key: 'dislikes', label: "Please don't give", icon: '🚫', empty: 'Nothing listed.' },
  { key: 'notes', label: 'Additional notes', icon: '📝', empty: 'No additional notes.' }
]
</script>

<template>
  <div class="prefs">
    <div v-for="section in sections" :key="section.key" class="pref" :class="`pref--${section.key}`">
      <component :is="`h${headingLevel}`" class="pref-label">
        <span aria-hidden="true">{{ section.icon }}</span> {{ section.label }}
      </component>
      <p v-if="$props[section.key]" class="pref-text">{{ $props[section.key] }}</p>
      <p v-else class="pref-text pref-text--empty">{{ section.empty }}</p>
    </div>
  </div>
</template>

<style scoped>
.prefs {
  display: grid;
  gap: 14px;
}

.pref {
  padding: 14px 16px;
  border-radius: var(--radius-md);
  background: var(--pink-50);
  border: 1px solid var(--border);
}

.pref--dislikes { background: #fff7f8; }
.pref--notes { background: var(--green-50); border-color: var(--green-100); }

.pref-label {
  margin: 0 0 6px;
  font-family: var(--font-body);
  font-size: 0.95rem;
  font-weight: 800;
  color: var(--ink);
}

.pref-text {
  margin: 0;
  white-space: pre-line;
  overflow-wrap: anywhere;
}

.pref-text--empty {
  color: var(--ink-muted);
  font-style: italic;
}
</style>
