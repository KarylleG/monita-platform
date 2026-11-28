<script setup lang="ts">
/** Compact participant summary for the organizer's participant list. */
const props = defineProps({
  participant: { type: Object, required: true }
})

defineEmits(['view'])

const filledPreferences = computed(() =>
  ['wishlist', 'dislikes', 'notes'].filter((field) => props.participant[field]).length
)
</script>

<template>
  <article class="p-card">
    <div class="p-head">
      <span class="p-avatar" aria-hidden="true">{{ participant.fullName.charAt(0).toUpperCase() }}</span>
      <div class="p-ident">
        <h3 class="p-name">{{ participant.fullName }}</h3>
        <p class="p-email">{{ participant.email }}</p>
      </div>
    </div>

    <p class="p-wishlist" :class="{ 'p-wishlist--empty': !participant.wishlist }">
      {{ participant.wishlist || 'No wishlist shared yet.' }}
    </p>

    <div class="p-foot">
      <span class="p-meta">
        Joined {{ formatDate(participant.createdAt) }} · {{ filledPreferences }}/3 preferences
      </span>
      <BaseButton size="sm" variant="secondary" @click="$emit('view', participant)">
        View details<span class="sr-only"> for {{ participant.fullName }}</span>
      </BaseButton>
    </div>
  </article>
</template>

<style scoped>
.p-card {
  display: flex;
  flex-direction: column;
  gap: 12px;
  height: 100%;
  padding: 18px;
  background: var(--white);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
  transition: box-shadow 0.2s ease, transform 0.2s ease;
}

.p-card:hover {
  box-shadow: var(--shadow-md);
  transform: translateY(-2px);
}

.p-head {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.p-avatar {
  flex: none;
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  border-radius: 50%;
  background: var(--pink-100);
  color: var(--red-600);
  font-family: var(--font-display);
  font-weight: 600;
  font-size: 1.2rem;
}

.p-ident { min-width: 0; }

.p-name {
  margin: 0;
  font-size: 1.1rem;
  overflow-wrap: anywhere;
}

.p-email {
  margin: 0;
  font-size: 0.9rem;
  color: var(--ink-muted);
  overflow-wrap: anywhere;
}

.p-wishlist {
  flex: 1;
  margin: 0;
  padding: 10px 12px;
  border-radius: var(--radius-md);
  background: var(--pink-50);
  font-size: 0.95rem;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
  white-space: pre-line;
  overflow-wrap: anywhere;
}

.p-wishlist--empty { color: var(--ink-muted); font-style: italic; }

.p-foot {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.p-meta { font-size: 0.85rem; color: var(--ink-muted); }
</style>
