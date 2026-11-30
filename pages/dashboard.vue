<script setup lang="ts">
import type { RegistrationView } from '~~/shared/types/api'
import { CalendarDays, Eye, Gift, Hand, Plus, RefreshCw, Save, Search, UserRound, Wallet } from 'lucide-vue-next'

/**
 * "My Gift Exchanges": every event the signed-in participant has joined with
 * their account, each with its own status and actions.
 */
definePageMeta({ middleware: 'participant' })
useSeoMeta({ title: 'My gift exchanges' })

const api = useApi()
const auth = useAuth()
const notify = useNotify()
const router = useRouter()

const loading = ref(true)
const refreshing = ref(false)
const loadError = ref('')
const registrations = ref<RegistrationView[]>([])

const codeInput = ref('')
const codeError = ref('')

const greetingName = computed(() => (auth.participantAccount.value ? firstName(auth.participantAccount.value.fullName) : ''))
const { temporaryStorage } = useStorageStatus()

function eventStatus(registration: RegistrationView) {
  return registration.event?.namesDrawn
    ? { tone: 'success', label: 'Names drawn' } as const
    : { tone: 'warning', label: 'Waiting for the draw' } as const
}

function registrationStatus(registration: RegistrationView): string {
  return registration.event?.namesDrawn ? 'Your Monito/Monita is ready' : 'Registered'
}

async function load({ quiet = false, silent = false } = {}) {
  if (quiet) refreshing.value = true
  else loading.value = true
  loadError.value = ''
  try {
    registrations.value = (await api.participant.registrations()).registrations
    if (quiet && !silent) notify.success('Gift exchanges refreshed.')
  } catch (caught) {
    const error = toApiError(caught)
    if (await auth.handleAuthError(error, 'participant')) return
    loadError.value = error.message
  } finally {
    loading.value = false
    refreshing.value = false
  }
}

async function goJoin() {
  const value = codeInput.value.trim()
  if (!value) codeError.value = 'Please enter the event code from your invitation.'
  else if (!looksLikeMemorableCode(value)) codeError.value = 'Event codes look like MERRY-4821: a word, a dash and four digits.'
  else codeError.value = ''
  if (!codeError.value) await router.push({ path: '/join', query: { code: value } })
}

// Profile: the account's name (the email is fixed). Saved to the server, so
// it survives refreshes and shows on every exchange the account joined.
const profileOpen = ref(false)
const profileSaving = ref(false)
const profileName = ref('')
const profileError = ref('')
const profileFieldError = ref('')

function openProfile() {
  profileName.value = auth.participantAccount.value?.fullName ?? ''
  profileError.value = ''
  profileFieldError.value = ''
  profileOpen.value = true
}

async function saveProfile() {
  if (profileSaving.value) return
  profileFieldError.value = validateParticipantField('fullName', profileName.value)
  if (profileFieldError.value) return
  profileSaving.value = true
  profileError.value = ''
  try {
    const account = await auth.updateParticipantProfile(profileName.value)
    profileOpen.value = false
    notify.success(`Saved. Organizers will now see you as ${account.fullName}.`, { title: 'Profile updated' })
    await load({ quiet: true, silent: true })
  } catch (caught) {
    const error = toApiError(caught)
    if (await auth.handleAuthError(error, 'participant')) return
    const details = (error.details ?? {}) as FormErrors<'fullName'>
    if (error.code === 'VALIDATION_ERROR' && details.fullName) profileFieldError.value = details.fullName
    else profileError.value = error.message
  } finally {
    profileSaving.value = false
  }
}

onMounted(load)
</script>

