<script setup lang="ts">
import { Check, Circle, UserPlus } from 'lucide-vue-next'

definePageMeta({ middleware: 'participant-guest' })
useSeoMeta({
  title: 'Create your participant account',
  ogTitle: 'Join the fun on Monita',
  description: 'Create a free Monita account to join gift exchanges, share your wishlist and find out who you are gifting.',
  ogDescription: 'Create a free Monita account to join gift exchanges, share your wishlist and find out who you are gifting.'
})

const auth = useAuth()
const route = useRoute()
const router = useRouter()
const notify = useNotify()

const form = reactive(emptyAccountForm())
const showPassword = ref(false)
const showConfirm = ref(false)
const submitting = ref(false)
const attempted = ref(false)
const fieldErrors = ref<FormErrors<AccountField>>({})
const formError = ref<FormAlert | null>(null)

const { temporaryStorage } = useStorageStatus()
const checks = computed(() => passwordChecks(form.password))

// After creating the account: continue to the event they were invited to
// (old invite links used /register?code=...), or wherever they were heading.
const nextStep = computed(() => {
  const code = Array.isArray(route.query.code) ? route.query.code[0] : route.query.code
  if (typeof code === 'string' && code.trim()) return { path: '/join', query: { code: code.trim() } }
  const target = safeRedirect(route.query.redirect, '/join')
  return target.startsWith('/organizer') ? '/join' : target
})
const signInLink = computed(() => ({ path: '/login', query: route.query.redirect ? { redirect: route.query.redirect } : {} }))

// After the first submit, keep feedback live as people fix their input.
watch(form, () => {
  if (attempted.value) fieldErrors.value = validateAccountForm(form)
})

