<script setup>
import { Gift, Hand, Pencil, RefreshCw } from 'lucide-vue-next'

definePageMeta({ middleware: 'participant' })
useSeoMeta({ title: 'My dashboard' })

const api = useApi()
const auth = useAuth()
const notify = useNotify()

const router = useRouter()

const loading = ref(true)
const loadError = ref('')
// 'pending' (no draw yet), 'ready' (assignment available) or 'unknown'.
const assignmentStatus = ref('unknown')

const participant = computed(() => auth.participant.value)

// Editing
const editing = ref(false)
const saving = ref(false)
const editErrors = ref({})
const editError = ref('')

// Withdrawal
const confirmWithdraw = ref(false)
const withdrawing = ref(false)

async function loadAssignmentStatus() {
  try {
    await api.participants.myAssignment(auth.participantToken.value)
    assignmentStatus.value = 'ready'
  } catch (error) {
    if (error.status === 404) {
      assignmentStatus.value = 'pending'
      return
    }
    throw error
  }
}

function startEditing() {
  editErrors.value = {}
  editError.value = ''
  editing.value = true
}

async function saveChanges(payload) {
  if (saving.value) return
  // Send only what changed; the backend rejects empty updates.
  const changes = Object.fromEntries(
    Object.entries(payload).filter(([field, value]) => value !== (participant.value[field] ?? ''))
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
    const { participant: updated } = await api.participants.update(
      auth.participantToken.value,
      participant.value.id,
      changes
    )
    auth.participant.value = { ...updated, event: participant.value.event }
    editing.value = false
    notify.success('Your registration has been updated.')
  } catch (error) {
    if (await auth.handleAuthError(error, 'participant')) return
    if (error.code === 'VALIDATION_ERROR') {
      editErrors.value = fieldErrorsFromApi(error.details)
      editError.value = 'Please fix the highlighted fields.'
    } else if (error.code === 'EMAIL_ALREADY_REGISTERED') {
      editErrors.value = { email: 'This email address is already used by another participant.' }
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
    await api.participants.withdraw(auth.participantToken.value, participant.value.id)
    confirmWithdraw.value = false
    auth.logoutParticipant()
    notify.info('Your registration has been withdrawn. We hope to see you next time!')
    await router.push('/')
  } catch (error) {
    if (await auth.handleAuthError(error, 'participant')) return
    confirmWithdraw.value = false
    notify.error(
      error.code === 'ASSIGNMENTS_FINALIZED'
        ? 'Names have already been drawn, so you can no longer withdraw. Please contact the organizer.'
        : error.message
    )
  } finally {
    withdrawing.value = false
  }
}

async function load({ quiet = false } = {}) {
  loading.value = !quiet
  loadError.value = ''
  try {
    await Promise.all([auth.loadParticipant({ force: true }), loadAssignmentStatus()])
    if (quiet) notify.success('Dashboard refreshed.')
  } catch (error) {
    if (await auth.handleAuthError(error, 'participant')) return
    loadError.value = error.message
  } finally {
    loading.value = false
  }
}

onMounted(load)
</script>

<template>
  <div class="container page dashboard">
    <div v-if="loading" class="loading-state">
      <LoadingSpinner size="lg" label="Loading your dashboard…" />
    </div>

    <AlertMessage v-else-if="loadError && !participant" tone="error" title="We couldn't load your dashboard">
      {{ loadError }}
      <template #action>
        <BaseButton size="sm" variant="secondary" @click="load()">Try again</BaseButton>
      </template>
    </AlertMessage>

    <template v-else-if="participant">
      <header class="page-header dash-header">
        <div>
          <span class="eyebrow">My dashboard<template v-if="participant.event?.name"> · {{ participant.event.name }}</template></span>
          <h1>Hi, {{ firstName(participant.fullName) }}! <Hand class="inline-icon" /></h1>
          <p>Here's everything your Monito or Monita will see, plus the status of the draw.</p>
        </div>
        <BaseButton variant="ghost" size="sm" @click="load({ quiet: true })"><RefreshCw :size="16" /> Refresh</BaseButton>
      </header>

      <AlertMessage v-if="loadError" tone="error" class="dash-alert">{{ loadError }}</AlertMessage>

      <div class="status-grid">
        <BaseCard padding="md" class="status-card">
          <p class="status-label">Registration</p>
          <StatusBadge tone="success">Registered</StatusBadge>
          <p class="status-meta muted">Joined on {{ formatDate(participant.createdAt) }}</p>
        </BaseCard>

        <BaseCard padding="md" class="status-card" :class="{ 'status-card--ready': assignmentStatus === 'ready' }">
          <p class="status-label">Assignment</p>
          <StatusBadge v-if="assignmentStatus === 'ready'" tone="success">Ready to reveal</StatusBadge>
          <StatusBadge v-else tone="warning">Waiting for the draw</StatusBadge>
          <p v-if="assignmentStatus === 'ready'" class="status-meta">
            Names have been drawn! Your Monito or Monita is waiting.
          </p>
          <p v-else class="status-meta muted">
            The organizer hasn't drawn names yet. Check back soon!
          </p>
          <BaseButton v-if="assignmentStatus === 'ready'" to="/reveal" size="sm"><Gift :size="16" /> Reveal my Monito/Monita</BaseButton>
        </BaseCard>
      </div>

      <BaseCard padding="lg" ribbon class="profile-card">
        <template #header>
          <h2>{{ editing ? 'Edit my registration' : 'My registration' }}</h2>
          <BaseButton v-if="!editing" variant="secondary" size="sm" @click="startEditing">
            <Pencil :size="16" />
            Edit details
          </BaseButton>
        </template>

        <template v-if="editing">
          <AlertMessage v-if="editError" tone="error" class="dash-alert">{{ editError }}</AlertMessage>
          <ParticipantForm
            id-prefix="edit"
            :initial-values="participant"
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
        <dl class="profile-facts">
          <div>
            <dt>Full name</dt>
            <dd>{{ participant.fullName }}</dd>
          </div>
          <div>
            <dt>Email address</dt>
            <dd>{{ participant.email }}</dd>
          </div>
          <div v-if="participant.updatedAt && participant.updatedAt !== participant.createdAt">
            <dt>Last updated</dt>
            <dd>{{ formatDateTime(participant.updatedAt) }}</dd>
          </div>
        </dl>

        <PreferenceDetails
          :wishlist="participant.wishlist"
          :dislikes="participant.dislikes"
          :notes="participant.notes"
        />
        </template>

        <template v-if="!editing" #footer>
          <p class="withdraw-text muted">
            Can't take part after all?
            <span v-if="assignmentStatus === 'ready'">Names have been drawn, so please contact the organizer.</span>
          </p>
          <BaseButton
            v-if="assignmentStatus !== 'ready'"
            variant="danger"
            size="sm"
            @click="confirmWithdraw = true"
          >
            Withdraw registration
          </BaseButton>
        </template>
      </BaseCard>

      <ConfirmDialog
        v-model:open="confirmWithdraw"
        title="Withdraw from the exchange?"
        confirm-label="Yes, withdraw"
        loading-label="Withdrawing…"
        tone="danger"
        :loading="withdrawing"
        @confirm="withdraw"
      >
        <p>
          This permanently removes your registration and wishlist. Your personal access code will stop working,
          so you would need to register again to rejoin.
        </p>
      </ConfirmDialog>
    </template>
  </div>
</template>

<style scoped>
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

.dash-header p { margin: 0; }
.dash-alert { margin-bottom: 20px; }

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

@media (max-width: 640px) {
  .dash-header { flex-direction: column; align-items: flex-start; }
  .status-grid { grid-template-columns: 1fr; }
}

.withdraw-text {
  flex: 1;
  margin: 0;
  align-self: center;
}

.profile-facts {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 16px;
  margin: 0 0 20px;
}

.profile-facts dt {
  font-size: 0.85rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--ink-muted);
}

.profile-facts dd {
  margin: 2px 0 0;
  font-size: 1.05rem;
  font-weight: 600;
  overflow-wrap: anywhere;
}
</style>
