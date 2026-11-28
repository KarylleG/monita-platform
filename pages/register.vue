<script setup>
import { CalendarDays, Gift, Search } from 'lucide-vue-next'

useSeoMeta({ title: 'Join the gift exchange' })

const api = useApi()
const auth = useAuth()
const notify = useNotify()
const route = useRoute()
const router = useRouter()

// The event comes from the organizer's invite link (/register?code=...) or
// from a code typed in below.
const code = computed(() => {
  const value = Array.isArray(route.query.code) ? route.query.code[0] : route.query.code
  return typeof value === 'string' ? value.trim() : ''
})
const codeInput = ref('')
const codeError = ref('')
const eventState = ref('idle') // idle | loading | ready | not-found | error
const preview = ref(null) // { name, description, exchangeDate, registrationOpen }
const previewError = ref('')
const previewStatus = ref(0)

const submitting = ref(false)
const serverErrors = ref({})
const formError = ref(null)
const registration = ref(null) // { participant, accessCode, accessToken, event } after success

async function loadPreview() {
  registration.value = null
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
  } catch (error) {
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

async function register(payload) {
  if (submitting.value) return
  submitting.value = true
  formError.value = null
  serverErrors.value = {}

  try {
    registration.value = await api.participants.register({ ...payload, eventCode: code.value })
    notify.success(`Welcome aboard, ${registration.value.participant.fullName}!`, { title: 'You are registered' })
  } catch (error) {
    if (error.code === 'VALIDATION_ERROR') {
      serverErrors.value = fieldErrorsFromApi(error.details)
      formError.value = { title: 'Please check the highlighted fields', message: 'Some details need fixing before we can register you.' }
    } else if (error.code === 'EMAIL_ALREADY_REGISTERED') {
      serverErrors.value = { email: 'This email address is already registered for this exchange. Sign in with your email and personal access code instead.' }
      formError.value = { title: 'Already registered', message: 'Someone has already joined this exchange with this email address.' }
    } else if (error.code === 'REGISTRATION_CLOSED') {
      formError.value = { title: 'Registration is closed', message: 'Names have already been drawn for this exchange. Please ask the organizer if you would like to join.' }
    } else if (error.code === 'EVENT_NOT_FOUND') {
      eventState.value = 'not-found'
      codeInput.value = code.value
    } else {
      formError.value = { title: 'Registration failed', message: error.message }
      notify.error(error.message)
    }
  } finally {
    submitting.value = false
  }
}

// The token was just issued by the backend for this participant, so the
// session can start without another round trip.
async function continueToDashboard({ remember }) {
  const { accessToken, participant, event } = registration.value
  auth.startParticipantSession(accessToken, { ...participant, event }, { remember })
  await router.push('/dashboard')
}

watch(code, loadPreview)
onMounted(loadPreview)
</script>

<template>
  <div class="container page register">
    <div class="register-grid">
      <aside class="register-aside">
        <span class="eyebrow">Join the exchange</span>
        <h1>{{ preview ? preview.name : 'Tell your Monito or Monita what you love' }}</h1>
        <p v-if="preview?.exchangeDate" class="aside-date">
          <CalendarDays :size="18" /> Gift exchange on {{ formatEventDate(preview.exchangeDate) }}
        </p>
        <p v-if="preview?.description" class="aside-note">{{ preview.description }}</p>
        <p class="muted">
          Your wishlist is only shown to the person who draws your name. Your email stays private
          and is only visible to the organizer.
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
          <h2 class="card-title">Which exchange are you joining?</h2>
          <p class="muted">Open the invite link your organizer shared, or enter the event code from it.</p>
          <AlertMessage v-if="eventState === 'not-found'" tone="error" title="Event not found" class="form-alert">
            We could not find a gift exchange with that code. Check it with your organizer.
          </AlertMessage>
          <AlertMessage v-if="eventState === 'error'" tone="error" :title="previewStatus === 429 ? 'Too many attempts' : 'Something went wrong'" class="form-alert">
            {{ previewError }}
          </AlertMessage>
          <form class="code-form" novalidate @submit.prevent="findEvent">
            <FormField
              id="register-code"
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

        <template v-else-if="eventState === 'ready' && !registration && !preview.registrationOpen">
          <h2 class="card-title">Registration is closed</h2>
          <AlertMessage tone="info" title="Names have already been drawn">
            The organizer has already drawn names for {{ preview.name }}. Please ask them if you would still like to join.
          </AlertMessage>
          <p class="closed-hint muted">Already registered? <NuxtLink to="/login">Sign in with your personal access code</NuxtLink>.</p>
        </template>

        <template v-else-if="eventState === 'ready' && !registration">
          <h2 class="card-title">Your details</h2>
          <AlertMessage v-if="formError" tone="error" :title="formError.title" class="form-alert">
            {{ formError.message }}
            <template v-if="serverErrors.email" #action>
              <BaseButton to="/login" size="sm" variant="secondary">Sign in</BaseButton>
            </template>
          </AlertMessage>
          <ParticipantForm
            id-prefix="register"
            :loading="submitting"
            :server-errors="serverErrors"
            submit-label="Register me"
            :submit-icon="Gift"
            loading-label="Registering…"
            @submit="register"
          />
        </template>

        <AccessTokenCard
          v-else-if="registration"
          :code="registration.accessCode"
          :name="registration.participant.fullName"
          :email="registration.participant.email"
          :event-name="registration.event?.name ?? ''"
          @continue="continueToDashboard"
        />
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
