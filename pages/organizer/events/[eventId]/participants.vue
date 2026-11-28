<script setup lang="ts">
import type { EventParticipant } from '~~/shared/types/api'
import { RefreshCw, Search } from 'lucide-vue-next'

definePageMeta({ middleware: 'organizer' })
useSeoMeta({ title: 'Participants' })

const api = useApi()
const auth = useAuth()
const notify = useNotify()
const route = useRoute()

const eventId = computed(() => String(route.params.eventId))
const eventName = ref('')
const notFound = ref(false)
const loading = ref(true)
const refreshing = ref(false)
const errorMessage = ref('')
const participants = ref<EventParticipant[]>([])
const search = ref('')
const sortBy = ref<'oldest' | 'newest' | 'name'>('oldest')

// Details modal
const detailsOpen = ref(false)
const detailsLoading = ref(false)
const detailsError = ref('')
const selected = ref<EventParticipant | null>(null)

const filtered = computed(() => {
  const term = search.value.trim().toLowerCase()
  const matches = term
    ? participants.value.filter((person) =>
        [person.fullName, person.email, person.wishlist, person.dislikes, person.notes]
          .some((value) => String(value ?? '').toLowerCase().includes(term))
      )
    : [...participants.value]

  if (sortBy.value === 'name') return matches.sort((a, b) => a.fullName.localeCompare(b.fullName))
  if (sortBy.value === 'newest') return matches.reverse()
  return matches // API returns oldest first.
})

