<script setup>
import { Gift } from 'lucide-vue-next'

useSeoMeta({ title: 'Join the gift exchange' })

const api = useApi()
const auth = useAuth()
const notify = useNotify()
const router = useRouter()

const submitting = ref(false)
const serverErrors = ref({})
const formError = ref(null)
const registration = ref(null) // { participant, accessToken } after success

async function register(payload) {
  if (submitting.value) return
  submitting.value = true
  formError.value = null
  serverErrors.value = {}

  try {
    registration.value = await api.participants.register(payload)
    notify.success(`Welcome aboard, ${registration.value.participant.fullName}!`, { title: 'You are registered' })
  } catch (error) {
    if (error.code === 'VALIDATION_ERROR') {
      serverErrors.value = fieldErrorsFromApi(error.details)
      formError.value = { title: 'Please check the highlighted fields', message: 'Some details need fixing before we can register you.' }
    } else if (error.code === 'EMAIL_ALREADY_REGISTERED') {
      serverErrors.value = { email: 'This email address is already registered. Sign in with your access key instead.' }
      formError.value = { title: 'Already registered', message: 'Someone has already joined with this email address.' }
    } else if (error.code === 'REGISTRATION_CLOSED') {
      formError.value = { title: 'Registration is closed', message: 'Names have already been drawn for this exchange. Please ask the organizer if you would like to join.' }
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
  const { accessToken, participant } = registration.value
  auth.startParticipantSession(accessToken, participant, { remember })
  await router.push('/dashboard')
}
</script>

<template>
  <div class="container page register">
    <div class="register-grid">
      <aside class="register-aside">
        <span class="eyebrow">Join the exchange</span>
        <h1>Tell your Monito or Monita what you love</h1>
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
        <template v-if="!registration">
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
          v-else
          :token="registration.accessToken"
          :name="registration.participant.fullName"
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

.aside-art {
  position: relative;
  margin-top: 24px;
  width: 180px;
}

.aside-flake { position: absolute; top: -10px; right: 0; }

.card-title { margin-bottom: 16px; }
.form-alert { margin-bottom: 20px; }

@media (max-width: 900px) {
  .register-grid { grid-template-columns: 1fr; gap: 24px; }
  .register-aside { position: static; }
  .aside-art { display: none; }
}
</style>