<template>
  <div class="container page">
    <header class="page-header dash-header">
      <div>
        <span class="eyebrow">My dashboard</span>
        <h1>{{ greetingName ? `Hi, ${greetingName}!` : 'Welcome!' }} <Hand class="inline-icon" /></h1>
        <p>All your Monito-Monita exchanges in one place, each with its own wishlist and draw.</p>
        <p v-if="auth.participantAccount.value" class="account-line muted">
          <UserRound :size="16" /> {{ auth.participantAccount.value.fullName }} · {{ auth.participantAccount.value.email }}
        </p>
      </div>
      <div class="header-actions">
        <BaseButton variant="secondary" size="sm" @click="openProfile">
          <UserRound :size="16" />
          Edit profile
        </BaseButton>
        <BaseButton variant="ghost" size="sm" :loading="refreshing" loading-label="Refreshing…" @click="load({ quiet: true })">
          <RefreshCw :size="16" />
          Refresh
        </BaseButton>
        <BaseButton to="/join">
          <Plus :size="18" />
          Join another event
        </BaseButton>
      </div>
    </header>

    <AlertMessage v-if="temporaryStorage" tone="warning" title="Development preview" class="spaced">
      Accounts and gift exchanges are kept in temporary server memory and are lost when the server restarts.
    </AlertMessage>

    <div v-if="loading" class="center-state">
      <LoadingSpinner size="lg" label="Loading your gift exchanges…" />
    </div>

    <AlertMessage v-else-if="loadError" tone="error" title="We couldn't load your gift exchanges">
      {{ loadError }}
      <template #action>
        <BaseButton size="sm" variant="secondary" @click="load()">Try again</BaseButton>
      </template>
    </AlertMessage>

    <template v-else>
      <h2 class="section-title">My Gift Exchanges</h2>

      <BaseCard v-if="registrations.length === 0" padding="lg" ribbon class="empty">
        <FestiveIllustration name="stocking" :size="110" />
        <h3 class="empty-title">You haven't joined a gift exchange yet</h3>
        <p class="muted">
          Got an invitation? Enter the event code from your organizer, like <strong>MERRY-4821</strong>, to join.
        </p>
        <form class="empty-form" novalidate @submit.prevent="goJoin">
          <FormField
            id="dashboard-code"
            v-model="codeInput"
            label="Event code"
            placeholder="MERRY-4821"
            autocomplete="off"
            :maxlength="32"
            :error="codeError"
          />
          <BaseButton type="submit" size="lg">
            <Search :size="20" />
            Find my exchange
          </BaseButton>
        </form>
      </BaseCard>

      <ul v-else class="exchange-grid" aria-label="My gift exchanges">
        <li v-for="registration in registrations" :key="registration.id">
          <BaseCard as="article" padding="md" class="exchange-card" :class="{ 'exchange-card--ready': registration.event?.namesDrawn }">
            <div class="exchange-top">
              <StatusBadge :tone="eventStatus(registration).tone">{{ eventStatus(registration).label }}</StatusBadge>
              <h3 class="exchange-name">{{ registration.event?.name ?? 'Gift exchange' }}</h3>
            </div>
            <p v-if="registration.event?.exchangeDate" class="exchange-meta">
              <CalendarDays :size="16" /> {{ formatEventDate(registration.event.exchangeDate) }}
            </p>
            <p v-if="registration.event?.giftBudget" class="exchange-meta">
              <Wallet :size="16" /> Budget {{ registration.event.giftBudget }}
            </p>
            <p class="exchange-meta">
              <Gift :size="16" /> {{ registrationStatus(registration) }}
            </p>
            <p class="exchange-wishlist muted">
              <template v-if="registration.wishlist">Wishlist: {{ registration.wishlist }}</template>
              <template v-else>No wishlist yet for this exchange.</template>
            </p>

            <template #footer>
              <BaseButton :to="`/exchanges/${registration.id}`" size="sm" :variant="registration.event?.namesDrawn ? 'secondary' : 'primary'">
                <Eye :size="16" />
                View event
              </BaseButton>
              <BaseButton v-if="registration.event?.namesDrawn" :to="`/exchanges/${registration.id}/reveal`" size="sm">
                <Gift :size="16" />
                Reveal my Monito/Monita
              </BaseButton>
            </template>
          </BaseCard>
        </li>
      </ul>
    </template>

    <BaseModal v-model:open="profileOpen" title="Edit profile" size="sm" :persistent="profileSaving">
      <AlertMessage v-if="profileError" tone="error" class="spaced">{{ profileError }}</AlertMessage>
      <form id="profile-form" novalidate @submit.prevent="saveProfile">
        <FormField
          id="profile-name"
          v-model="profileName"
          label="Full name"
          required
          autocomplete="name"
          :maxlength="100"
          hint="Shown to your organizers and to the person who draws your name."
          :error="profileFieldError"
          :disabled="profileSaving"
        />
        <p class="muted profile-email">
          Email: <strong>{{ auth.participantAccount.value?.email }}</strong> (used to sign in; it can't be changed here)
        </p>
      </form>
      <template #footer>
        <BaseButton variant="secondary" :disabled="profileSaving" @click="profileOpen = false">Cancel</BaseButton>
        <BaseButton type="submit" form="profile-form" :loading="profileSaving" loading-label="Saving…">
          <Save :size="18" />
          Save profile
        </BaseButton>
      </template>
    </BaseModal>
  </div>
</template>

<style scoped>
.account-line {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin-top: 6px;
  overflow-wrap: anywhere;
}

.account-line .lucide { color: var(--red-500); }
.profile-email { margin: 12px 0 0; font-size: 0.95rem; overflow-wrap: anywhere; }

.dash-header {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
}

.dash-header p { margin: 0; }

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

.section-title { font-size: 1.6rem; margin-bottom: 16px; }

.empty {
  max-width: 620px;
  margin: 8px auto 0;
  text-align: center;
  display: grid;
  justify-items: center;
  gap: 8px;
}

.empty-title { margin: 8px 0 0; font-size: 1.4rem; }
.empty p { max-width: 48ch; }

.empty-form {
  width: 100%;
  max-width: 360px;
  display: grid;
  gap: 12px;
  text-align: left;
}

.exchange-grid {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 320px), 1fr));
  gap: 20px;
}

.exchange-grid > li { display: flex; }
.exchange-card { width: 100%; display: flex; flex-direction: column; }
.exchange-card :deep(.card-footer) { margin-top: auto; flex-wrap: wrap; }

.exchange-card--ready {
  background: linear-gradient(135deg, var(--white), var(--green-50));
  border-color: var(--green-100);
}

/* Badge above the name so long names keep the full card width. */
.exchange-top {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
  margin-bottom: 10px;
}

.exchange-name {
  margin: 0;
  font-size: 1.3rem;
  overflow-wrap: anywhere;
}

.exchange-meta {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 0 0 6px;
  font-weight: 700;
}

.exchange-meta .lucide { color: var(--red-500); }

.exchange-wishlist {
  margin: 8px 0 0;
  overflow-wrap: anywhere;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

@media (max-width: 640px) {
  .dash-header { flex-direction: column; align-items: flex-start; }
}
</style>
