<script setup lang="ts">
import type { RegistrationView } from '~~/shared/types/api'
import { ArrowLeft, CalendarDays, Gift, Pencil, RefreshCw, Wallet } from 'lucide-vue-next'

/**
 * One gift exchange the signed-in participant has joined: event status,
 * their wishlist FOR THIS EVENT (editable), the reveal button once names are
 * drawn, and leaving the event before the draw. Another participant's
 * registration id is answered with "not found" by the backend.
 */
definePageMeta({ middleware: 'participant' })

const api = useApi()
const auth = useAuth()
const notify = useNotify()
const route = useRoute()
const router = useRouter()

const registrationId = computed(() => String(route.params.registrationId))
const loading = ref(true)
const loadError = ref('')
const notFound = ref(false)
const registration = ref<RegistrationView | null>(null)

useSeoMeta({ title: () => registration.value?.event?.name ?? 'My gift exchange' })

const namesDrawn = computed(() => Boolean(registration.value?.event?.namesDrawn))

// Editing
const editing = ref(false)
const saving = ref(false)
const editErrors = ref<FormErrors<PreferenceField>>({})
const editError = ref('')

// Withdrawal
const confirmWithdraw = ref(false)
const withdrawing = ref(false)

async function load({ quiet = false } = {}) {
  loading.value = !quiet
  loadError.value = ''
  try {
    registration.value = (await api.participant.registration(registrationId.value)).registration
    if (quiet) notify.success('Gift exchange refreshed.')
  } catch (caught) {
    const error = toApiError(caught)
    if (await auth.handleAuthError(error, 'participant')) return
    if (error.code === 'REGISTRATION_NOT_FOUND') notFound.value = true
    else loadError.value = error.message
  } finally {
    loading.value = false
  }
}

function startEditing() {
  editErrors.value = {}
  editError.value = ''
  editing.value = true
}

async function saveChanges(payload: Partial<ParticipantFormValues>) {
  if (saving.value) return
  // Send only what changed; the backend rejects empty updates.
  const changes = Object.fromEntries(
    Object.entries(payload).filter(([field, value]) => value !== (registration.value?.[field as PreferenceField] ?? ''))
  )
  if (Object.keys(changes).length === 0) {
    editing.value = false
    notify.info('Nothing changed.')
    return
  }

  saving.value = true
  editErrors.value = {}
  editError.value = ''
  try {
    registration.value = (await api.participant.update(registrationId.value, changes)).registration
    editing.value = false
    notify.success(`Your wishlist for ${registration.value.event!.name} has been updated.`)
  } catch (caught) {
    const error = toApiError(caught)
    if (await auth.handleAuthError(error, 'participant')) return
    if (error.code === 'VALIDATION_ERROR') {
      editErrors.value = fieldErrorsFromApi(error.details, PREFERENCE_FIELDS)
      editError.value = 'Please fix the highlighted fields.'
    } else {
      editError.value = error.message
    }
  } finally {
    saving.value = false
  }
}

async function withdraw() {
  if (withdrawing.value) return
  withdrawing.value = true
  try {
    const name = registration.value!.event!.name
    await api.participant.withdraw(registrationId.value)
    confirmWithdraw.value = false
    notify.info(`You have left ${name}. Your other gift exchanges are unchanged.`)
    await router.push('/dashboard')
  } catch (caught) {
    const error = toApiError(caught)
    if (await auth.handleAuthError(error, 'participant')) return
    confirmWithdraw.value = false
    notify.error(
      error.code === 'ASSIGNMENTS_FINALIZED'
        ? 'Names have already been drawn, so you can no longer leave. Please contact the organizer.'
        : error.message
    )
  } finally {
    withdrawing.value = false
  }
}

onMounted(load)
</script>

