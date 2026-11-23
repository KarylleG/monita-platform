<script setup>
useSeoMeta({ title: 'Participant sign in' })

const auth = useAuth()
const route = useRoute()
const router = useRouter()
const notify = useNotify()

const token = ref('')
const remember = ref(false)
const showToken = ref(false)
const submitting = ref(false)
const fieldError = ref('')
const formError = ref('')

const redirectTo = computed(() => safeRedirect(route.query.redirect, '/dashboard'))
const expired = computed(() => route.query.reason === 'expired')

// Already signed in: skip the form.
onMounted(() => {
  if (auth.isParticipant.value) router.replace(redirectTo.value)
})

async function signIn() {
  if (submitting.value) return
  fieldError.value = ''
  formError.value = ''

  const value = token.value.trim()
  if (!value) {
    fieldError.value = 'Please paste the access key you received when you registered.'
    return
  }
  if (!/^[A-Za-z0-9._~+/=-]+$/.test(value)) {
    fieldError.value = 'That does not look like an access key. It contains only letters, numbers, - and _.'
    return
  }

  submitting.value = true
  try {
    const profile = await auth.loginParticipant(value, { remember: remember.value })
    notify.success(`Welcome back, ${profile.fullName}!`)
    await router.replace(redirectTo.value)
  } catch (error) {
    if (error.status === 401) {
      fieldError.value = 'We could not find a registration with that access key. Check for typos and try again.'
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
      <p class="muted">Sign in with the personal access key you received when you registered.</p>

      <AlertMessage v-if="expired" tone="info" class="auth-alert">
        Your session ended. Please sign in again.
      </AlertMessage>
      <AlertMessage v-if="formError" tone="error" title="Sign in failed" class="auth-alert">
        {{ formError }}
      </AlertMessage>

      <form class="auth-form" novalidate @submit.prevent="signIn">
        <div class="token-field">
          <FormField
            id="login-token"
            v-model="token"
            label="Access key"
            :type="showToken ? 'text' : 'password'"
            required
            autocomplete="current-password"
            placeholder="Paste your access key"
            :error="fieldError"
            :disabled="submitting"
          />
          <button
            type="button"
            class="toggle-visibility"
            :aria-pressed="showToken ? 'true' : 'false'"
            aria-controls="login-token"
            @click="showToken = !showToken"
          >
            {{ showToken ? 'Hide key' : 'Show key' }}
          </button>
        </div>

        <label class="check">
          <input v-model="remember" type="checkbox" :disabled="submitting">
          <span>Keep me signed in on this device</span>
        </label>

        <BaseButton type="submit" size="lg" block :loading="submitting" loading-label="Checking your key…">
          Sign in
        </BaseButton>
      </form>

      <template #footer>
        <p class="auth-footer muted">
          Not registered yet? <NuxtLink to="/register">Join the exchange</NuxtLink>.
          Lost your key? Please contact your organizer.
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
