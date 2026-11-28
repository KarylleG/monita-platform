<script setup>
import { ClipboardList, Dices, Gift, RefreshCw, Users } from 'lucide-vue-next'

definePageMeta({ middleware: 'organizer' })
useSeoMeta({ title: 'Organizer dashboard' })

const api = useApi()
const auth = useAuth()
const notify = useNotify()

const loading = ref(true)
const refreshing = ref(false)
const errorMessage = ref('')
const summary = ref(null) // GET /api/organizer/participants/count
const draw = ref(null) // GET /api/organizer/assignments
const recent = ref([])

const progress = computed(() => {
  if (!summary.value) return 0
  return Math.min(100, Math.round((summary.value.count / summary.value.minimumRequired) * 100))
})

const nextStep = computed(() => {
  if (!summary.value) return null
  if (summary.value.assignmentsFinalized) {
    return { tone: 'success', title: 'Names have been drawn', text: 'Participants can now sign in and reveal their Monito or Monita.' }
  }
  if (summary.value.canGenerate) {
    return { tone: 'info', title: 'Ready for the draw', text: 'Enough people have registered. Run the draw whenever registration should close.' }
  }
  const missing = summary.value.minimumRequired - summary.value.count
  return {
    tone: 'warning',
    title: 'Waiting for more participants',
    text: `${missing} more ${missing === 1 ? 'participant is' : 'participants are'} needed before names can be drawn.`
  }
})

async function load({ quiet = false } = {}) {
  if (quiet) refreshing.value = true
  else loading.value = true
  errorMessage.value = ''
  try {
    const key = auth.organizerKey.value
    const [countResult, drawResult, listResult] = await Promise.all([
      api.organizer.count(key),
      api.organizer.assignments(key),
      api.organizer.participants(key)
    ])
    summary.value = countResult
    draw.value = drawResult
    recent.value = [...listResult.participants].reverse().slice(0, 5)
    if (quiet) notify.success('Dashboard refreshed.')
  } catch (error) {
    if (await auth.handleAuthError(error, 'organizer')) return
    errorMessage.value = error.message
  } finally {
    loading.value = false
    refreshing.value = false
  }
}

onMounted(load)
</script>

<template>
  <div class="container page">
    <header class="page-header org-header">
      <div>
        <span class="eyebrow">Organizer</span>
        <h1>Gift exchange overview</h1>
        <p>Keep an eye on registrations and run the draw when everyone is in.</p>
      </div>
      <BaseButton variant="ghost" size="sm" :loading="refreshing" loading-label="Refreshing…" @click="load({ quiet: true })">
        <RefreshCw :size="16" />
        Refresh
      </BaseButton>
    </header>

    <OrganizerNav />

    <div v-if="loading" class="center-state">
      <LoadingSpinner size="lg" label="Loading the overview…" />
    </div>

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
          :value="summary.count"
          :detail="`Minimum needed: ${summary.minimumRequired}`"
          :icon="Users"
        />
        <StatCard
          label="Registration"
          :value="summary.assignmentsFinalized ? 'Closed' : 'Open'"
          :detail="summary.assignmentsFinalized ? 'Closed while names are drawn' : 'New participants can join'"
          :icon="ClipboardList"
          :tone="summary.assignmentsFinalized ? 'red' : 'green'"
        />
        <StatCard
          label="Assignment status"
          :value="summary.assignmentsFinalized ? 'Drawn' : 'Not drawn'"
          :detail="draw?.finalizedAt ? `On ${formatDateTime(draw.finalizedAt)}` : 'Waiting for the draw'"
          :icon="Dices"
          :tone="summary.assignmentsFinalized ? 'green' : 'gold'"
        />
        <StatCard
          label="Generated assignments"
          :value="draw?.assignmentCount ?? 0"
          detail="One gift per participant"
          :icon="Gift"
          tone="red"
        />
      </div>

      <div class="overview-grid">
        <BaseCard padding="md">
          <template #header>
            <h2 class="card-title">Draw readiness</h2>
            <StatusBadge :tone="nextStep.tone === 'warning' ? 'warning' : 'success'">
              {{ summary.assignmentsFinalized ? 'Finalized' : summary.canGenerate ? 'Ready' : 'Not ready' }}
            </StatusBadge>
          </template>

          <progress
            id="draw-progress"
            class="progress"
            :value="Math.min(summary.count, summary.minimumRequired)"
            :max="summary.minimumRequired"
            aria-describedby="draw-progress-label"
          >
            {{ progress }}%
          </progress>
          <p id="draw-progress-label" class="progress-label muted">
            {{ summary.count }} of {{ summary.minimumRequired }} minimum participants registered
          </p>

          <AlertMessage :tone="nextStep.tone" :title="nextStep.title">{{ nextStep.text }}</AlertMessage>

          <template #footer>
            <BaseButton to="/organizer/assignments">Manage assignments</BaseButton>
            <BaseButton to="/organizer/participants" variant="secondary">View participants</BaseButton>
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
          <p v-else class="muted empty">No one has registered yet. Share the registration page to get started!</p>
        </BaseCard>
      </div>
    </template>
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
