<script setup lang="ts">
import type { EventSummary, OrganizerAssignments } from '~~/shared/types/api'
import { ArrowRight, Dices, Gift } from 'lucide-vue-next'

/**
 * Organizer assignment management. The draw itself always happens on the
 * server (POST /api/organizer/assignments); this page only triggers it,
 * displays the stored result and can reset it.
 */
definePageMeta({ middleware: 'organizer' })
useSeoMeta({ title: 'Assignments' })

const api = useApi()
const auth = useAuth()
const notify = useNotify()
const router = useRouter()
const route = useRoute()

const eventId = computed(() => String(route.params.eventId))
const notFound = ref(false)
const loading = ref(true)
const errorMessage = ref('')
const summary = ref<EventSummary | null>(null)
const draw = ref<OrganizerAssignments | null>(null)

const showPairs = ref(false)
const pairSearch = ref('')

const confirmGenerate = ref(false)
const generating = ref(false)
const confirmReset = ref(false)
const resetting = ref(false)
const actionError = ref<FormAlert | null>(null)

const finalized = computed(() => Boolean(draw.value?.finalized))

const filteredPairs = computed(() => {
  const pairs = draw.value?.assignments ?? []
  const term = pairSearch.value.trim().toLowerCase()
  if (!term) return pairs
  return pairs.filter(({ giver, receiver }) =>
    [giver?.fullName, giver?.email, receiver?.fullName, receiver?.email]
      .some((value) => String(value ?? '').toLowerCase().includes(term))
  )
})

async function load() {
  loading.value = true
  errorMessage.value = ''
  try {
    const [eventResult, drawResult] = await Promise.all([
      api.organizer.event(eventId.value),
      api.organizer.assignments(eventId.value)
    ])
    summary.value = eventResult.event
    draw.value = drawResult
  } catch (caught) {
    const error = toApiError(caught)
    if (await auth.handleAuthError(error, 'organizer')) return
    if (error.code === 'EVENT_NOT_FOUND') notFound.value = true
    else errorMessage.value = error.message
  } finally {
    loading.value = false
  }
}

async function generate() {
  if (generating.value) return
  generating.value = true
  actionError.value = null
  try {
    await api.organizer.generate(eventId.value)
    confirmGenerate.value = false
    notify.success('Names have been drawn!')
    await router.push(organizerEventPath(eventId.value, '/complete'))
  } catch (caught) {
    const error = toApiError(caught)
    if (await auth.handleAuthError(error, 'organizer')) return
    confirmGenerate.value = false
    const messages: Record<string, string> = {
      ASSIGNMENTS_ALREADY_FINALIZED: 'Names were already drawn (perhaps in another tab). The page has been refreshed.',
      INSUFFICIENT_PARTICIPANTS: error.message,
      ASSIGNMENT_GENERATION_IN_PROGRESS: 'A draw is already running. Please wait a moment and refresh.'
    }
    actionError.value = { title: 'The draw could not be completed', message: messages[error.code] || error.message }
    await load()
  } finally {
    generating.value = false
  }
}

async function reset() {
  if (resetting.value) return
  resetting.value = true
  actionError.value = null
  try {
    const result = await api.organizer.reset(eventId.value)
    confirmReset.value = false
    showPairs.value = false
    notify.success(`Assignments reset. ${result.removedAssignments} pairings removed and registration is open again.`)
    await load()
  } catch (caught) {
    const error = toApiError(caught)
    if (await auth.handleAuthError(error, 'organizer')) return
    confirmReset.value = false
    actionError.value = {
      title: 'Reset failed',
      message: error.code === 'ASSIGNMENTS_NOT_GENERATED'
        ? 'There are no assignments to reset. The page has been refreshed.'
        : error.message
    }
    await load()
  } finally {
    resetting.value = false
  }
}

onMounted(load)
</script>

