<script setup>
import { Check, Copy, Download, PartyPopper } from 'lucide-vue-next'

/**
 * Shows the participant's personal access code (e.g. GIFT-7319) right after
 * registration. The backend returns it exactly once and only stores its
 * hash, so the participant must save it before continuing; nothing here can
 * recover it. Together with their email it is how they sign in later.
 *
 * This is NOT the event code they used to join, and the session token the
 * browser keeps is never shown here.
 */
const props = defineProps({
  code: { type: String, required: true },
  name: { type: String, required: true },
  email: { type: String, default: '' },
  eventName: { type: String, default: '' }
})

const emit = defineEmits(['continue'])

const notify = useNotify()
const revealed = ref(false)
const saved = ref(false)
const remember = ref(false)
const copied = ref(false)

const masked = computed(() => '•'.repeat(props.code.length))

async function copyCode() {
  try {
    await navigator.clipboard.writeText(props.code)
    copied.value = true
    notify.success('Personal access code copied to your clipboard.')
    setTimeout(() => { copied.value = false }, 2500)
  } catch {
    revealed.value = true
    notify.error('Copying is blocked in this browser. Please select the code and copy it manually.')
  }
}

function downloadCode() {
  const text = [
    'Monita Platform personal access code',
    '',
    `Participant: ${props.name}`,
    ...(props.eventName ? [`Gift exchange: ${props.eventName}`] : []),
    ...(props.email ? [`Sign-in email: ${props.email}`] : []),
    `Personal access code: ${props.code}`,
    '',
    'To sign in and reveal your Monito/Monita, open the participant sign-in page',
    'and enter your email address together with this personal access code.',
    'Keep it private: anyone with your email and this code can see who you are gifting.',
    'This is not the event code you used to join the exchange.'
  ].join('\n')
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'monita-personal-access-code.txt'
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
        <p class="muted">
          Here is your personal access code. Sign in later with your email address and this code to see your
          dashboard and reveal your Monito or Monita.
        </p>
      </div>
    </div>

    <AlertMessage tone="warning" title="Save this code now">
      It is shown <strong>only once</strong> and cannot be recovered. Copy it or download it before you continue.
    </AlertMessage>

    <div class="token-box">
      <label for="access-token" class="token-label">Your personal access code</label>
      <div class="token-row">
        <input
          id="access-token"
          class="token-value"
          :value="revealed ? code : masked"
          readonly
          spellcheck="false"
          @focus="revealed && $event.target.select()"
        >
        <BaseButton variant="ghost" size="sm" :aria-pressed="revealed ? 'true' : 'false'" @click="revealed = !revealed">
          {{ revealed ? 'Hide' : 'Show' }}
        </BaseButton>
      </div>
      <div class="token-actions">
        <BaseButton variant="secondary" @click="copyCode">
          <Check v-if="copied" :size="18" />
          <Copy v-else :size="18" />
          {{ copied ? 'Copied' : 'Copy code' }}
        </BaseButton>
        <BaseButton variant="secondary" @click="downloadCode">
          <Download :size="18" />
          Download as text file
        </BaseButton>
      </div>
    </div>

    <div class="token-checks">
      <label class="check">
        <input v-model="saved" type="checkbox">
        <span>I have saved my personal access code somewhere safe.</span>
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
  font-size: 1.15rem;
  font-weight: 700;
  letter-spacing: 0.08em;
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
