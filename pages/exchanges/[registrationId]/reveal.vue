<script setup lang="ts">
import type { GiverAssignment } from '~~/shared/types/api'
import { Sparkle, Sparkles } from 'lucide-vue-next'

/**
 * Shows the signed-in participant's assignment for ONE of their gift
 * exchanges. The recipient comes exclusively from
 * GET /api/participant/events/:registrationId/assignment, which only answers
 * for the caller's own registration, so no other participant's (or other
 * event's) assignment can be shown here. Nothing is drawn on the client.
 */
definePageMeta({ middleware: 'participant' })
useSeoMeta({ title: 'Reveal my Monito/Monita' })

const api = useApi()
const auth = useAuth()
const route = useRoute()
const registrationId = computed(() => String(route.params.registrationId))
const exchangePath = computed(() => `/exchanges/${registrationId.value}`)

// 'loading' | 'pending' | 'ready' | 'error'
const state = ref<'loading' | 'pending' | 'ready' | 'error'>('loading')
const assignment = ref<GiverAssignment | null>(null)
const errorMessage = ref('')
const unwrapped = ref(false)
const unwrapping = ref(false)
const revealedRef = ref<HTMLElement | null>(null)
let unwrapTimer: ReturnType<typeof setTimeout> | undefined

const UNWRAP_DURATION_MS = 900

async function load() {
  state.value = 'loading'
  errorMessage.value = ''
  try {
    assignment.value = await api.participant.assignment(registrationId.value)
    state.value = 'ready'
  } catch (caught) {
    const error = toApiError(caught)
    if (await auth.handleAuthError(error, 'participant')) return
    if (error.code === 'REGISTRATION_NOT_FOUND') {
      errorMessage.value = 'This gift exchange is not in your account.'
      state.value = 'error'
    } else if (error.status === 404) {
      state.value = 'pending'
    } else {
      errorMessage.value = error.message
      state.value = 'error'
    }
  }
}

async function finishUnwrap() {
  unwrapping.value = false
  unwrapped.value = true
  await nextTick()
  // Move focus to the recipient's name so keyboard and screen reader users land on the reveal.
  revealedRef.value?.querySelector<HTMLElement>('#recipient-name')?.focus()
}

function unwrap() {
  if (unwrapping.value || unwrapped.value) return
  const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  if (reduceMotion) {
    void finishUnwrap()
    return
  }
  unwrapping.value = true
  unwrapTimer = setTimeout(finishUnwrap, UNWRAP_DURATION_MS)
}

onMounted(load)
onBeforeUnmount(() => clearTimeout(unwrapTimer))
</script>

<template>
  <div class="container page reveal-page">
    <div v-if="state === 'loading'" class="center-state">
      <LoadingSpinner size="lg" label="Checking the North Pole for your assignment…" />
    </div>

    <BaseCard v-else-if="state === 'pending'" padding="lg" class="center-card">
      <FestiveIllustration name="tree" :size="140" class="center-art" />
      <h1>The names haven't been drawn yet</h1>
      <p class="muted">
        Your Monito or Monita will appear here as soon as the organizer runs the draw.
        In the meantime, make sure your wishlist is up to date!
      </p>
      <div class="center-actions">
        <BaseButton :to="exchangePath">Back to this exchange</BaseButton>
        <BaseButton variant="secondary" @click="load">Check again</BaseButton>
      </div>
    </BaseCard>

    <BaseCard v-else-if="state === 'error'" padding="lg" class="center-card">
      <AlertMessage tone="error" title="We couldn't load your assignment">
        {{ errorMessage }}
      </AlertMessage>
      <div class="center-actions">
        <BaseButton @click="load">Try again</BaseButton>
        <BaseButton to="/dashboard" variant="secondary">My gift exchanges</BaseButton>
      </div>
    </BaseCard>

    <template v-else-if="state === 'ready'">
      <section v-if="!unwrapped" class="gift-stage" aria-labelledby="unwrap-title">
        <span class="eyebrow">Your Monito/Monita is ready</span>
        <h1 id="unwrap-title">Who will you be gifting this Christmas?</h1>
        <p class="muted">Make sure nobody is peeking over your shoulder…</p>
        <button
          type="button"
          class="gift-button"
          :class="{ 'gift-button--unwrapping': unwrapping }"
          :aria-busy="unwrapping ? 'true' : undefined"
          @click="unwrap"
        >
          <span class="gift-art">
            <FestiveIllustration name="gift" :size="200" />
            <Sparkles :size="24" class="sparkle sparkle--1" />
            <Sparkle :size="24" class="sparkle sparkle--2" />
            <Sparkle :size="20" class="sparkle sparkle--3" />
          </span>
          <span class="gift-cta">{{ unwrapping ? 'Unwrapping…' : 'Tap to unwrap' }}</span>
        </button>
      </section>

      <section v-else-if="assignment" ref="revealedRef" class="revealed">
        <ConfettiBurst />
        <AssignmentCard :recipient="assignment.recipient" :finalized-at="assignment.finalizedAt" />
        <div class="center-actions">
          <BaseButton to="/dashboard" variant="secondary">My gift exchanges</BaseButton>
        </div>
      </section>
    </template>
  </div>
</template>

<style scoped>
.center-state {
  display: grid;
  place-items: center;
  min-height: 45vh;
}

.center-card {
  max-width: 620px;
  margin: 0 auto;
  text-align: center;
}

.center-art { margin: 0 auto 16px; }

.center-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 12px;
  margin-top: 24px;
}

.gift-stage {
  text-align: center;
  max-width: 640px;
  margin: 0 auto;
}

.gift-button {
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  margin-top: 16px;
  padding: 24px 32px;
  border: none;
  border-radius: var(--radius-lg);
  background: transparent;
  cursor: pointer;
  font: inherit;
}

.gift-button:hover { background: var(--pink-50); }
.gift-button:focus-visible { box-shadow: var(--focus-ring); border-radius: var(--radius-lg); }

.gift-cta {
  padding: 10px 24px;
  border-radius: var(--radius-pill);
  background: var(--red-500);
  color: var(--white);
  font-family: var(--font-display);
  font-weight: 600;
  font-size: 1.15rem;
}

.gift-art {
  position: relative;
  display: block;
  animation: float 3s ease-in-out infinite;
}

.gift-button--unwrapping .gift-art {
  animation: shake 0.3s ease-in-out 2, pop 0.3s ease-in 0.6s forwards;
}

.sparkle {
  position: absolute;
  color: var(--gold-500);
  animation: twinkle 1.8s ease-in-out infinite;
}

.sparkle--1 { top: 6%; left: 4%; }
.sparkle--2 { top: 18%; right: 0; animation-delay: 0.6s; }
.sparkle--3 { bottom: 12%; left: 10%; animation-delay: 1.2s; color: var(--red-500); }

.revealed {
  position: relative;
  max-width: 760px;
  margin: 0 auto;
  animation: rise 0.5s ease-out;
}

.revealed :deep(#recipient-name) { outline: none; }

@keyframes float {
  50% { transform: translateY(-10px); }
}

@keyframes shake {
  0%, 100% { transform: rotate(0); }
  25% { transform: rotate(-8deg); }
  75% { transform: rotate(8deg); }
}

@keyframes pop {
  to { transform: scale(1.25); opacity: 0; }
}

@keyframes twinkle {
  50% { opacity: 0.2; transform: scale(0.7); }
}

@keyframes rise {
  from { opacity: 0; transform: translateY(20px) scale(0.97); }
}

@media (prefers-reduced-motion: reduce) {
  .gift-art,
  .sparkle,
  .revealed { animation: none !important; }
}
</style>
