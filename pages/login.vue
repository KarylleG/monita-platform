<script setup lang="ts">
import { LogIn } from 'lucide-vue-next'

definePageMeta({ middleware: 'participant-guest' })
useSeoMeta({
  title: 'Participant sign in',
  ogTitle: 'Participant sign in · Monita',
  description: 'Sign in to Monita to see your gift exchanges, update your wishlist and reveal your Monito or Monita.',
  ogDescription: 'Sign in to Monita to see your gift exchanges, update your wishlist and reveal your Monito or Monita.'
})

const auth = useAuth()
const route = useRoute()
const router = useRouter()
const notify = useNotify()

const email = ref('')
const password = ref('')
const remember = ref(false)
const showPassword = ref(false)
const submitting = ref(false)
const fieldErrors = ref<FormErrors<'email' | 'password'>>({})
const formError = ref('')

const redirectTo = computed(() => {
  const target = safeRedirect(route.query.redirect, '/dashboard')
  return target.startsWith('/organizer') ? '/dashboard' : target
})
const expired = computed(() => route.query.reason === 'expired')
// Keep where they were heading (e.g. a join link) when they still need an account.
const registerLink = computed(() =>
  route.query.redirect ? { path: '/register', query: { redirect: redirectTo.value } } : '/register'
)

async function signIn() {
  if (submitting.value) return
  formError.value = ''

  // Friendly checks only; the server verifies everything.
  const errors: FormErrors<'email' | 'password'> = {}
  const emailProblem = validateParticipantField('email', email.value)
  if (emailProblem) errors.email = emailProblem
  if (!password.value) errors.password = 'Please enter your password.'
  fieldErrors.value = errors
  if (Object.keys(errors).length > 0) return

  submitting.value = true
  try {
    const account = await auth.loginParticipant(email.value, password.value, { remember: remember.value })
    password.value = ''
    notify.success(`Welcome back, ${firstName(account.fullName)}!`)
    await router.replace(redirectTo.value)
  } catch (caught) {
    const error = toApiError(caught)
    password.value = ''
    if (error.code === 'INVALID_CREDENTIALS') {
      formError.value = 'That email and password combination is not correct.'
    } else if (error.status === 429) {
      formError.value = 'Too many attempts. For your security, sign-in is paused for a few minutes.'
    } else if (error.code === 'VALIDATION_ERROR') {
      const details = (error.details ?? {}) as FormErrors<'email' | 'password'>
      fieldErrors.value = { email: details.email ?? '', password: details.password ?? '' }
    } else {
      formError.value = error.message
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
        <FestiveIllustration name="stocking" :size="72" />
        <div>
          <span class="eyebrow">Participants</span>
          <h1 class="auth-title">Welcome back!</h1>
        </div>
      </div>
      <p class="muted">Sign in to your participant account to see all your gift exchanges.</p>

      <AlertMessage v-if="expired" tone="info" class="auth-alert">
        Your session ended. Please sign in again.
      </AlertMessage>
      <AlertMessage v-if="formError" tone="error" title="Sign in failed" class="auth-alert">
        {{ formError }}
      </AlertMessage>

      <form class="auth-form" novalidate @submit.prevent="signIn">
        <FormField
          id="login-email"
          v-model="email"
          label="Email address"
          type="email"
          required
          autocomplete="email"
          placeholder="name@example.com"
          :error="fieldErrors.email"
          :disabled="submitting"
        />
        <div class="token-field">
          <FormField
            id="login-password"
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
            aria-controls="login-password"
            @click="showPassword = !showPassword"
          >
            {{ showPassword ? 'Hide password' : 'Show password' }}
          </button>
        </div>

        <label class="check">
          <input v-model="remember" type="checkbox" :disabled="submitting">
          <span>Keep me signed in on this device</span>
        </label>

        <BaseButton type="submit" size="lg" block :loading="submitting" loading-label="Signing in…">
          <LogIn :size="20" />
          Sign in
        </BaseButton>
      </form>

      <template #footer>
        <p class="auth-footer muted">
          New here? <NuxtLink :to="registerLink">Create a participant account</NuxtLink>.
          Organizing an exchange? <NuxtLink to="/organizer/login">Visit the organizer portal</NuxtLink>.
        </p>
      </template>
    </BaseCard>
  </div>
</template>

<style scoped>
.auth-page {
  display: grid;
  place-items: center;
}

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

.token-field { position: relative; }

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

.check {
  display: flex;
  align-items: center;
  gap: 10px;
  font-weight: 600;
  cursor: pointer;
}

.check input {
  width: 20px;
  height: 20px;
  accent-color: var(--red-500);
}

.auth-footer { margin: 0; }
</style>
