<script setup lang="ts">
import type { EventSummary } from '~~/shared/types/api'
import { CalendarClock, CalendarDays, Check, Copy, KeyRound, Plus, RefreshCw, Settings2, Users, Wallet } from 'lucide-vue-next'

definePageMeta({ middleware: 'organizer' })
useSeoMeta({ title: 'My events' })

const api = useApi()
const auth = useAuth()
const notify = useNotify()
const router = useRouter()

const loading = ref(true)
const refreshing = ref(false)
const errorMessage = ref('')
const events = ref<EventSummary[]>([])
const copiedId = ref('')

// Create-event dialog
const createOpen = ref(false)
const creating = ref(false)
const createError = ref('')
const form = reactive({ name: '', description: '', exchangeDate: '', giftBudget: '', registrationDeadline: '' })
const formErrors = ref<FormErrors<'name' | 'description' | 'exchangeDate' | 'giftBudget' | 'registrationDeadline'>>({})

const { temporaryStorage } = useStorageStatus()
const greetingName = computed(() => (auth.organizer.value ? firstName(auth.organizer.value.fullName) : ''))

function statusOf(event: EventSummary) {
  if (event.assignmentsFinalized) return { tone: 'success', label: 'Names drawn' } as const
  if (event.canGenerate) return { tone: 'neutral', label: 'Ready to draw' } as const
  return { tone: 'warning', label: 'Collecting sign-ups' } as const
}

async function load({ quiet = false } = {}) {
  if (quiet) refreshing.value = true
  else loading.value = true
  errorMessage.value = ''
  try {
    events.value = (await api.organizer.events()).events
    if (quiet) notify.success('Events refreshed.')
  } catch (caught) {
    const error = toApiError(caught)
    if (await auth.handleAuthError(error, 'organizer')) return
    errorMessage.value = error.message
  } finally {
    loading.value = false
    refreshing.value = false
  }
}

async function copyInvite(event: EventSummary) {
  try {
    await navigator.clipboard.writeText(joinEventUrl(event.joinCode, window.location.origin))
    copiedId.value = event.id
    notify.success(`Invite link for "${event.name}" copied.`)
    setTimeout(() => { if (copiedId.value === event.id) copiedId.value = '' }, 2500)
  } catch {
    notify.error('Copying is blocked in this browser. Open the event to copy its link manually.')
  }
}

function openCreate() {
  Object.assign(form, { name: '', description: '', exchangeDate: '', giftBudget: '', registrationDeadline: '' })
  formErrors.value = {}
  createError.value = ''
  createOpen.value = true
}

function validateForm() {
  const errors: FormErrors<'name' | 'description' | 'exchangeDate' | 'giftBudget' | 'registrationDeadline'> = {}
  const name = form.name.trim()
  if (!name) errors.name = 'Please give your event a name.'
  else if (name.length < 3) errors.name = 'Event name must be at least 3 characters.'
  else if (name.length > 80) errors.name = 'Event name must be at most 80 characters.'
  if (form.description.trim().length > 500) errors.description = 'Description must be at most 500 characters.'
  if (form.exchangeDate && !/^\d{4}-\d{2}-\d{2}$/.test(form.exchangeDate)) errors.exchangeDate = 'Please pick a valid date.'
  if (form.giftBudget.trim().length > 40) errors.giftBudget = 'Gift budget must be at most 40 characters.'
  if (form.registrationDeadline && form.exchangeDate && form.registrationDeadline > form.exchangeDate) {
    errors.registrationDeadline = 'The deadline must be on or before the exchange date.'
  }
  formErrors.value = errors
  return Object.keys(errors).length === 0
}

