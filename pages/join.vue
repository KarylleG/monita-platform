<script setup lang="ts">
import type { PublicEventPreview } from '~~/shared/types/api'
import { CalendarClock, CalendarDays, Gift, Search, Wallet } from 'lucide-vue-next'

/**
 * Join a gift exchange with an event access code (e.g. MERRY-4821), using
 * the signed-in participant account. Invite links open /join?code=...;
 * visitors without a session are sent to sign in (or create an account)
 * first and come straight back here.
 *
 * The wishlist entered here belongs to THIS event only.
 */
definePageMeta({ middleware: 'participant' })
useSeoMeta({ title: 'Join a gift exchange' })

const api = useApi()
const auth = useAuth()
const notify = useNotify()
const route = useRoute()
const router = useRouter()

const code = computed(() => {
  const value = Array.isArray(route.query.code) ? route.query.code[0] : route.query.code
  return typeof value === 'string' ? value.trim() : ''
})
const codeInput = ref('')
const codeError = ref('')
const eventState = ref<'idle' | 'loading' | 'ready' | 'not-found' | 'error'>('idle')
const preview = ref<PublicEventPreview | null>(null)
const previewError = ref('')
const previewStatus = ref(0)

const submitting = ref(false)
const serverErrors = ref<FormErrors<PreferenceField>>({})
const formError = ref<FormAlert | null>(null)

const firstNameOfAccount = computed(() => (auth.participantAccount.value ? firstName(auth.participantAccount.value.fullName) : ''))

async function loadPreview() {
  formError.value = null
  serverErrors.value = {}
  if (!code.value) {
    eventState.value = 'idle'
    preview.value = null
    return
  }
  eventState.value = 'loading'
  try {
    preview.value = (await api.events.byCode(code.value)).event
    eventState.value = 'ready'
  } catch (caught) {
    const error = toApiError(caught)
    preview.value = null
    codeInput.value = code.value
    if (error.code === 'EVENT_NOT_FOUND') {
      eventState.value = 'not-found'
    } else {
      eventState.value = 'error'
      previewStatus.value = error.status
      previewError.value = error.message
    }
  }
}

async function findEvent() {
  const value = codeInput.value.trim()
  if (!value) codeError.value = 'Please enter the event code from your invitation.'
  else if (!looksLikeMemorableCode(value)) codeError.value = 'Event codes look like MERRY-4821: a word, a dash and four digits.'
  else codeError.value = ''
  if (codeError.value) return
  if (value.toUpperCase() === code.value.toUpperCase()) return loadPreview()
  await router.replace({ query: { code: value } })
}

async function join(payload: Partial<ParticipantFormValues>) {
  if (submitting.value) return
  submitting.value = true
  formError.value = null
  serverErrors.value = {}

  try {
    const { registration } = await api.participant.join({ ...payload, eventCode: code.value })
    notify.success(`You joined ${registration.event!.name}!`, { title: 'Welcome to the exchange' })
    await router.push(`/exchanges/${registration.id}`)
  } catch (caught) {
    const error = toApiError(caught)
    if (await auth.handleAuthError(error, 'participant')) return
    if (error.code === 'VALIDATION_ERROR') {
      serverErrors.value = fieldErrorsFromApi(error.details, PREFERENCE_FIELDS)
      formError.value = { title: 'Please check the highlighted fields', message: 'Some details need fixing before you can join.' }
    } else if (error.code === 'ALREADY_JOINED') {
      formError.value = {
        title: 'You already joined this exchange',
        message: 'Your account is already registered for this gift exchange.',
        existing: (error.details as { registrationId?: string | null } | null)?.registrationId ?? null
      }
    } else if (error.code === 'REGISTRATION_CLOSED') {
      formError.value = { title: 'Registration is closed', message: error.message }
    } else if (error.code === 'EVENT_NOT_FOUND') {
      eventState.value = 'not-found'
      codeInput.value = code.value
    } else {
      formError.value = { title: 'Could not join', message: error.message }
    }
  } finally {
    submitting.value = false
  }
}

watch(code, loadPreview)
onMounted(loadPreview)
</script>

