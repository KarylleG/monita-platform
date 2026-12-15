<script setup lang="ts">
import { Check, Circle, UserPlus } from 'lucide-vue-next'

definePageMeta({ middleware: 'organizer-guest' })
useSeoMeta({
  title: 'Create an organizer account',
  ogTitle: 'Host a gift exchange on Monita',
  description: 'Create a free organizer account to set up a Monito-Monita gift exchange, invite participants and draw names.',
  ogDescription: 'Create a free organizer account to set up a Monito-Monita gift exchange, invite participants and draw names.'
})

const auth = useAuth()
const router = useRouter()
const notify = useNotify()

const form = reactive(emptyOrganizerForm())
const showPassword = ref(false)
const submitting = ref(false)
const attempted = ref(false)
const fieldErrors = ref<FormErrors<AccountField>>({})
const formError = ref<FormAlert | null>(null)

const { temporaryStorage } = useStorageStatus()
const checks = computed(() => passwordChecks(form.password))

// After the first submit, keep feedback live as people fix their input.
watch(form, () => {
  if (attempted.value) fieldErrors.value = validateOrganizerForm(form)
})

async function register() {
  if (submitting.value) return
  attempted.value = true
  formError.value = null
  fieldErrors.value = validateOrganizerForm(form)
  if (Object.keys(fieldErrors.value).length > 0) {
    formError.value = { title: 'Please check the highlighted fields', message: 'A few details need fixing before we can create your account.' }
    return
  }

  submitting.value = true
  try {
    const { organizer } = await auth.registerOrganizer({
      fullName: form.fullName.trim(),
      email: form.email.trim(),
      password: form.password,
      confirmPassword: form.confirmPassword
    })
    Object.assign(form, emptyOrganizerForm())
    notify.success(`Welcome, ${firstName(organizer.fullName)}! Create your first gift exchange.`, { title: 'Account created' })
    await router.replace('/organizer')
  } catch (caught) {
    const error = toApiError(caught)
    if (error.code === 'VALIDATION_ERROR') {
      fieldErrors.value = fieldErrorsFromApi<AccountField>(error.details, ['fullName', 'email'])
      formError.value = { title: 'Please check the highlighted fields', message: 'A few details need fixing before we can create your account.' }
    } else if (error.code === 'EMAIL_ALREADY_REGISTERED') {
      fieldErrors.value = { email: 'An organizer account already uses this email address.' }
      formError.value = { title: 'Already registered', message: 'Sign in with this email address instead.', signIn: true }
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
        <FestiveIllustration name="ornament" :size="72" />
        <div>
          <span class="eyebrow">Organizers</span>
          <h1 class="auth-title">Create an organizer account</h1>
        </div>
      </div>
      <p class="muted">
        Set up gift exchanges for your family, friends or team. Each event gets its own invite link, and
        only you can see its participants and draw.
      </p>

      <AlertMessage v-if="temporaryStorage" tone="warning" title="Development preview" class="auth-alert">
        Accounts are kept in temporary server memory for now. They disappear whenever the server restarts,
        so do not use this for a real exchange yet.
      </AlertMessage>
      <AlertMessage v-if="formError" tone="error" :title="formError.title" class="auth-alert">
        {{ formError.message }}
        <template v-if="formError.signIn" #action>
          <BaseButton to="/organizer/login" size="sm" variant="secondary">Sign in</BaseButton>
        </template>
      </AlertMessage>

      <form class="auth-form" novalidate @submit.prevent="register">
        <FormField
          id="organizer-fullName"
          v-model="form.fullName"
          label="Full name"
          required
          autocomplete="name"
          :maxlength="100"
          :error="fieldErrors.fullName"
          :disabled="submitting"
        />
        <FormField
          id="organizer-reg-email"
          v-model="form.email"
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
            id="organizer-new-password"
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
            aria-controls="organizer-new-password organizer-confirm-password"
            @click="showPassword = !showPassword"
          >
            {{ showPassword ? 'Hide passwords' : 'Show passwords' }}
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
        <FormField
          id="organizer-confirm-password"
          v-model="form.confirmPassword"
          label="Confirm password"
          :type="showPassword ? 'text' : 'password'"
          required
          autocomplete="new-password"
          :error="fieldErrors.confirmPassword"
          :disabled="submitting"
        />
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
          Already have an account? <NuxtLink to="/organizer/login">Sign in</NuxtLink>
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
