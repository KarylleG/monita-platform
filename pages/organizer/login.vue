<script setup>
useSeoMeta({ title: 'Organizer sign in' })

const auth = useAuth()
const route = useRoute()
const router = useRouter()
const notify = useNotify()

const key = ref('')
const showKey = ref(false)
const submitting = ref(false)
const fieldError = ref('')
const formError = ref(null)

const redirectTo = computed(() => {
  const target = safeRedirect(route.query.redirect, '/organizer')
  return target.startsWith('/organizer') ? target : '/organizer'
})
const expired = computed(() => route.query.reason === 'expired')

onMounted(() => {
  if (auth.isOrganizer.value) router.replace(redirectTo.value)
})

async function signIn() {
  if (submitting.value) return
  fieldError.value = ''
  formError.value = null

  if (!key.value.trim()) {
    fieldError.value = 'Please enter the organizer key.'
    return
  }

  submitting.value = true
  try {
    await auth.loginOrganizer(key.value)
    key.value = ''
    notify.success('Signed in as organizer.')
    await router.replace(redirectTo.value)
  } catch (error) {
    if (error.status === 401) {
      fieldError.value = 'That organizer key is not correct.'
    } else if (error.status === 503) {
      formError.value = {
        title: 'Organizer access is not set up',
        message: 'The server has no organizer key configured yet. Set NUXT_ORGANIZER_API_KEY and restart the server.'
      }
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
        Use the organizer key configured on the server to manage participants and run the draw.
        Your session ends when you close this tab.
      </p>

      <AlertMessage v-if="expired" tone="info" class="auth-alert">
        Your organizer session ended. Please sign in again.
      </AlertMessage>
      <AlertMessage v-if="formError" tone="error" :title="formError.title" class="auth-alert">
        {{ formError.message }}
      </AlertMessage>

      <form class="auth-form" novalidate @submit.prevent="signIn">
        <div class="key-field">
          <FormField
            id="organizer-key"
            v-model="key"
            label="Organizer key"
            :type="showKey ? 'text' : 'password'"
            required
            autocomplete="current-password"
            placeholder="Enter the organizer key"
            :error="fieldError"
            :disabled="submitting"
          />
          <button
            type="button"
            class="toggle-visibility"
            :aria-pressed="showKey ? 'true' : 'false'"
            aria-controls="organizer-key"
            @click="showKey = !showKey"
          >
            {{ showKey ? 'Hide key' : 'Show key' }}
          </button>
        </div>
        <BaseButton type="submit" size="lg" block :loading="submitting" loading-label="Verifying…">
          Sign in as organizer
        </BaseButton>
      </form>

      <template #footer>
        <p class="auth-footer muted">
          Taking part in the exchange? <NuxtLink to="/login">Participant sign in</NuxtLink>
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

.key-field { position: relative; }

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
</style>