<template>
  <div class="container page">
    <header class="page-header org-header">
      <div>
        <span class="eyebrow">{{ summary?.name ?? 'Gift exchange' }}</span>
        <h1>Assignments</h1>
        <p>Draw names when everyone has registered. Each participant gives exactly one gift and nobody draws themselves.</p>
      </div>
    </header>

    <OrganizerNav v-if="!notFound" :event-id="eventId" />

    <div v-if="loading && !summary" class="center-state">
      <LoadingSpinner size="lg" label="Loading assignment status…" />
    </div>

    <AlertMessage v-else-if="notFound" tone="error" title="Event not found">
      This event does not exist, or it belongs to another organizer.
      <template #action>
        <BaseButton size="sm" variant="secondary" to="/organizer">Back to my events</BaseButton>
      </template>
    </AlertMessage>

    <AlertMessage v-else-if="errorMessage && !summary" tone="error" title="We couldn't load the assignments">
      {{ errorMessage }}
      <template #action>
        <BaseButton size="sm" variant="secondary" @click="load">Try again</BaseButton>
      </template>
    </AlertMessage>

    <template v-else-if="summary">
      <AlertMessage v-if="actionError" tone="error" :title="actionError.title" class="spaced">
        {{ actionError.message }}
      </AlertMessage>
      <AlertMessage v-if="errorMessage" tone="error" class="spaced">{{ errorMessage }}</AlertMessage>

      <BaseCard padding="lg" ribbon class="status-card">
        <div class="status-main">
          <FestiveIllustration :name="finalized ? 'gift' : 'ornament'" :size="96" />
          <div class="status-copy">
            <div class="status-title-row">
              <h2 class="status-title">{{ finalized ? 'Names have been drawn' : 'Ready when you are' }}</h2>
              <StatusBadge :tone="finalized ? 'success' : summary.canGenerate ? 'neutral' : 'warning'">
                {{ finalized ? 'Finalized' : summary.canGenerate ? 'Ready to draw' : 'Not enough participants' }}
              </StatusBadge>
            </div>
            <p v-if="finalized" class="muted">
              {{ draw?.assignmentCount }} assignments were generated on {{ formatDateTime(draw?.finalizedAt) }}.
              Registration and withdrawals are closed until you reset.
            </p>
            <p v-else-if="summary.canGenerate" class="muted">
              {{ summary.participantCount }} participants are registered. Drawing names closes registration.
            </p>
            <p v-else class="muted">
              {{ summary.participantCount }} of {{ summary.minimumRequired }} required participants have registered.
              You need at least {{ summary.minimumRequired }} to draw names.
            </p>
          </div>
        </div>

        <template #footer>
          <template v-if="finalized">
            <BaseButton
              variant="secondary"
              :aria-expanded="showPairs ? 'true' : 'false'"
              aria-controls="pairs-section"
              @click="showPairs = !showPairs"
            >
              {{ showPairs ? 'Hide pairings' : 'Show pairings' }}
            </BaseButton>
            <BaseButton variant="danger" @click="confirmReset = true">Reset assignments</BaseButton>
          </template>
          <template v-else>
            <BaseButton size="lg" :disabled="!summary.canGenerate" @click="confirmGenerate = true">
              <Dices :size="20" />
              Draw names
            </BaseButton>
            <BaseButton v-if="!summary.canGenerate" :to="organizerEventPath(eventId, '/participants')" variant="ghost">
              View participants
            </BaseButton>
          </template>
        </template>
      </BaseCard>

      <section v-if="finalized && showPairs" id="pairs-section" class="pairs" aria-labelledby="pairs-title">
        <div class="pairs-head">
          <h2 id="pairs-title" class="pairs-title">Giver <ArrowRight class="inline-icon" /><span class="sr-only">to</span> Receiver pairings</h2>
          <div class="pairs-search">
            <label for="pair-search" class="sr-only">Search pairings</label>
            <input
              id="pair-search"
              v-model="pairSearch"
              type="search"
              class="search-input"
              placeholder="Search by name or email"
              autocomplete="off"
            >
          </div>
        </div>
        <AlertMessage tone="warning" class="spaced">
          These pairings are secret. Avoid sharing your screen while they are visible.
        </AlertMessage>

        <div class="table-wrap">
          <table class="pairs-table">
            <caption class="sr-only">Who gives a gift to whom</caption>
            <thead>
              <tr>
                <th scope="col">Giver (Monito/Monita)</th>
                <th scope="col"><span class="sr-only">gives to</span></th>
                <th scope="col">Receiver</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(pair, index) in filteredPairs" :key="pair.giver?.id ?? index">
                <td data-label="Giver">
                  <strong>{{ pair.giver?.fullName ?? 'Unknown participant' }}</strong>
                  <span class="cell-email">{{ pair.giver?.email }}</span>
                </td>
                <td class="arrow" aria-hidden="true"><Gift :size="18" /> <ArrowRight :size="18" /></td>
                <td data-label="Receiver">
                  <strong>{{ pair.receiver?.fullName ?? 'Unknown participant' }}</strong>
                  <span class="cell-email">{{ pair.receiver?.email }}</span>
                </td>
              </tr>
              <tr v-if="filteredPairs.length === 0">
                <td colspan="3" class="no-results">No pairings match “{{ pairSearch }}”.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </template>

    <ConfirmDialog
      v-model:open="confirmGenerate"
      title="Draw names now?"
      confirm-label="Yes, draw names"
      loading-label="Drawing names…"
      :loading="generating"
      @confirm="generate"
    >
      <p>
        This randomly assigns a Monito or Monita to all <strong>{{ summary?.participantCount }} participants</strong>
        and closes registration. Participants will be able to see their assignment right away.
      </p>
      <p>You can reset later, but everyone would then get a new assignment.</p>
    </ConfirmDialog>

    <ConfirmDialog
      v-model:open="confirmReset"
      title="Reset all assignments?"
      confirm-label="Yes, reset assignments"
      loading-label="Resetting…"
      tone="danger"
      :loading="resetting"
      @confirm="reset"
    >
      <p>
        This deletes all <strong>{{ draw?.assignmentCount }} assignments</strong> and reopens registration.
        Participants who already looked at their Monito or Monita will lose it, and a new draw will
        give them a different person.
      </p>
    </ConfirmDialog>
  </div>
