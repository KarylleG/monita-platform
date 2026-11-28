<script setup>
import { Check, Copy, Link } from 'lucide-vue-next'

/**
 * The private invite for one event: the join link and the join code.
 * Anyone with either can register, so organizers share it only with the
 * people they want in the exchange.
 */
const props = defineProps({
  joinCode: { type: String, required: true },
  registrationOpen: { type: Boolean, default: true }
})

const notify = useNotify()
const origin = ref('')
const copied = ref(false)

const link = computed(() => joinEventUrl(props.joinCode, origin.value))

onMounted(() => {
  origin.value = window.location.origin
})

async function copyLink() {
  try {
    await navigator.clipboard.writeText(link.value)
    copied.value = true
    notify.success('Invite link copied. Share it with your participants!')
    setTimeout(() => { copied.value = false }, 2500)
  } catch {
    notify.error('Copying is blocked in this browser. Please copy the link manually.')
  }
}
</script>

<template>
  <BaseCard padding="md" class="invite">
    <template #header>
      <h2 class="card-title"><Link :size="20" class="title-icon" /> Invite participants</h2>
      <StatusBadge :tone="registrationOpen ? 'success' : 'warning'">
        {{ registrationOpen ? 'Registration open' : 'Registration closed' }}
      </StatusBadge>
    </template>

    <p class="muted invite-text">
      Share this private link with the people joining this exchange. They can also enter the event code on the
      registration page.
    </p>

    <label for="invite-link" class="invite-label">Invite link</label>
    <div class="invite-row">
      <input id="invite-link" class="invite-input" :value="link" readonly @focus="$event.target.select()">
      <BaseButton variant="secondary" @click="copyLink">
        <Check v-if="copied" :size="18" />
        <Copy v-else :size="18" />
        {{ copied ? 'Copied' : 'Copy link' }}
      </BaseButton>
    </div>

    <p class="code-line">
      Event code <strong class="code" :aria-label="joinCode.split('').join(' ')">{{ formatJoinCode(joinCode) }}</strong>
    </p>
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
.invite-label { display: block; font-weight: 800; margin-bottom: 6px; }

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

.code-line { margin: 14px 0 0; color: var(--ink-muted); }

.code {
  margin-left: 6px;
  padding: 4px 10px;
  border-radius: var(--radius-sm);
  background: var(--pink-100);
  color: var(--red-700);
  font-family: ui-monospace, 'Cascadia Mono', Consolas, monospace;
  letter-spacing: 0.08em;
}

@media (max-width: 520px) {
  .invite-row { flex-direction: column; align-items: stretch; }
}
</style>
