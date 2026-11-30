<script setup lang="ts">
import type { EventParticipant, EventSummary, RegistrationStatus } from '~~/shared/types/api'
import {
  CalendarClock,
  CalendarDays,
  ClipboardList,
  Dices,
  Gift,
  Lock,
  LockOpen,
  Pencil,
  RefreshCw,
  Save,
  Trash2,
  Users,
  Wallet
} from 'lucide-vue-next'

definePageMeta({ middleware: 'organizer' })

const api = useApi()
const auth = useAuth()
const notify = useNotify()
const route = useRoute()
const router = useRouter()

const eventId = computed(() => String(route.params.eventId))
const loading = ref(true)
const refreshing = ref(false)
const errorMessage = ref('')
const notFound = ref(false)
const summary = ref<EventSummary | null>(null)
const recent = ref<EventParticipant[]>([])

const confirmDelete = ref(false)
const deleting = ref(false)

// Edit details dialog (name, note, dates, budget). The access code never changes.
const editOpen = ref(false)
const saving = ref(false)
const editError = ref('')
const editErrors = ref<FormErrors<'name' | 'description' | 'exchangeDate' | 'giftBudget' | 'registrationDeadline'>>({})
const editForm = reactive({ name: '', description: '', exchangeDate: '', giftBudget: '', registrationDeadline: '' })

function openEdit() {
  const current = summary.value
  if (!current) return
  Object.assign(editForm, {
    name: current.name,
    description: current.description,
    exchangeDate: current.exchangeDate,
    giftBudget: current.giftBudget,
    registrationDeadline: current.registrationDeadline
  })
  editErrors.value = {}
  editError.value = ''
  editOpen.value = true
}

function validateEdit() {
  const errors: FormErrors<'name' | 'description' | 'exchangeDate' | 'giftBudget' | 'registrationDeadline'> = {}
  const name = editForm.name.trim()
  if (!name) errors.name = 'Please give your event a name.'
  else if (name.length < 3) errors.name = 'Event name must be at least 3 characters.'
  else if (name.length > 80) errors.name = 'Event name must be at most 80 characters.'
  if (editForm.description.trim().length > 500) errors.description = 'Note must be at most 500 characters.'
  if (editForm.giftBudget.trim().length > 40) errors.giftBudget = 'Gift budget must be at most 40 characters.'
  if (editForm.registrationDeadline && editForm.exchangeDate && editForm.registrationDeadline > editForm.exchangeDate) {
    errors.registrationDeadline = 'The deadline must be on or before the exchange date.'
  }
  editErrors.value = errors
  return Object.keys(errors).length === 0
}

async function saveDetails() {
  if (saving.value || !validateEdit()) return
  saving.value = true
  editError.value = ''
  try {
    const { event } = await api.organizer.updateEvent(eventId.value, {
      name: editForm.name.trim(),
      description: editForm.description.trim(),
      exchangeDate: editForm.exchangeDate,
      giftBudget: editForm.giftBudget.trim(),
      registrationDeadline: editForm.registrationDeadline
    })
    summary.value = event
    editOpen.value = false
    notify.success(`Event details saved. The code is still ${event.joinCode}.`)
  } catch (caught) {
    const error = toApiError(caught)
    if (await auth.handleAuthError(error, 'organizer')) return
    if (error.code === 'VALIDATION_ERROR') editErrors.value = fieldErrorsFromApi(error.details, ['name', 'description', 'exchangeDate', 'giftBudget', 'registrationDeadline'])
    else editError.value = error.message
  } finally {
    saving.value = false
  }
}

useSeoMeta({ title: () => summary.value?.name ?? 'Event overview' })

const progress = computed(() => {
  if (!summary.value) return 0
  return Math.min(100, Math.round((summary.value.participantCount / summary.value.minimumRequired) * 100))
})

const nextStep = computed(() => {
  if (!summary.value) return null
  if (summary.value.assignmentsFinalized) {
    return { tone: 'success' as const, title: 'Names have been drawn', text: 'Participants can now sign in and reveal their Monito or Monita.' }
  }
  if (summary.value.canGenerate) {
    return { tone: 'info' as const, title: 'Ready for the draw', text: 'Enough people have registered. Run the draw whenever registration should close.' }
  }
  const missing = summary.value.minimumRequired - summary.value.participantCount
  return {
    tone: 'warning' as const,
    title: 'Waiting for more participants',
    text: `${missing} more ${missing === 1 ? 'participant is' : 'participants are'} needed before names can be drawn.`
  }
})

