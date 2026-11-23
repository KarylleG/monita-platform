<script setup>
definePageMeta({ middleware: 'participant' })
useSeoMeta({ title: 'My dashboard' })

const api = useApi()
const auth = useAuth()
const notify = useNotify()

const loading = ref(true)
const loadError = ref('')
// 'pending' (no draw yet), 'ready' (assignment available) or 'unknown'.
const assignmentStatus = ref('unknown')
const assignmentMessage = ref('')

const participant = computed(() => auth.participant.value)

async function loadAssignmentStatus() {
  try {
    await api.participants.myAssignment(auth.participantToken.value)
    assignmentStatus.value = 'ready'
    assignmentMessage.value = ''
  } catch (error) {
    if (error.status === 404) {
      assignmentStatus.value = 'pending'
      assignmentMessage.value = error.message
      return
    }
    throw error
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
          <span class="eyebrow">My dashboard</span>
          <h1>Hi, {{ firstName(participant.fullName) }}! 👋</h1>
          <p>Here's everything your Monito or Monita will see, plus the status of the draw.</p>
        </div>
        <BaseButton variant="ghost" size="sm" @click="load({ quiet: true })">↻ Refresh</BaseButton>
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
            {{ assignmentMessage || 'The organizer has not drawn names yet.' }} Check back soon!
          </p>
          <BaseButton v-if="assignmentStatus === 'ready'" to="/reveal" size="sm">Reveal my Monito/Monita 🎁</BaseButton>
        </BaseCard>
      </div>

      <BaseCard padding="lg" ribbon class="profile-card">
        <template #header>
          <h2>My registration</h2>
        </template>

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
      </BaseCard>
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