async function load({ quiet = false } = {}) {
  if (quiet) refreshing.value = true
  else loading.value = true
  errorMessage.value = ''
  try {
    const [eventResult, result] = await Promise.all([
      api.organizer.event(eventId.value),
      api.organizer.participants(eventId.value)
    ])
    eventName.value = eventResult.event.name
    participants.value = result.participants
    if (quiet) notify.success('Participant list refreshed.')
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

async function viewDetails(person: EventParticipant) {
  selected.value = person
  detailsError.value = ''
  detailsOpen.value = true
  detailsLoading.value = true
  try {
    // Always show the latest record from the backend, not the cached list entry.
    const result = await api.organizer.participant(eventId.value, person.id)
    if (selected.value?.id === person.id) selected.value = result.participant
  } catch (caught) {
    const error = toApiError(caught)
    if (await auth.handleAuthError(error, 'organizer')) return
    detailsError.value = error.status === 404
      ? 'This participant no longer exists. They may have withdrawn.'
      : error.message
  } finally {
    detailsLoading.value = false
  }
}

onMounted(load)
</script>

<template>
  <div class="container page">
    <header class="page-header org-header">
      <div>
        <span class="eyebrow">{{ eventName || 'Gift exchange' }}</span>
        <h1>Participants</h1>
        <p>Everyone who has joined this exchange, with their wishlists and preferences.</p>
      </div>
      <BaseButton v-if="!notFound" variant="ghost" size="sm" :loading="refreshing" loading-label="Refreshing…" @click="load({ quiet: true })">
        <RefreshCw :size="16" />
        Refresh
      </BaseButton>
    </header>

    <OrganizerNav v-if="!notFound" :event-id="eventId" />

    <div v-if="loading" class="center-state">
      <LoadingSpinner size="lg" label="Loading participants…" />
    </div>

    <AlertMessage v-else-if="notFound" tone="error" title="Event not found">
      This event does not exist, or it belongs to another organizer.
      <template #action>
        <BaseButton size="sm" variant="secondary" to="/organizer">Back to my events</BaseButton>
      </template>
    </AlertMessage>

    <AlertMessage v-else-if="errorMessage" tone="error" title="We couldn't load participants">
      {{ errorMessage }}
      <template #action>
        <BaseButton size="sm" variant="secondary" @click="load()">Try again</BaseButton>
      </template>
    </AlertMessage>

    <template v-else>
      <div class="toolbar" role="search">
        <div class="search">
          <label for="participant-search" class="sr-only">Search participants</label>
          <Search :size="18" class="search-icon" />
          <input
            id="participant-search"
            v-model="search"
            type="search"
            class="search-input"
            placeholder="Search by name, email or wishlist"
            autocomplete="off"
          >
        </div>
        <div class="sort">
          <label for="participant-sort">Sort by</label>
          <select id="participant-sort" v-model="sortBy" class="sort-select">
            <option value="oldest">Oldest first</option>
            <option value="newest">Newest first</option>
            <option value="name">Name (A–Z)</option>
          </select>
        </div>
      </div>

      <p class="result-count muted" aria-live="polite">
        <template v-if="search.trim()">
          {{ filtered.length }} of {{ participants.length }} participants match “{{ search.trim() }}”
        </template>
        <template v-else>
          {{ participants.length }} {{ participants.length === 1 ? 'participant' : 'participants' }} registered
        </template>
      </p>

      <ul v-if="filtered.length" class="p-grid">
        <li v-for="person in filtered" :key="person.id">
          <ParticipantCard :participant="person" @view="viewDetails" />
        </li>
      </ul>

      <BaseCard v-else padding="lg" class="empty">
        <FestiveIllustration name="snowflake" :size="72" class="empty-art" />
        <h2 class="empty-title">
          {{ participants.length ? 'No matches found' : 'No participants yet' }}
        </h2>
        <p class="muted">
          {{ participants.length ? 'Try a different name or email.' : 'Share the event invite link so people can join.' }}
        </p>
        <BaseButton v-if="search" variant="secondary" @click="search = ''">Clear search</BaseButton>
      </BaseCard>
    </template>

    <BaseModal v-model:open="detailsOpen" :title="selected?.fullName || 'Participant details'" size="lg">
      <div v-if="detailsLoading && !selected" class="center-state small">
        <LoadingSpinner label="Loading details…" />
      </div>
      <AlertMessage v-else-if="detailsError" tone="error">{{ detailsError }}</AlertMessage>
      <template v-else-if="selected">
        <dl class="details-facts">
          <div>
            <dt>Email address</dt>
            <dd>{{ selected.email }}</dd>
          </div>
          <div>
            <dt>Registered</dt>
            <dd>{{ formatDateTime(selected.createdAt) }}</dd>
          </div>
          <div v-if="selected.updatedAt !== selected.createdAt">
            <dt>Last updated</dt>
            <dd>{{ formatDateTime(selected.updatedAt) }}</dd>
          </div>
        </dl>
        <PreferenceDetails
          :wishlist="selected.wishlist"
          :dislikes="selected.dislikes"
          :notes="selected.notes"
        />
        <p v-if="detailsLoading" class="muted refreshing-note">
          <LoadingSpinner size="sm" decorative /> Fetching the latest details…
        </p>
      </template>
      <template #footer>
        <BaseButton variant="secondary" @click="detailsOpen = false">Close</BaseButton>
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

.center-state {
  display: grid;
  place-items: center;
  min-height: 35vh;
}

.center-state.small { min-height: 120px; }

.toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
}

.search {
  position: relative;
  flex: 1 1 320px;
}

.search-icon {
  position: absolute;
  left: 14px;
  top: 50%;
  transform: translateY(-50%);
  color: var(--ink-muted);
  pointer-events: none;
}

.search-input,
.sort-select {
  font: inherit;
  color: var(--ink);
  background: var(--white);
  border: 2px solid var(--border);
  border-radius: var(--radius-pill);
  min-height: 48px;
}

.search-input {
  width: 100%;
  padding: 10px 16px 10px 44px;
}

.sort {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 700;
}

.sort-select { padding: 8px 14px; cursor: pointer; }

.search-input:focus-visible,
.sort-select:focus-visible {
  outline: none;
  border-color: var(--red-500);
  box-shadow: 0 0 0 4px var(--pink-100);
}

.result-count { margin: 0 0 16px; font-size: 0.95rem; }

.p-grid {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 16px;
}

.empty { text-align: center; }
.empty-art { margin: 0 auto 8px; }
.empty-title { font-size: 1.4rem; }

.details-facts {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 12px;
  margin: 0 0 20px;
}

.details-facts dt {
  font-size: 0.8rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--ink-muted);
}

.details-facts dd {
  margin: 2px 0 0;
  font-weight: 600;
  overflow-wrap: anywhere;
}

@media (max-width: 640px) {
  .org-header { flex-direction: column; align-items: flex-start; }
  .sort { width: 100%; }
  .sort-select { flex: 1; }
  .p-grid { grid-template-columns: 1fr; }
}

.refreshing-note {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 12px 0 0;
  font-size: 0.9rem;
}
</style>
