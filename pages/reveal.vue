<script setup>
/**
 * Shows the signed-in participant's own assignment. The recipient comes
 * exclusively from GET /api/participants/me/assignment, which resolves the
 * participant from their token, so no other participant's assignment can
 * be requested from this page. Nothing is ever drawn on the client.
 */
definePageMeta({ middleware: 'participant' })
useSeoMeta({ title: 'Reveal my Monito/Monita' })

const api = useApi()
const auth = useAuth()

// 'loading' | 'pending' | 'ready' | 'error'
const state = ref('loading')
const assignment = ref(null)
const errorMessage = ref('')
const unwrapped = ref(false)

async function load() {
  state.value = 'loading'
  errorMessage.value = ''
  try {
    assignment.value = await api.participants.myAssignment(auth.participantToken.value)
    state.value = 'ready'
  } catch (error) {
    if (await auth.handleAuthError(error, 'participant')) return
    if (error.status === 404) {
      state.value = 'pending'
    } else {
      errorMessage.value = error.message
      state.value = 'error'
    }
  }
}

function unwrap() {
  unwrapped.value = true
}

onMounted(load)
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
        <BaseButton to="/dashboard">Back to my dashboard</BaseButton>
        <BaseButton variant="secondary" @click="load">Check again</BaseButton>
      </div>
    </BaseCard>

    <BaseCard v-else-if="state === 'error'" padding="lg" class="center-card">
      <AlertMessage tone="error" title="We couldn't load your assignment">
        {{ errorMessage }}
      </AlertMessage>
      <div class="center-actions">
        <BaseButton @click="load">Try again</BaseButton>
        <BaseButton to="/dashboard" variant="secondary">Back to my dashboard</BaseButton>
      </div>
    </BaseCard>

    <template v-else-if="state === 'ready'">
      <section v-if="!unwrapped" class="gift-stage" aria-labelledby="unwrap-title">
        <span class="eyebrow">Your Monito/Monita is ready</span>
        <h1 id="unwrap-title">Who will you be gifting this Christmas?</h1>
        <p class="muted">Make sure nobody is peeking over your shoulder…</p>
        <button type="button" class="gift-button" @click="unwrap">
          <FestiveIllustration name="gift" :size="200" />
          <span class="gift-cta">Tap to unwrap</span>
        </button>
      </section>

      <section v-else class="revealed" aria-live="polite">
        <AssignmentCard :recipient="assignment.recipient" :finalized-at="assignment.finalizedAt" />
        <div class="center-actions">
          <BaseButton to="/dashboard" variant="secondary">Back to my dashboard</BaseButton>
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

.revealed {
  max-width: 760px;
  margin: 0 auto;
}
</style>