async function load({ quiet = false } = {}) {
  if (quiet) refreshing.value = true
  else loading.value = true
  errorMessage.value = ''
  try {
    const [eventResult, listResult] = await Promise.all([
      api.organizer.event(eventId.value),
      api.organizer.participants(eventId.value)
    ])
    summary.value = eventResult.event
    recent.value = [...listResult.participants].reverse().slice(0, 5)
    if (quiet) notify.success('Event refreshed.')
  } catch (caught) {
    const error = toApiError(caught)
    if (await auth.handleAuthError(error, 'organizer')) return
    if (error.code === 'EVENT_NOT_FOUND') notFound.value = true
    else errorMessage.value = error.message
  } finally {
    loading.value = false
    refreshing.value = false
  }
}

async function deleteEvent() {
  if (deleting.value) return
  deleting.value = true
  try {
    await api.organizer.deleteEvent(eventId.value)
    confirmDelete.value = false
    notify.success(`"${summary.value?.name}" was deleted.`)
    await router.replace('/organizer')
  } catch (caught) {
    const error = toApiError(caught)
    if (await auth.handleAuthError(error, 'organizer')) return
    confirmDelete.value = false
    errorMessage.value = error.message
  } finally {
    deleting.value = false
  }
}

// Open or close registration without changing anything else.
const togglingRegistration = ref(false)

async function setRegistrationStatus(status: RegistrationStatus) {
  if (togglingRegistration.value) return
  togglingRegistration.value = true
  try {
    const { event } = await api.organizer.updateEvent(eventId.value, { registrationStatus: status })
    summary.value = event
    notify.success(status === 'open'
      ? 'Registration is open again. People can join with the event code.'
      : 'Registration is closed. Nobody new can join until you reopen it.')
  } catch (caught) {
    const error = toApiError(caught)
    if (await auth.handleAuthError(error, 'organizer')) return
    notify.error(error.message)
  } finally {
    togglingRegistration.value = false
  }
}

onMounted(load)
</script>