async function createEvent() {
  if (creating.value || !validateForm()) return
  creating.value = true
  createError.value = ''
  try {
    const { event } = await api.organizer.createEvent({
      name: form.name.trim(),
      description: form.description.trim(),
      exchangeDate: form.exchangeDate,
      giftBudget: form.giftBudget.trim(),
      registrationDeadline: form.registrationDeadline
    })
    createOpen.value = false
    notify.success(`"${event.name}" is ready. Share the invite link to let people join.`, { title: 'Event created' })
    await router.push(organizerEventPath(event.id))
  } catch (caught) {
    const error = toApiError(caught)
    if (await auth.handleAuthError(error, 'organizer')) return
    if (error.code === 'VALIDATION_ERROR') formErrors.value = fieldErrorsFromApi(error.details, ['name', 'description', 'exchangeDate', 'giftBudget', 'registrationDeadline'])
    else createError.value = error.message
  } finally {
    creating.value = false
  }
}

onMounted(load)
</script>

<template>
  <div class="container page">
    <header class="page-header org-header">
      <div>
        <span class="eyebrow">Organizer</span>
        <h1>{{ greetingName ? `Hi, ${greetingName}!` : 'My events' }}</h1>
        <p>Your gift exchanges. Only you can see their participants, wishlists and draws.</p>
      </div>
      <div class="header-actions">
        <BaseButton variant="ghost" size="sm" :loading="refreshing" loading-label="Refreshing…" @click="load({ quiet: true })">
          <RefreshCw :size="16" />
          Refresh
        </BaseButton>
        <BaseButton @click="openCreate">
          <Plus :size="18" />
          New event
        </BaseButton>
      </div>
    </header>

    <AlertMessage v-if="temporaryStorage" tone="warning" title="Development preview" class="spaced">
      Events, participants and draws are kept in temporary server memory and are lost when the server restarts.
    </AlertMessage>

    <div v-if="loading" class="center-state">
      <LoadingSpinner size="lg" label="Loading your events…" />
    </div>

    <AlertMessage v-else-if="errorMessage" tone="error" title="We couldn't load your events">
      {{ errorMessage }}
      <template #action>
        <BaseButton size="sm" variant="secondary" @click="load()">Try again</BaseButton>
      </template>
    </AlertMessage>

    <BaseCard v-else-if="events.length === 0" padding="lg" ribbon class="empty">
      <FestiveIllustration name="gift" :size="110" />
      <h2 class="empty-title">Create your first gift exchange</h2>
      <p class="muted">
        Give it a name and an exchange date, then share the invite link. Participants register with their
        wishlists, and you run the draw when everyone is in.
      </p>
      <BaseButton size="lg" @click="openCreate">
        <Plus :size="20" />
        Create an event
      </BaseButton>
    </BaseCard>

    <ul v-else class="event-grid" aria-label="Your events">
      <li v-for="event in events" :key="event.id">
        <BaseCard as="article" padding="md" class="event-card">
          <div class="event-top">
            <h2 class="event-name">{{ event.name }}</h2>
            <StatusBadge :tone="statusOf(event).tone">{{ statusOf(event).label }}</StatusBadge>
          </div>
          <p v-if="event.exchangeDate" class="event-meta">
            <CalendarDays :size="16" /> {{ formatEventDate(event.exchangeDate) }}
          </p>
          <p v-if="event.giftBudget" class="event-meta">
            <Wallet :size="16" /> Budget {{ event.giftBudget }}
          </p>
          <p v-if="event.registrationDeadline && event.registrationOpen" class="event-meta">
            <CalendarClock :size="16" /> Join by {{ formatEventDate(event.registrationDeadline) }}
          </p>
          <p class="event-meta">
            <Users :size="16" />
            {{ event.participantCount }} {{ event.participantCount === 1 ? 'participant' : 'participants' }}
            <span class="muted">· minimum {{ event.minimumRequired }}</span>
          </p>
          <p class="event-meta">
            <KeyRound :size="16" />
            Event code <span class="code-chip">{{ event.joinCode }}</span>
          </p>
          <p v-if="event.description" class="event-description muted">{{ event.description }}</p>

          <template #footer>
            <BaseButton :to="organizerEventPath(event.id)" size="sm">
              <Settings2 :size="16" />
              Manage
            </BaseButton>
            <BaseButton variant="secondary" size="sm" @click="copyInvite(event)">
              <Check v-if="copiedId === event.id" :size="16" />
              <Copy v-else :size="16" />
              {{ copiedId === event.id ? 'Copied' : 'Copy invite link' }}
            </BaseButton>
          </template>
        </BaseCard>
      </li>
    </ul>

    <BaseModal v-model:open="createOpen" title="New gift exchange" :persistent="creating">
      <AlertMessage v-if="createError" tone="error" class="spaced">{{ createError }}</AlertMessage>
      <form id="create-event-form" class="create-form" novalidate @submit.prevent="createEvent">
        <FormField
          id="event-name"
          v-model="form.name"
          label="Event name"
          required
          :maxlength="80"
          placeholder="Family Christmas 2026"
          :error="formErrors.name"
          :disabled="creating"
        />
        <FormField
          id="event-date"
          v-model="form.exchangeDate"
          label="Exchange date"
          type="date"
          hint="When gifts will be exchanged."
          :error="formErrors.exchangeDate"
          :disabled="creating"
        />
        <FormField
          id="event-description"
          v-model="form.description"
          label="Note for participants"
          multiline
          :rows="3"
          :maxlength="500"
          placeholder="Bring gifts wrapped!"
          :error="formErrors.description"
          :disabled="creating"
        />
        <FormField
          id="event-budget"
          v-model="form.giftBudget"
          label="Gift budget"
          :maxlength="40"
          placeholder="₱500"
          hint="Optional. A spending guide everyone sees, like ₱500 or Up to $25."
          :error="formErrors.giftBudget"
          :disabled="creating"
        />
        <FormField
          id="event-deadline"
          v-model="form.registrationDeadline"
          label="Registration deadline"
          type="date"
          hint="Optional. The last day people can join."
          :error="formErrors.registrationDeadline"
          :disabled="creating"
        />
      </form>
      <template #footer>
        <BaseButton variant="secondary" :disabled="creating" @click="createOpen = false">Cancel</BaseButton>
        <BaseButton type="submit" form="create-event-form" :loading="creating" loading-label="Creating…">
          <Plus :size="18" />
          Create event
        </BaseButton>
      </template>
    </BaseModal>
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

