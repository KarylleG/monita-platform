<script setup>
useSeoMeta({ title: 'Participant sign in' })

const auth = useAuth()
const route = useRoute()
const router = useRouter()
const notify = useNotify()

const email = ref('')
const code = ref('')
const remember = ref(false)
const showToken = ref(false)
const submitting = ref(false)
const fieldErrors = ref({})
const formError = ref('')

const redirectTo = computed(() => safeRedirect(route.query.redirect, '/dashboard'))
const expired = computed(() => route.query.reason === 'expired')

// Already signed in: skip the form.
onMounted(() => {
  if (auth.isParticipant.value) router.replace(redirectTo.value)
})

async function signIn() {
  if (submitting.value) return
  formError.value = ''

  // Friendly checks only; the server normalises and verifies everything.
  const errors = {}
  const emailProblem = validateParticipantField('email', email.value)
  if (emailProblem) errors.email = emailProblem
  const value = code.value.trim()
  if (!value) errors.code = 'Please enter the personal access code you received when you registered.'
  else if (!looksLikeMemorableCode(value)) errors.code = 'Personal access codes look like GIFT-7319: a word, a dash and four digits.'
  fieldErrors.value = errors
  if (Object.keys(errors).length > 0) return

  submitting.value = true
  try {
    const profile = await auth.loginParticipant(email.value, value, { remember: remember.value })
    code.value = ''
    notify.success(`Welcome back, ${profile.fullName}!`)
    await router.replace(redirectTo.value)
  } catch (error) {
    if (error.code === 'INVALID_CREDENTIALS') {
      formError.value = 'That email and personal access code do not match a registration. Check both for typos and try again.'
    } else if (error.status === 429) {
      formError.value = 'Too many attempts. For your security, sign-in is paused for a few minutes.'
    } else if (error.code === 'VALIDATION_ERROR') {
      fieldErrors.value = { email: error.details?.email ?? '', code: error.details?.accessCode ?? '' }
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
      <p class="muted">
        Sign in with the email you registered with and your personal access code, for example GIFT-7319.
        This is not the event code you used to join.
      </p>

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
            id="login-code"
            v-model="code"
            label="Personal access code"
            :type="showToken ? 'text' : 'password'"
            required
            autocomplete="current-password"
            placeholder="GIFT-7319"
            :maxlength="32"
            :error="fieldErrors.code"
            :disabled="submitting"
          />
          <button
            type="button"
            class="toggle-visibility"
            :aria-pressed="showToken ? 'true' : 'false'"
            aria-controls="login-code"
            @click="showToken = !showToken"
          >
            {{ showToken ? 'Hide code' : 'Show code' }}
          </button>
        </div>

        <label class="check">
          <input v-model="remember" type="checkbox" :disabled="submitting">
          <span>Keep me signed in on this device</span>
        </label>

        <BaseButton type="submit" size="lg" block :loading="submitting" loading-label="Checking your code…">
          Sign in
        </BaseButton>
      </form>

      <template #footer>
        <p class="auth-footer muted">
          Not registered yet? <NuxtLink to="/register">Join the exchange</NuxtLink>.
          Lost your code? Please contact your organizer.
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