<template>
  <div class="container page">
    <header class="page-header org-header">
      <div>
        <span class="eyebrow">Gift exchange</span>
        <h1>{{ summary?.name ?? 'Event overview' }}</h1>
        <p v-if="summary?.exchangeDate" class="event-date">
          <CalendarDays :size="18" /> Exchange on {{ formatEventDate(summary.exchangeDate) }}
        </p>
        <p v-else>Keep an eye on registrations and run the draw when everyone is in.</p>
      </div>
      <div v-if="!notFound" class="header-actions">
        <BaseButton v-if="summary" variant="secondary" size="sm" @click="openEdit">
          <Pencil :size="16" />
          Edit details
        </BaseButton>
        <BaseButton variant="ghost" size="sm" :loading="refreshing" loading-label="Refreshing…" @click="load({ quiet: true })">
          <RefreshCw :size="16" />
          Refresh
        </BaseButton>
      </div>
    </header>

    <OrganizerNav v-if="!notFound" :event-id="eventId" />

    <div v-if="loading" class="center-state">
      <LoadingSpinner size="lg" label="Loading the event…" />
    </div>

    <AlertMessage v-else-if="notFound" tone="error" title="Event not found">
      This event does not exist, or it belongs to another organizer.
      <template #action>
        <BaseButton size="sm" variant="secondary" to="/organizer">Back to my events</BaseButton>
      </template>
    </AlertMessage>

    <AlertMessage v-else-if="errorMessage && !summary" tone="error" title="We couldn't load the overview">
      {{ errorMessage }}
      <template #action>
        <BaseButton size="sm" variant="secondary" @click="load()">Try again</BaseButton>
      </template>
    </AlertMessage>

    <template v-else-if="summary">
      <AlertMessage v-if="errorMessage" tone="error" class="spaced">{{ errorMessage }}</AlertMessage>

      <div class="stats-grid">
        <StatCard
          label="Registered participants"
          :value="summary.participantCount"
          :detail="`Minimum needed: ${summary.minimumRequired}`"
          :icon="Users"
        />
        <StatCard
          label="Registration"
          :value="summary.registrationOpen ? 'Open' : 'Closed'"
          :detail="organizerRegistrationDetail(summary)"
          :icon="ClipboardList"
          :tone="summary.registrationOpen ? 'green' : 'red'"
        />
        <StatCard
          label="Assignment status"
          :value="summary.assignmentsFinalized ? 'Drawn' : 'Not drawn'"
          :detail="summary.finalizedAt ? `On ${formatDateTime(summary.finalizedAt)}` : 'Waiting for the draw'"
          :icon="Dices"
          :tone="summary.assignmentsFinalized ? 'green' : 'gold'"
        />
        <StatCard
          label="Generated assignments"
          :value="summary.assignmentCount"
          detail="One gift per participant"
          :icon="Gift"
          tone="red"
        />
      </div>

      <div class="overview-grid">
        <BaseCard padding="md">
          <template #header>
            <h2 class="card-title">Draw readiness</h2>
            <StatusBadge :tone="nextStep?.tone === 'warning' ? 'warning' : 'success'">
              {{ summary.assignmentsFinalized ? 'Finalized' : summary.canGenerate ? 'Ready' : 'Not ready' }}
            </StatusBadge>
          </template>

          <progress
            id="draw-progress"
            class="progress"
            :value="Math.min(summary.participantCount, summary.minimumRequired)"
            :max="summary.minimumRequired"
            aria-describedby="draw-progress-label"
          >
            {{ progress }}%
          </progress>
          <p id="draw-progress-label" class="progress-label muted">
            {{ summary.participantCount }} of {{ summary.minimumRequired }} minimum participants registered
          </p>

          <AlertMessage :tone="nextStep?.tone" :title="nextStep?.title">{{ nextStep?.text }}</AlertMessage>

          <template #footer>
            <BaseButton :to="organizerEventPath(eventId, '/assignments')">Manage assignments</BaseButton>
            <BaseButton :to="organizerEventPath(eventId, '/participants')" variant="secondary">View participants</BaseButton>
          </template>
        </BaseCard>

        <EventInviteCard :join-code="summary.joinCode" :registration-open="summary.registrationOpen" />

        <BaseCard padding="md">
          <template #header>
            <h2 class="card-title">Registration &amp; budget</h2>
            <StatusBadge :tone="summary.registrationOpen ? 'success' : 'warning'">
              {{ summary.registrationOpen ? 'Open' : 'Closed' }}
            </StatusBadge>
          </template>
          <dl class="details-list">
            <div class="details-row">
              <dt><Wallet :size="16" /> Gift budget</dt>
              <dd>{{ summary.giftBudget || 'Not set' }}</dd>
            </div>
            <div class="details-row">
              <dt><CalendarClock :size="16" /> Join by</dt>
              <dd>{{ summary.registrationDeadline ? formatEventDate(summary.registrationDeadline) : 'No deadline' }}</dd>
            </div>
            <div class="details-row">
              <dt><ClipboardList :size="16" /> Status</dt>
              <dd>{{ organizerRegistrationDetail(summary) }}</dd>
            </div>
          </dl>
          <template v-if="!summary.assignmentsFinalized" #footer>
            <BaseButton
              v-if="summary.registrationStatus === 'open'"
              variant="secondary"
              size="sm"
              :loading="togglingRegistration"
              loading-label="Closing…"
              @click="setRegistrationStatus('closed')"
            >
              <Lock :size="16" />
              Close registration
            </BaseButton>
            <BaseButton
              v-else
              size="sm"
              :loading="togglingRegistration"
              loading-label="Opening…"
              @click="setRegistrationStatus('open')"
            >
              <LockOpen :size="16" />
              Reopen registration
            </BaseButton>
          </template>
        </BaseCard>

        <BaseCard padding="md">
          <template #header>
            <h2 class="card-title">Latest registrations</h2>
          </template>
          <ul v-if="recent.length" class="recent-list">
            <li v-for="person in recent" :key="person.id" class="recent-item">
              <span class="recent-avatar" aria-hidden="true">{{ person.fullName.charAt(0).toUpperCase() }}</span>
              <span class="recent-name">{{ person.fullName }}</span>
              <span class="recent-date muted">{{ formatDate(person.createdAt) }}</span>
            </li>
          </ul>
          <p v-else class="muted empty">No one has registered yet. Share the invite link to get started!</p>
        </BaseCard>

        <BaseCard padding="md" class="danger-zone">
          <template #header>
            <h2 class="card-title">Delete this event</h2>
          </template>
          <p class="muted">
            Removes the event, every participant's registration and wishlist, and the draw. Their participant accounts
            stay, but this exchange disappears from them. This cannot be undone.
          </p>
          <template #footer>
            <BaseButton variant="danger" @click="confirmDelete = true">
              <Trash2 :size="18" />
              Delete event
            </BaseButton>
          </template>
        </BaseCard>
      </div>
    </template>

    <BaseModal v-model:open="editOpen" title="Edit event details" :persistent="saving">
      <AlertMessage v-if="editError" tone="error" class="spaced">{{ editError }}</AlertMessage>
      <p class="muted edit-note">
        The event code <strong>{{ summary?.joinCode }}</strong> stays the same, so invite links and registrations keep working.
      </p>
      <form id="edit-event-form" class="edit-form" novalidate @submit.prevent="saveDetails">
        <FormField
          id="edit-event-name"
          v-model="editForm.name"
          label="Event name"
          required
          :maxlength="80"
          :error="editErrors.name"
          :disabled="saving"
        />
        <FormField
          id="edit-event-date"
          v-model="editForm.exchangeDate"
          label="Exchange date"
          type="date"
          :error="editErrors.exchangeDate"
          :disabled="saving"
        />
        <FormField
          id="edit-event-description"
          v-model="editForm.description"
          label="Note for participants"
          multiline
          :rows="3"
          :maxlength="500"
          :error="editErrors.description"
          :disabled="saving"
        />
        <FormField
          id="edit-event-budget"
          v-model="editForm.giftBudget"
          label="Gift budget"
          :maxlength="40"
          placeholder="₱500"
          :error="editErrors.giftBudget"
          :disabled="saving"
        />
        <FormField
          id="edit-event-deadline"
          v-model="editForm.registrationDeadline"
          label="Registration deadline"
          type="date"
          hint="The last day people can join. Leave empty for no deadline."
          :error="editErrors.registrationDeadline"
          :disabled="saving"
        />
      </form>
      <template #footer>
        <BaseButton variant="secondary" :disabled="saving" @click="editOpen = false">Cancel</BaseButton>
        <BaseButton type="submit" form="edit-event-form" :loading="saving" loading-label="Saving…">
          <Save :size="18" />
          Save details
        </BaseButton>
      </template>
    </BaseModal>

    <ConfirmDialog
      v-model:open="confirmDelete"
      title="Delete this event?"
      confirm-label="Yes, delete event"
      loading-label="Deleting…"
      tone="danger"
      :loading="deleting"
      @confirm="deleteEvent"
    >
      <p>
        <strong>{{ summary?.name }}</strong> and all {{ summary?.participantCount }} registrations will be
        deleted permanently.
      </p>
    </ConfirmDialog>
  </div>
