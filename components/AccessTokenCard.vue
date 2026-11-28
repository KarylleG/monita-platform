<script setup>
import { Check, Copy, Download, PartyPopper } from 'lucide-vue-next'

/**
 * Shows the participant's access key right after registration.
 * The backend returns it exactly once and only stores its hash, so the
 * participant must save it before continuing; nothing here can recover it.
 */
const props = defineProps({
  token: { type: String, required: true },
  name: { type: String, required: true }
})

const emit = defineEmits(['continue'])

const notify = useNotify()
const revealed = ref(false)
const saved = ref(false)
const remember = ref(false)
const copied = ref(false)

const masked = computed(() => '•'.repeat(Math.min(props.token.length, 32)))

async function copyToken() {
  try {
    await navigator.clipboard.writeText(props.token)
    copied.value = true
    notify.success('Access key copied to your clipboard.')
    setTimeout(() => { copied.value = false }, 2500)
  } catch {
    revealed.value = true
    notify.error('Copying is blocked in this browser. Please select the key and copy it manually.')
  }
}

function downloadToken() {
  const text = [
    'Monita Platform access key',
    `Participant: ${props.name}`,
    '',
    props.token,
    '',
    'Keep this key private. You need it to sign in and see your Monito/Monita.'
  ].join('\n')
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'monita-access-key.txt'
  link.click()
  URL.revokeObjectURL(url)
}
</script>

<template>
  <div class="token-card">
    <div class="token-hero">
      <FestiveIllustration name="gift" :size="88" />
      <div>
        <h2>You're on the list, {{ name }}! <PartyPopper class="inline-icon" /></h2>
        <p class="muted">Here is your personal access key. You'll use it to sign in and reveal your Monito or Monita.</p>
      </div>
    </div>

    <AlertMessage tone="warning" title="Save this key now">
      It is shown <strong>only once</strong> and cannot be recovered. Copy it or download it before you continue.
    </AlertMessage>

    <div class="token-box">
      <label for="access-token" class="token-label">Your access key</label>
      <div class="token-row">
        <input
          id="access-token"
          class="token-value"
          :value="revealed ? token : masked"
          readonly
          spellcheck="false"
          @focus="revealed && $event.target.select()"
        >
        <BaseButton variant="ghost" size="sm" :aria-pressed="revealed ? 'true' : 'false'" @click="revealed = !revealed">
          {{ revealed ? 'Hide' : 'Show' }}
        </BaseButton>
      </div>
      <div class="token-actions">
        <BaseButton variant="secondary" @click="copyToken">
          <Check v-if="copied" :size="18" />
          <Copy v-else :size="18" />
          {{ copied ? 'Copied' : 'Copy key' }}
        </BaseButton>
        <BaseButton variant="secondary" @click="downloadToken">
          <Download :size="18" />
          Download as text file
        </BaseButton>
      </div>
    </div>

    <div class="token-checks">
      <label class="check">
        <input v-model="saved" type="checkbox">
        <span>I have saved my access key somewhere safe.</span>
      </label>
      <label class="check">
        <input v-model="remember" type="checkbox">
        <span>Keep me signed in on this device <span class="muted">(only on a personal device)</span></span>
      </label>
    </div>

    <BaseButton size="lg" block :disabled="!saved" @click="emit('continue', { remember })">
      Continue to my dashboard
    </BaseButton>
    <p v-if="!saved" class="continue-hint muted">Tick the first box to continue.</p>
  </div>
</template>

<style scoped>
.token-card {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.token-hero {
  display: flex;
  align-items: center;
  gap: 20px;
}

.token-hero h2 { margin-bottom: 4px; }
.token-hero p { margin: 0; }

.token-box {
  padding: 18px;
  border-radius: var(--radius-md);
  background: var(--pink-50);
  border: 2px dashed var(--pink-300);
}

.token-label { display: block; font-weight: 800; margin-bottom: 8px; }

.token-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.token-value {
  flex: 1;
  min-width: 0;
  font-family: ui-monospace, 'Cascadia Mono', Consolas, monospace;
  font-size: 0.95rem;
  padding: 12px;
  border: 2px solid var(--border);
  border-radius: var(--radius-sm);
  background: var(--white);
  color: var(--ink);
}

.token-value:focus-visible { outline: none; border-color: var(--red-500); box-shadow: 0 0 0 4px var(--pink-100); }

.token-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 12px;
}

.token-checks {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.check {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  font-weight: 600;
  cursor: pointer;
}

.check input {
  flex: none;
  width: 20px;
  height: 20px;
  margin-top: 3px;
  accent-color: var(--red-500);
}

.check input:focus-visible { box-shadow: var(--focus-ring); }

.continue-hint { margin: -8px 0 0; text-align: center; font-size: 0.9rem; }

@media (max-width: 520px) {
  .token-hero { flex-direction: column; text-align: center; }
  .token-actions :deep(.btn) { flex: 1 1 100%; }
}
</style>
