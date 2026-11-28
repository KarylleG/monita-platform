<script setup lang="ts">
import type { OrganizerAssignments } from '~~/shared/types/api'
import { TreePine } from 'lucide-vue-next'

/**
 * Festive confirmation shown after a successful draw. The status is read
 * from the backend, so the page only celebrates assignments that exist.
 */
definePageMeta({ middleware: 'organizer' })
useSeoMeta({ title: 'Assignments complete' })

const api = useApi()
const auth = useAuth()
const notify = useNotify()
const route = useRoute()

const eventId = computed(() => String(route.params.eventId))
const notFound = ref(false)
const loading = ref(true)
const errorMessage = ref('')
const draw = ref<OrganizerAssignments | null>(null)
const signInUrl = ref('/login')

const steps = [
  { title: 'Sign in', text: 'Open the participant sign-in page and sign in with the email and password of their participant account.' },
  { title: 'Open “My Monito/Monita”', text: 'The dashboard now shows that their assignment is ready to reveal.' },
  { title: 'Unwrap the gift', text: 'Tap the gift to reveal who they are buying for, plus that person’s wishlist and notes.' },
  { title: 'Keep it secret', text: 'No peeking or sharing until the gift exchange day!' }
]

async function load() {
  loading.value = true
  errorMessage.value = ''
  try {
    draw.value = await api.organizer.assignments(eventId.value)
  } catch (caught) {
    const error = toApiError(caught)
    if (await auth.handleAuthError(error, 'organizer')) return
    if (error.code === 'EVENT_NOT_FOUND') notFound.value = true
    else errorMessage.value = error.message
  } finally {
    loading.value = false
  }
}

async function copyLink() {
  try {
    await navigator.clipboard.writeText(signInUrl.value)
    notify.success('Sign-in link copied. Share it with your participants!')
  } catch {
    notify.error('Copying is blocked in this browser. Please copy the link manually.')
  }
}

onMounted(() => {
  signInUrl.value = `${window.location.origin}/login`
  load()
})
</script>

<template>
  <div class="container page complete-page">
    <div v-if="loading" class="center-state">
      <LoadingSpinner size="lg" label="Confirming the draw…" />
    </div>

    <AlertMessage v-else-if="notFound" tone="error" title="Event not found">
      This event does not exist, or it belongs to another organizer.
      <template #action>
        <BaseButton size="sm" variant="secondary" to="/organizer">Back to my events</BaseButton>
      </template>
    </AlertMessage>

    <AlertMessage v-else-if="errorMessage" tone="error" title="We couldn't confirm the draw">
      {{ errorMessage }}
      <template #action>
        <BaseButton size="sm" variant="secondary" @click="load">Try again</BaseButton>
      </template>
    </AlertMessage>

    <BaseCard v-else-if="draw && !draw.finalized" padding="lg" class="not-yet">
      <FestiveIllustration name="ornament" :size="96" class="center-art" />
      <h1>No assignments yet</h1>
      <p class="muted">Names haven't been drawn, or the draw was reset. Head to assignments to run the draw.</p>
      <BaseButton :to="organizerEventPath(eventId, '/assignments')">Go to assignments</BaseButton>
    </BaseCard>

    <template v-else-if="draw">
      <section class="celebrate" aria-labelledby="complete-title">
        <SnowfallBackground :count="14" />
        <ConfettiBurst :pieces="44" />
        <div class="celebrate-art" aria-hidden="true">
          <FestiveIllustration name="ornament" :size="80" class="art-left" />
          <FestiveIllustration name="gift" :size="150" />
          <FestiveIllustration name="tree" :size="96" class="art-right" />
        </div>
        <span class="eyebrow">Ho ho ho!</span>
        <h1 id="complete-title">Assignments complete! <TreePine class="inline-icon" /></h1>
        <p class="lead">
          Every participant now has a Monito or Monita. The draw has been saved and registration is
          closed so the pairings stay complete.
        </p>
        <div class="confirm-pills">
          <StatusBadge tone="success">{{ draw.assignmentCount }} assignments generated</StatusBadge>
          <StatusBadge tone="neutral">Drawn {{ formatDateTime(draw.finalizedAt) }}</StatusBadge>
        </div>
      </section>

      <div class="complete-grid">
        <BaseCard padding="lg">
          <template #header>
            <h2 class="card-title">What participants do next</h2>
          </template>
          <ol class="next-steps">
            <li v-for="(step, index) in steps" :key="step.title">
              <span class="step-num" aria-hidden="true">{{ index + 1 }}</span>
              <div>
                <h3 class="step-title">{{ step.title }}</h3>
                <p class="muted">{{ step.text }}</p>
              </div>
            </li>
          </ol>
        </BaseCard>

        <BaseCard padding="lg" class="share-card">
          <template #header>
            <h2 class="card-title">Let everyone know</h2>
          </template>
          <p class="muted">Share the sign-in link with your participants so they can reveal their assignment.</p>
          <label for="share-link" class="share-label">Participant sign-in link</label>
          <input id="share-link" class="share-input" :value="signInUrl" readonly @focus="($event.target as HTMLInputElement).select()">
          <div class="share-actions">
            <BaseButton @click="copyLink">Copy link</BaseButton>
            <BaseButton :to="organizerEventPath(eventId)" variant="secondary">Back to overview</BaseButton>
          </div>
        </BaseCard>
      </div>
    </template>
  </div>