</template>

<style scoped>
.org-header {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 20px;
}

.org-header p { margin: 0; }

.event-date {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-weight: 700;
}

.event-date .lucide { color: var(--red-500); }

.danger-zone p { margin: 0; }

.header-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.edit-note { margin-top: 0; }

.edit-form {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.center-state {
  display: grid;
  place-items: center;
  min-height: 35vh;
}

.spaced { margin-bottom: 20px; }

.stats-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;
  margin-bottom: 24px;
}

.overview-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr);
  gap: 20px;
  align-items: start;
}

.card-title { font-size: 1.3rem; }

.details-list {
  display: grid;
  gap: 10px;
  margin: 0;
}

.details-row {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 4px 12px;
}

.details-row dt {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-weight: 700;
}

.details-row dt .lucide { color: var(--red-500); }
.details-row dd { margin: 0; color: var(--ink-muted); text-align: right; }

.progress {
  display: block;
  width: 100%;
  height: 14px;
  border: none;
  border-radius: var(--radius-pill);
  background: var(--pink-100);
  overflow: hidden;
  appearance: none;
  -webkit-appearance: none;
}

.progress::-webkit-progress-bar {
  background: var(--pink-100);
  border-radius: var(--radius-pill);
}

.progress::-webkit-progress-value {
  border-radius: var(--radius-pill);
  background: repeating-linear-gradient(-45deg, var(--red-500) 0 10px, #d9475d 10px 20px);
  transition: width 0.6s ease;
}

.progress::-moz-progress-bar {
  border-radius: var(--radius-pill);
  background: repeating-linear-gradient(-45deg, var(--red-500) 0 10px, #d9475d 10px 20px);
}

.progress-label { margin: 8px 0 16px; font-size: 0.95rem; }

.recent-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.recent-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 10px;
  border-radius: var(--radius-md);
  background: var(--pink-50);
}

.recent-avatar {
  flex: none;
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  background: var(--white);
  color: var(--red-600);
  font-weight: 800;
}

.recent-name {
  flex: 1;
  min-width: 0;
  font-weight: 700;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.recent-date { font-size: 0.85rem; white-space: nowrap; }
.empty { margin: 0; }

@media (max-width: 1024px) {
  .stats-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}

@media (max-width: 860px) {
  .overview-grid { grid-template-columns: 1fr; }
}

@media (max-width: 640px) {
  .org-header { flex-direction: column; align-items: flex-start; }
}

@media (max-width: 480px) {
  .stats-grid { grid-template-columns: 1fr; }
}
</style>
