<script setup lang="ts">
import { Check, Copy, KeyRound, Link } from 'lucide-vue-next'

/**
 * How participants join one event: its memorable access code (e.g.
 * MERRY-4821) and the invite link that fills the code in for them. The code
 * only lets people register for this event; it never gives access to event
 * management, which needs the organizer's own sign-in.
 */
const props = defineProps({
  joinCode: { type: String, required: true },
  registrationOpen: { type: Boolean, default: true }
})

const notify = useNotify()
const origin = ref('')
type CopyKind = 'code' | 'link'
const copied = ref<CopyKind | ''>('')

const link = computed(() => joinEventUrl(props.joinCode, origin.value))

onMounted(() => {
  origin.value = window.location.origin
})

async function copy(kind: CopyKind) {
  const text = kind === 'code' ? props.joinCode : link.value
  try {
    await navigator.clipboard.writeText(text)
    copied.value = kind
    notify.success(kind === 'code' ? `Event code ${props.joinCode} copied.` : 'Invite link copied. Share it with your participants!')
    setTimeout(() => { if (copied.value === kind) copied.value = '' }, 2500)
  } catch {
    notify.error('Copying is blocked in this browser. Please copy it manually.')
  }
}
</script>

<template>
  <BaseCard padding="md" class="invite">
    <template #header>
      <h2 class="card-title"><KeyRound :size="20" class="title-icon" /> Event code</h2>
      <StatusBadge :tone="registrationOpen ? 'success' : 'warning'">
        {{ registrationOpen ? 'Registration open' : 'Registration closed' }}
      </StatusBadge>
    </template>

    <p class="muted invite-text">
      Participants sign in to their account (or create one) and enter this code to join this exchange. It stays
      the same even if you rename the event.
    </p>

    <div class="code-row">
      <strong id="event-code" class="code">{{ joinCode }}</strong>
      <BaseButton variant="secondary" aria-describedby="event-code" @click="copy('code')">
        <Check v-if="copied === 'code'" :size="18" />
        <Copy v-else :size="18" />
        {{ copied === 'code' ? 'Copied' : 'Copy code' }}
      </BaseButton>
    </div>

    <label for="invite-link" class="invite-label"><Link :size="16" /> Or share the invite link</label>
    <div class="invite-row">
      <input id="invite-link" class="invite-input" :value="link" readonly @focus="($event.target as HTMLInputElement).select()">
      <BaseButton variant="secondary" @click="copy('link')">
        <Check v-if="copied === 'link'" :size="18" />
        <Copy v-else :size="18" />
        {{ copied === 'link' ? 'Copied' : 'Copy link' }}
      </BaseButton>
    </div>
  </BaseCard>
</template>

<style scoped>
.card-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 1.3rem;
  margin: 0;
}

.title-icon { color: var(--red-500); }
.invite-text { margin-top: 0; }

.code-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  margin-bottom: 18px;
}

.code {
  padding: 8px 16px;
  border-radius: var(--radius-md);
  background: var(--pink-100);
  border: 2px dashed var(--pink-300);
  color: var(--red-700);
  font-family: var(--font-display);
  font-size: clamp(1.4rem, 4vw, 1.8rem);
  letter-spacing: 0.06em;
  overflow-wrap: anywhere;
}

.invite-label {
  display: flex;
  align-items: center;
  gap: 6px;
  font-weight: 800;
  margin-bottom: 6px;
}

.invite-label .lucide { color: var(--red-500); }

.invite-row {
  display: flex;
  gap: 8px;
  align-items: center;
}

.invite-input {
  flex: 1;
  min-width: 0;
  font: inherit;
  font-size: 0.95rem;
  padding: 10px 12px;
  border: 2px solid var(--border);
  border-radius: var(--radius-sm);
  background: var(--pink-50);
  color: var(--ink);
}

.invite-input:focus-visible { outline: none; border-color: var(--red-500); box-shadow: 0 0 0 4px var(--pink-100); }

@media (max-width: 520px) {
  .invite-row { flex-direction: column; align-items: stretch; }
}
</style>