.header-actions {
  display: flex;
  flex-wrap: wrap;
  flex-shrink: 0;
  align-items: center;
  gap: 8px;
}

.spaced { margin-bottom: 20px; }

.center-state {
  display: grid;
  place-items: center;
  min-height: 35vh;
}

.empty {
  max-width: 620px;
  margin: 24px auto 0;
  text-align: center;
  display: grid;
  justify-items: center;
  gap: 8px;
}

.empty-title { margin: 8px 0 0; font-size: 1.6rem; }
.empty p { max-width: 48ch; }

.event-grid {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 320px), 1fr));
  gap: 20px;
}

.event-grid > li { display: flex; }
.event-card { width: 100%; display: flex; flex-direction: column; }
.event-card :deep(.card-footer) { margin-top: auto; }

/* Badge sits above the name so long names keep the full card width. */
.event-top {
  display: flex;
  flex-direction: column-reverse;
  align-items: flex-start;
  gap: 8px;
  margin-bottom: 10px;
}

.event-name {
  margin: 0;
  font-size: 1.3rem;
  overflow-wrap: anywhere;
}

.event-meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  margin: 0 0 6px;
  font-weight: 700;
}

.event-meta .lucide { color: var(--red-500); }

.code-chip {
  padding: 2px 10px;
  border-radius: var(--radius-sm);
  background: var(--pink-100);
  color: var(--red-700);
  font-family: var(--font-display);
  letter-spacing: 0.05em;
}

.event-description {
  margin: 8px 0 0;
  white-space: pre-line;
  overflow-wrap: anywhere;
}

.create-form {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

@media (max-width: 640px) {
  .org-header { flex-direction: column; align-items: flex-start; }
}
</style>