<template>
  <div class="container page register">
    <div class="register-grid">
      <aside class="register-aside">
        <span class="eyebrow">Join a gift exchange</span>
        <h1>{{ preview ? preview.name : 'Which exchange are you joining?' }}</h1>
        <p v-if="preview?.exchangeDate" class="aside-date">
          <CalendarDays :size="18" /> Gift exchange on {{ formatEventDate(preview.exchangeDate) }}
        </p>
        <p v-if="preview?.giftBudget" class="aside-date">
          <Wallet :size="18" /> Gift budget {{ preview.giftBudget }}
        </p>
        <p v-if="preview?.registrationDeadline && preview.registrationOpen" class="aside-date">
          <CalendarClock :size="18" /> Join by {{ formatEventDate(preview.registrationDeadline) }}
        </p>
        <p v-if="preview?.description" class="aside-note">{{ preview.description }}</p>
        <p class="muted">
          Signed in as <strong>{{ auth.participantAccount.value?.email }}</strong>. Your wishlist here is only for this
          exchange. The organizer and the person who draws your name can see it.
        </p>
        <div class="aside-art" aria-hidden="true">
          <FestiveIllustration name="gift" :size="140" />
          <FestiveIllustration name="snowflake" :size="60" class="aside-flake" />
        </div>
      </aside>

      <BaseCard padding="lg" ribbon class="register-card">
        <div v-if="eventState === 'loading'" class="center-state">
          <LoadingSpinner label="Finding your gift exchange…" />
        </div>

        <template v-else-if="eventState === 'idle' || eventState === 'not-found' || eventState === 'error'">
          <h2 class="card-title">Enter your event code</h2>
          <p class="muted">Open the invite link your organizer shared, or type the event code from it.</p>
          <AlertMessage v-if="eventState === 'not-found'" tone="error" title="Event not found" class="form-alert">
            We could not find a gift exchange with that code. Check it with your organizer.
          </AlertMessage>
          <AlertMessage v-if="eventState === 'error'" tone="error" :title="previewStatus === 429 ? 'Too many attempts' : 'Something went wrong'" class="form-alert">
            {{ previewError }}
          </AlertMessage>
          <form class="code-form" novalidate @submit.prevent="findEvent">
            <FormField
              id="join-code"
              v-model="codeInput"
              label="Event code"
              required
              autocomplete="off"
              placeholder="MERRY-4821"
              hint="A word and four digits, for example MERRY-4821. Capital letters are optional."
              :maxlength="32"
              :error="codeError"
            />
            <BaseButton type="submit" size="lg" block>
              <Search :size="20" />
              Find my exchange
            </BaseButton>
          </form>
        </template>

        <template v-else-if="eventState === 'ready' && preview && !preview.registrationOpen">
          <h2 class="card-title">Registration is closed</h2>
          <AlertMessage tone="info" :title="closedRegistrationTitle(preview.registrationClosedReason)">
            {{ closedRegistrationMessage(preview.registrationClosedReason, preview.name) }}
          </AlertMessage>
          <p class="closed-hint muted">Already joined? <NuxtLink to="/dashboard">See my gift exchanges</NuxtLink>.</p>
        </template>

        <template v-else-if="eventState === 'ready'">
          <h2 class="card-title">{{ firstNameOfAccount ? `Your wishlist, ${firstNameOfAccount}` : 'Your wishlist' }}</h2>
          <AlertMessage v-if="formError" :tone="formError.existing ? 'info' : 'error'" :title="formError.title" class="form-alert">
            {{ formError.message }}
            <template v-if="formError.existing" #action>
              <BaseButton :to="`/exchanges/${formError.existing}`" size="sm" variant="secondary">Open it</BaseButton>
            </template>
          </AlertMessage>
          <p class="muted form-intro">All optional, and you can change them later. The organizer and the person who draws your name can see them.</p>
          <ParticipantForm
            id-prefix="join"
            :fields="PREFERENCE_FIELDS"
            :loading="submitting"
            :server-errors="serverErrors"
            submit-label="Join this exchange"
            :submit-icon="Gift"
            loading-label="Joining…"
            @submit="join"
          />
        </template>
      </BaseCard>
    </div>
  </div>
</template>

<style scoped>
.register-grid {
  display: grid;
  grid-template-columns: minmax(0, 0.8fr) minmax(0, 1.4fr);
  gap: 40px;
  align-items: start;
}

.register-aside { position: sticky; top: 100px; }
.register-aside h1 { overflow-wrap: anywhere; }

.aside-date {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 700;
}

.aside-date .lucide { color: var(--red-500); }

.aside-note {
  padding: 12px 14px;
  border-radius: var(--radius-md);
  background: var(--white);
  border: 1px solid var(--border);
  white-space: pre-line;
  overflow-wrap: anywhere;
}

.aside-art {
  position: relative;
  margin-top: 24px;
  width: 180px;
}

.aside-flake { position: absolute; top: -10px; right: 0; }

.card-title { margin-bottom: 16px; }
.form-alert { margin-bottom: 20px; }
.form-intro { margin-top: -8px; }

.center-state {
  display: grid;
  place-items: center;
  min-height: 200px;
}

.code-form {
  display: flex;
  flex-direction: column;
  gap: 18px;
  margin-top: 8px;
}

.closed-hint { margin: 16px 0 0; }

@media (max-width: 900px) {
  .register-grid { grid-template-columns: 1fr; gap: 24px; }
  .register-aside { position: static; }
  .aside-art { display: none; }
}
</style>