<template>
  <div class="container page dashboard">
    <NuxtLink to="/dashboard" class="back-link"><ArrowLeft :size="16" /> All my gift exchanges</NuxtLink>

    <div v-if="loading" class="loading-state">
      <LoadingSpinner size="lg" label="Loading your gift exchange…" />
    </div>

    <AlertMessage v-else-if="notFound" tone="error" title="Gift exchange not found">
      This gift exchange is not in your account. You may have left it, or it was removed by the organizer.
      <template #action>
        <BaseButton size="sm" variant="secondary" to="/dashboard">My gift exchanges</BaseButton>
      </template>
    </AlertMessage>

    <AlertMessage v-else-if="loadError && !registration" tone="error" title="We couldn't load this gift exchange">
      {{ loadError }}
      <template #action>
        <BaseButton size="sm" variant="secondary" @click="load()">Try again</BaseButton>
      </template>
    </AlertMessage>

    <template v-else-if="registration?.event">
      <header class="page-header dash-header">
        <div>
          <span class="eyebrow">My gift exchange</span>
          <h1>{{ registration.event.name }}</h1>
          <p v-if="registration.event.exchangeDate" class="event-date">
            <CalendarDays :size="18" /> Exchange on {{ formatEventDate(registration.event.exchangeDate) }}
          </p>
          <p v-else>Here's what your Monito or Monita will see for this exchange, plus the status of the draw.</p>
          <p v-if="registration.event.giftBudget" class="event-date">
            <Wallet :size="18" /> Gift budget {{ registration.event.giftBudget }}
          </p>
        </div>
        <BaseButton variant="ghost" size="sm" @click="load({ quiet: true })"><RefreshCw :size="16" /> Refresh</BaseButton>
      </header>

      <AlertMessage v-if="loadError" tone="error" class="dash-alert">{{ loadError }}</AlertMessage>
      <p v-if="registration.event.description" class="event-note">{{ registration.event.description }}</p>

      <div class="status-grid">
        <BaseCard padding="md" class="status-card">
          <p class="status-label">Registration</p>
          <StatusBadge tone="success">Registered</StatusBadge>
          <p class="status-meta muted">Joined on {{ formatDate(registration.createdAt) }} as {{ registration.fullName }}</p>
        </BaseCard>

        <BaseCard padding="md" class="status-card" :class="{ 'status-card--ready': namesDrawn }">
          <p class="status-label">Assignment</p>
          <StatusBadge v-if="namesDrawn" tone="success">Ready to reveal</StatusBadge>
          <StatusBadge v-else tone="warning">Waiting for the draw</StatusBadge>
          <p v-if="namesDrawn" class="status-meta">
            Names have been drawn! Your Monito or Monita for this exchange is waiting.
          </p>
          <p v-else class="status-meta muted">
            The organizer hasn't drawn names yet. Check back soon!
          </p>
          <BaseButton v-if="namesDrawn" :to="`/exchanges/${registration.id}/reveal`" size="sm">
            <Gift :size="16" /> Reveal my Monito/Monita
          </BaseButton>
        </BaseCard>
      </div>

      <BaseCard padding="lg" ribbon class="profile-card">
        <template #header>
          <h2>{{ editing ? 'Edit my wishlist' : 'My wishlist for this exchange' }}</h2>
          <BaseButton v-if="!editing" variant="secondary" size="sm" @click="startEditing">
            <Pencil :size="16" />
            Edit wishlist
          </BaseButton>
        </template>

        <template v-if="editing">
          <AlertMessage v-if="editError" tone="error" class="dash-alert">{{ editError }}</AlertMessage>
          <ParticipantForm
            id-prefix="edit"
            :fields="PREFERENCE_FIELDS"
            :initial-values="registration"
            :server-errors="editErrors"
            :loading="saving"
            submit-label="Save changes"
            loading-label="Saving…"
            @submit="saveChanges"
          >
            <template #secondary-action>
              <BaseButton variant="ghost" size="lg" :disabled="saving" @click="editing = false">Cancel</BaseButton>
            </template>
          </ParticipantForm>
        </template>

        <template v-else>
          <p class="muted wishlist-hint">Only used for this exchange. The organizer and the person who draws your name can see it.</p>
          <PreferenceDetails
            :wishlist="registration.wishlist"
            :dislikes="registration.dislikes"
            :notes="registration.notes"
          />
        </template>

        <template v-if="!editing" #footer>
          <p class="withdraw-text muted">
            Can't take part after all?
            <span v-if="namesDrawn">Names have been drawn, so please contact the organizer.</span>
          </p>
          <BaseButton v-if="!namesDrawn" variant="danger" size="sm" @click="confirmWithdraw = true">
            Leave this exchange
          </BaseButton>
        </template>
      </BaseCard>

      <ConfirmDialog
        v-model:open="confirmWithdraw"
        title="Leave this gift exchange?"
        confirm-label="Yes, leave"
        loading-label="Leaving…"
        tone="danger"
        :loading="withdrawing"
        @confirm="withdraw"
      >
        <p>
          This removes you and your wishlist from <strong>{{ registration.event.name }}</strong>. Your account and
          your other gift exchanges stay as they are. You can join again with the event code before names are drawn.
        </p>
      </ConfirmDialog>
    </template>
  </div>
</template>

<style scoped>
.back-link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 16px;
  font-weight: 700;
  color: var(--red-600);
  text-decoration: none;
}

.back-link:hover { text-decoration: underline; color: var(--red-700); }

.loading-state {
  display: grid;
  place-items: center;
  min-height: 40vh;
}

.dash-header {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
}

.dash-header h1 { overflow-wrap: anywhere; }
.dash-header p { margin: 0; }
.dash-alert { margin-bottom: 20px; }

.event-date {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-weight: 700;
}

.event-date .lucide { color: var(--red-500); }

.event-note {
  margin: 0 0 20px;
  padding: 12px 14px;
  border-radius: var(--radius-md);
  background: var(--white);
  border: 1px solid var(--border);
  white-space: pre-line;
  overflow-wrap: anywhere;
}

.status-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 20px;
  margin-bottom: 24px;
}

.status-card {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 10px;
}

.status-card--ready {
  background: linear-gradient(135deg, var(--white), var(--green-50));
  border-color: var(--green-100);
}

.status-label {
  margin: 0;
  font-family: var(--font-display);
  font-size: 1.15rem;
  font-weight: 600;
}

.status-meta { margin: 0; }
.wishlist-hint { margin-top: 0; }

@media (max-width: 640px) {
  .dash-header { flex-direction: column; align-items: flex-start; }
  .status-grid { grid-template-columns: 1fr; }
}

.withdraw-text {
  flex: 1;
  margin: 0;
  align-self: center;
}
</style>