</template>

<style scoped>
.org-header { margin-bottom: 20px; }
.org-header p { margin: 0; }

.center-state {
  display: grid;
  place-items: center;
  min-height: 35vh;
}

.spaced { margin-bottom: 20px; }

.status-main {
  display: flex;
  align-items: center;
  gap: 24px;
}

.status-copy { flex: 1; min-width: 0; }
.status-copy p { margin: 0; }

.status-title-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  margin-bottom: 8px;
}

.status-title { margin: 0; font-size: 1.6rem; }

.pairs { margin-top: 32px; }

.pairs-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 16px;
}

.pairs-title { margin: 0; font-size: 1.4rem; }
.pairs-search { flex: 0 1 320px; }

.search-input {
  width: 100%;
  font: inherit;
  color: var(--ink);
  background: var(--white);
  border: 2px solid var(--border);
  border-radius: var(--radius-pill);
  min-height: 44px;
  padding: 8px 16px;
}

.search-input:focus-visible {
  outline: none;
  border-color: var(--red-500);
  box-shadow: 0 0 0 4px var(--pink-100);
}

.table-wrap {
  background: var(--white);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
  overflow: hidden;
}

.pairs-table {
  width: 100%;
  border-collapse: collapse;
}

.pairs-table th {
  padding: 14px 18px;
  text-align: left;
  font-size: 0.85rem;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--ink-muted);
  background: var(--pink-50);
}

.pairs-table td {
  padding: 14px 18px;
  border-top: 1px solid var(--border);
  vertical-align: middle;
}

.pairs-table tbody tr:hover { background: #fffbfc; }

.cell-email {
  display: block;
  font-size: 0.875rem;
  color: var(--ink-muted);
  overflow-wrap: anywhere;
}

.arrow {
  width: 64px;
  text-align: center;
  white-space: nowrap;
  color: var(--red-500);
}

.no-results { text-align: center; color: var(--ink-muted); }

@media (max-width: 640px) {
  .status-main { flex-direction: column; text-align: center; }
  .status-title-row { justify-content: center; }
  .pairs-search { flex-basis: 100%; }

  /* Stack each pairing into a small card instead of a wide table. */
  .pairs-table thead { display: none; }
  .pairs-table,
  .pairs-table tbody,
  .pairs-table tr,
  .pairs-table td { display: block; width: 100%; }

  .pairs-table tr {
    padding: 12px 16px;
    border-top: 1px solid var(--border);
  }

  .pairs-table tbody tr:first-child { border-top: none; }
  .pairs-table td { padding: 4px 0; border: none; }

  .pairs-table td[data-label]::before {
    content: attr(data-label);
    display: block;
    font-size: 0.75rem;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--ink-muted);
  }

  .arrow { width: auto; text-align: left; }
}
</style>
