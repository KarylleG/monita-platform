<script setup lang="ts">
import type { PropType } from 'vue'
import type { AssignedRecipient } from '~~/shared/types/api'
import { Lock } from 'lucide-vue-next'

/**
 * The participant's recipient as returned by the backend:
 * { fullName, wishlist, dislikes, notes }. Emails are never included.
 */
defineProps({
  recipient: { type: Object as PropType<AssignedRecipient>, required: true },
  finalizedAt: { type: String as PropType<string | null>, default: '' }
})
</script>

<template>
  <BaseCard as="article" padding="lg" ribbon class="assignment-card" aria-labelledby="recipient-name">
    <div class="recipient-head">
      <div class="recipient-avatar" aria-hidden="true">
        {{ recipient.fullName.trim().charAt(0).toUpperCase() }}
      </div>
      <div>
        <p class="recipient-kicker">You are the Monito/Monita of</p>
        <h2 id="recipient-name" class="recipient-name" tabindex="-1">{{ recipient.fullName }}</h2>
        <p v-if="finalizedAt" class="recipient-meta muted">Drawn on {{ formatDateTime(finalizedAt) }}</p>
      </div>
    </div>

    <PreferenceDetails
      :wishlist="recipient.wishlist"
      :dislikes="recipient.dislikes"
      :notes="recipient.notes"
    />

    <template #footer>
      <p class="secret-note"><Lock :size="18" class="secret-icon" /> Keep it a secret until the gift exchange!</p>
    </template>
  </BaseCard>
</template>

<style scoped>
.recipient-head {
  display: flex;
  align-items: center;
  gap: 18px;
  margin-bottom: 24px;
}

.recipient-avatar {
  flex: none;
  display: grid;
  place-items: center;
  width: 72px;
  height: 72px;
  border-radius: 50%;
  background: linear-gradient(135deg, var(--red-500), var(--pink-400));
  color: var(--white);
  font-family: var(--font-display);
  font-size: 2rem;
  font-weight: 600;
  box-shadow: 0 0 0 5px var(--pink-100);
}

.recipient-kicker {
  margin: 0;
  font-weight: 700;
  color: var(--ink-muted);
}

.recipient-name {
  margin: 0;
  font-size: clamp(1.75rem, 5vw, 2.5rem);
  color: var(--red-600);
  overflow-wrap: anywhere;
}

.recipient-meta { margin: 0; font-size: 0.9rem; }

.secret-note {
  margin: 0;
  font-weight: 700;
  display: flex;
  align-items: center;
  gap: 8px;
}

.secret-icon { color: var(--red-500); }

@media (max-width: 520px) {
  .recipient-head { flex-direction: column; text-align: center; }
}
</style>
