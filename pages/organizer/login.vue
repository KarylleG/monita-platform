<script setup lang="ts">
import { LogIn } from 'lucide-vue-next'

definePageMeta({ middleware: 'organizer-guest' })
useSeoMeta({
  title: 'Organizer sign in',
  ogTitle: 'Organizer sign in · Monita',
  description: 'Sign in as an organizer to manage your gift exchanges, track who has joined and draw names.',
  ogDescription: 'Sign in as an organizer to manage your gift exchanges, track who has joined and draw names.'
})

const auth = useAuth()
const route = useRoute()
const router = useRouter()
const notify = useNotify()

const email = ref('')
const password = ref('')
const showPassword = ref(false)
const submitting = ref(false)
const fieldErrors = ref<FormErrors<'email' | 'password'>>({})
const formError = ref<FormAlert | null>(null)

const redirectTo = computed(() => {
  const target = safeRedirect(route.query.redirect, '/organizer')
  return target.startsWith('/organizer') ? target : '/organizer'
})
const expired = computed(() => route.query.reason === 'expired')

function validate() {
  const errors: FormErrors<'email' | 'password'> = {}
  const emailProblem = validateParticipantField('email', email.value)
  if (emailProblem) errors.email = emailProblem
  if (!password.value) errors.password = 'Please enter your password.'
  fieldErrors.value = errors
  return Object.keys(errors).length === 0
}

function minutesFrom(seconds: unknown): string {
  const minutes = Math.max(1, Math.ceil(Number(seconds || 60) / 60))
  return `${minutes} minute${minutes === 1 ? '' : 's'}`
}

async function signIn() {
  if (submitting.value) return
  formError.value = null
  if (!validate()) return

  submitting.value = true
  try {
    const organizer = await auth.loginOrganizer(email.value, password.value)
    password.value = ''
    notify.success(`Welcome back, ${firstName(organizer.fullName)}!`)
    await router.replace(redirectTo.value)
  } catch (caught) {
    const error = toApiError(caught)
    password.value = ''
    if (error.code === 'INVALID_CREDENTIALS') {
      formError.value = { title: 'Sign in failed', message: 'That email and password combination is not correct.' }
    } else if (error.status === 429) {
      formError.value = {
        title: 'Too many attempts',
        message: `For your security, sign-in is paused. Please try again in ${minutesFrom((error.details as { retryAfterSeconds?: number } | null)?.retryAfterSeconds)}.`
      }
    } else if (error.code === 'VALIDATION_ERROR') {
      fieldErrors.value = fieldErrorsFromApi<'email' | 'password'>(error.details, ['email'])
    } else {
      formError.value = { title: 'Sign in failed', message: error.message }
    }
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div class="container page auth-page">
    <BaseCard padding="lg" ribbon class="auth-card">
      <div class="auth-head">
        <FestiveIllustration name="tree" :size="72" />
        <div>
          <span class="eyebrow">Organizers</span>
          <h1 class="auth-title">Organizer sign in</h1>
        </div>
      </div>
      <p class="muted">
        Sign in with your organizer account to manage your gift exchange events, participants and draws.
      </p>

      <AlertMessage v-if="expired" tone="info" class="auth-alert">
        Your organizer session ended. Please sign in again.
      </AlertMessage>
      <AlertMessage v-if="formError" tone="error" :title="formError.title" class="auth-alert">
        {{ formError.message }}
      </AlertMessage>

      <form class="auth-form" novalidate @submit.prevent="signIn">
        <FormField
          id="organizer-email"
          v-model="email"
          label="Email address"
          type="email"
          required
          autocomplete="email"
          placeholder="you@example.com"
          :error="fieldErrors.email"
          :disabled="submitting"
        />
        <div class="password-field">
          <FormField
            id="organizer-password"
            v-model="password"
            label="Password"
            :type="showPassword ? 'text' : 'password'"
            required
            autocomplete="current-password"
            :error="fieldErrors.password"
            :disabled="submitting"
          />
          <button
            type="button"
            class="toggle-visibility"
            :aria-pressed="showPassword ? 'true' : 'false'"
            aria-controls="organizer-password"
            @click="showPassword = !showPassword"
          >
            {{ showPassword ? 'Hide password' : 'Show password' }}
          </button>
        </div>
        <BaseButton type="submit" size="lg" block :loading="submitting" loading-label="Signing in…">
          <LogIn :size="20" />
          Sign in as organizer
        </BaseButton>
      </form>

      <template #footer>
        <p class="auth-footer muted">
          New organizer? <NuxtLink to="/organizer/register">Create an account</NuxtLink>
        </p>
        <p class="auth-footer muted">
          Taking part in an exchange? <NuxtLink to="/login">Log in as a participant</NuxtLink>
        </p>
      </template>
    </BaseCard>
  </div>
</template>

<style scoped>
.auth-page { display: grid; place-items: center; }
.auth-card { width: 100%; max-width: 520px; }

.auth-head {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 8px;
}

.auth-title { margin: 0; font-size: clamp(1.75rem, 4vw, 2.25rem); }
.auth-alert { margin-bottom: 16px; }

.auth-form {
  display: flex;
  flex-direction: column;
  gap: 18px;
  margin-top: 8px;
}

.password-field { position: relative; }

.toggle-visibility {
  position: absolute;
  top: 0;
  right: 0;
  border: none;
  background: none;
  padding: 2px 4px;
  font: inherit;
  font-size: 0.9rem;
  font-weight: 700;
  color: var(--red-600);
  cursor: pointer;
}

.toggle-visibility:hover { text-decoration: underline; }
.auth-footer { margin: 0; }
.auth-footer + .auth-footer { margin-top: 6px; }
</style>