async function register() {
  if (submitting.value) return
  attempted.value = true
  formError.value = null
  fieldErrors.value = validateAccountForm(form)
  if (Object.keys(fieldErrors.value).length > 0) {
    formError.value = { title: 'Please check the highlighted fields', message: 'A few details need fixing before we can create your account.' }
    return
  }

  submitting.value = true
  try {
    const account = await auth.registerParticipant({
      fullName: form.fullName.trim(),
      email: form.email.trim(),
      password: form.password,
      confirmPassword: form.confirmPassword
    })
    Object.assign(form, emptyAccountForm())
    notify.success(`Welcome, ${firstName(account.fullName)}! Now join your first gift exchange.`, { title: 'Account created' })
    await router.replace(nextStep.value)
  } catch (caught) {
    const error = toApiError(caught)
    if (error.code === 'VALIDATION_ERROR') {
      fieldErrors.value = fieldErrorsFromApi<AccountField>(error.details, ['fullName', 'email', 'password', 'confirmPassword'])
      formError.value = { title: 'Please check the highlighted fields', message: 'A few details need fixing before we can create your account.' }
    } else if (error.code === 'EMAIL_ALREADY_REGISTERED') {
      fieldErrors.value = { email: 'An account already uses this email address.' }
      formError.value = { title: 'You already have an account', message: 'Sign in with this email address instead.', signIn: true }
    } else if (error.status === 429) {
      formError.value = { title: 'Too many new accounts', message: 'Too many accounts were created from this network. Please try again later.' }
    } else {
      formError.value = { title: 'Registration failed', message: error.message }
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
        <FestiveIllustration name="gift" :size="72" />
        <div>
          <span class="eyebrow">Participants</span>
          <h1 class="auth-title">Create your account</h1>
        </div>
      </div>
      <p class="muted">
        One account for all your gift exchanges. After signing up, enter the event code from your organizer to join
        an exchange, and use the same account for every other exchange you are invited to.
      </p>

      <AlertMessage v-if="temporaryStorage" tone="warning" title="Development preview" class="auth-alert">
        Accounts are kept in temporary server memory for now. They disappear whenever the server restarts.
      </AlertMessage>
      <AlertMessage v-if="formError" tone="error" :title="formError.title" class="auth-alert">
        {{ formError.message }}
        <template v-if="formError.signIn" #action>
          <BaseButton :to="signInLink" size="sm" variant="secondary">Sign in</BaseButton>
        </template>
      </AlertMessage>

      <form class="auth-form" novalidate @submit.prevent="register">
        <FormField
          id="register-fullName"
          v-model="form.fullName"
          label="Full name"
          required
          autocomplete="name"
          placeholder="e.g. Maria Santos"
          :maxlength="100"
          :error="fieldErrors.fullName"
          :disabled="submitting"
        />
        <FormField
          id="register-email"
          v-model="form.email"
          label="Email address"
          type="email"
          required
          autocomplete="email"
          placeholder="name@example.com"
          :error="fieldErrors.email"
          :disabled="submitting"
        />
        <div class="password-field">
          <FormField
            id="register-password"
            v-model="form.password"
            label="Password"
            :type="showPassword ? 'text' : 'password'"
            required
            autocomplete="new-password"
            :error="fieldErrors.password"
            :disabled="submitting"
          />
          <button
            type="button"
            class="toggle-visibility"
            :aria-pressed="showPassword ? 'true' : 'false'"
            aria-controls="register-password"
            @click="showPassword = !showPassword"
          >
            {{ showPassword ? 'Hide password' : 'Show password' }}
          </button>
        </div>
        <ul class="password-checks" aria-label="Password requirements">
          <li v-for="check in checks" :key="check.id" :class="{ 'is-met': check.met }">
            <Check v-if="check.met" :size="16" />
            <Circle v-else :size="16" />
            <span>{{ check.label }}</span>
            <span class="sr-only">{{ check.met ? '(met)' : '(not met yet)' }}</span>
          </li>
        </ul>
        <div class="password-field">
          <FormField
            id="register-confirm-password"
            v-model="form.confirmPassword"
            label="Confirm password"
            :type="showConfirm ? 'text' : 'password'"
            required
            autocomplete="new-password"
            :error="fieldErrors.confirmPassword"
            :disabled="submitting"
          />
          <button
            type="button"
            class="toggle-visibility"
            :aria-pressed="showConfirm ? 'true' : 'false'"
            aria-controls="register-confirm-password"
            @click="showConfirm = !showConfirm"
          >
            {{ showConfirm ? 'Hide password' : 'Show password' }}
          </button>
        </div>
        <BaseButton type="submit" size="lg" block :loading="submitting" loading-label="Creating your account…">
          <UserPlus :size="20" />
          Create account
        </BaseButton>
        <p class="auth-legal muted">
          By creating an account, you agree to the <NuxtLink to="/terms" target="_blank">Terms of Use</NuxtLink> and
          confirm you have read the <NuxtLink to="/privacy" target="_blank">Privacy Policy</NuxtLink>.
        </p>
      </form>

      <template #footer>
        <p class="auth-footer muted">
          Already have an account? <NuxtLink :to="signInLink">Sign in</NuxtLink>.
          Organizing an exchange? <NuxtLink to="/organizer/register">Create an organizer account</NuxtLink>.
        </p>
      </template>
    </BaseCard>
  </div>
</template>

<style scoped>
.auth-page { display: grid; place-items: center; }
.auth-card { width: 100%; max-width: 560px; }

.auth-head {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 8px;
}

.auth-title { margin: 0; font-size: clamp(1.6rem, 4vw, 2.1rem); }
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

.password-checks {
  list-style: none;
  margin: -8px 0 0;
  padding: 12px 14px;
  display: grid;
  gap: 6px;
  border-radius: var(--radius-md);
  background: var(--pink-50);
  border: 1px solid var(--border);
  font-size: 0.92rem;
}

.password-checks li {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--ink-muted);
}

.password-checks li.is-met { color: var(--green-700); font-weight: 700; }

.auth-footer { margin: 0; }
.auth-legal { margin: 0; font-size: 0.9rem; }

@media (max-width: 520px) {
  .auth-head { flex-direction: column; align-items: flex-start; }
}
</style>