</template>

<style scoped>
.center-state {
  display: grid;
  place-items: center;
  min-height: 45vh;
}

.not-yet {
  max-width: 600px;
  margin: 0 auto;
  text-align: center;
}

.center-art { margin: 0 auto 12px; }

.celebrate {
  position: relative;
  overflow: hidden;
  text-align: center;
  padding: clamp(28px, 5vw, 48px) 16px;
  margin-bottom: 28px;
  border-radius: var(--radius-lg);
  background: linear-gradient(160deg, var(--pink-100), var(--white) 55%, var(--green-50));
  border: 1px solid var(--border);
  box-shadow: var(--shadow-md);
}

.celebrate-art {
  position: relative;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  gap: 12px;
  margin-bottom: 16px;
}

.art-left { animation: sway 4s ease-in-out infinite; transform-origin: top center; }
.art-right { animation: sway 5s ease-in-out infinite reverse; transform-origin: bottom center; }

.celebrate h1 { position: relative; }

.lead {
  position: relative;
  max-width: 60ch;
  margin: 0 auto 16px;
  font-size: 1.1rem;
  color: var(--ink-muted);
}

.confirm-pills {
  position: relative;
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
}

.complete-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr);
  gap: 20px;
  align-items: start;
}

.card-title { font-size: 1.35rem; }

.next-steps {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.next-steps li {
  display: flex;
  gap: 14px;
}

.step-num {
  flex: none;
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  background: var(--red-500);
  color: var(--white);
  font-family: var(--font-display);
  font-weight: 600;
}

.step-title { margin: 4px 0 2px; font-size: 1.05rem; }
.next-steps p { margin: 0; }

.share-label { display: block; font-weight: 800; margin-bottom: 6px; }

.share-input {
  width: 100%;
  font: inherit;
  padding: 10px 14px;
  border: 2px solid var(--border);
  border-radius: var(--radius-sm);
  background: var(--pink-50);
  color: var(--ink);
}

.share-input:focus-visible {
  outline: none;
  border-color: var(--red-500);
  box-shadow: 0 0 0 4px var(--pink-100);
}

.share-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 16px;
}

@media (max-width: 860px) {
  .complete-grid { grid-template-columns: 1fr; }
}

@media (max-width: 480px) {
  .celebrate-art :deep(svg:first-child),
  .celebrate-art :deep(svg:last-child) { width: 56px; height: 56px; }
  .share-actions :deep(.btn) { width: 100%; }
}

@keyframes sway {
  50% { transform: rotate(6deg); }
}

@media (prefers-reduced-motion: reduce) {
  .art-left,
  .art-right { animation: none !important; }
}
</style>
