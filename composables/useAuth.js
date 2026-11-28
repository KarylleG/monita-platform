/**
 * Client-side session handling for the two account roles.
 *
 * Organizers and participants each sign in to their OWN kind of account with
 * email and password. For both, the server keeps the session and identifies
 * it with an HttpOnly cookie (a different cookie per role), so no session
 * token is ever visible to JavaScript or stored in Web Storage. The client
 * only remembers *who* is signed in, which it learns from
 * GET /api/auth/{organizer|participant}/session; the backend remains the
 * source of truth and authorizes every request itself.
 */

// Written by earlier versions (shared organizer key, participant tokens);
// removed on sight so nothing stale lingers in the browser.
const LEGACY_STORAGE_KEYS = ['monita.organizerKey', 'monita.participantToken']

function removeLegacyStorage() {
  for (const kind of ['localStorage', 'sessionStorage']) {
    for (const key of LEGACY_STORAGE_KEYS) {
      try {
        window[kind]?.removeItem(key)
      } catch {
        // Storage can be blocked; nothing to clean up then.
      }
    }
  }
}

/** Clears leftovers from older versions (client only, once per load is enough). */
function restore() {
  if (!import.meta.server) removeLegacyStorage()
}

// One in-flight session check per role, shared by every caller (client only).
const pendingChecks = { organizer: null, participant: null }

export function useAuth() {
  const api = useApi()
  // Captured during setup: async callers may run after the Nuxt context is gone.
  const router = useRouter()

  const organizer = useState('auth:organizer', () => null)
  const organizerChecked = useState('auth:organizerChecked', () => false)
  const participantAccount = useState('auth:participantAccount', () => null)
  const participantChecked = useState('auth:participantChecked', () => false)

  const isOrganizer = computed(() => Boolean(organizer.value))
  const isParticipant = computed(() => Boolean(participantAccount.value))

  const roles = {
    organizer: {
      state: organizer,
      checked: organizerChecked,
      fetch: () => api.organizerAuth.session().then((result) => result.organizer)
    },
    participant: {
      state: participantAccount,
      checked: participantChecked,
      fetch: () => api.participantAuth.session().then((result) => result.account)
    }
  }

  function setSession(role, profile) {
    roles[role].state.value = profile ?? null
    roles[role].checked.value = true
  }

  /**
   * Asks the backend whether this role's session cookie is live and returns
   * the account (or null). Cached for the page load; pass `force` to ask
   * again. Network failures are rethrown, not treated as "signed out".
   */
  async function ensureSession(role, { force = false } = {}) {
    if (import.meta.server) return null
    const { state, checked, fetch } = roles[role]
    if (checked.value && !force) return state.value
    pendingChecks[role] ??= fetch()
      .then((profile) => {
        setSession(role, profile)
        return profile
      })
      .catch((error) => {
        if (error?.status !== 401) throw error
        setSession(role, null)
        return null
      })
      .finally(() => {
        pendingChecks[role] = null
      })
    return pendingChecks[role]
  }

  // ----- Participants -------------------------------------------------------

  const ensureParticipantSession = (options) => ensureSession('participant', options)

  /** Creates a participant account; the server signs it in immediately. */
  async function registerParticipant(payload) {
    const result = await api.participantAuth.register(payload)
    setSession('participant', result.account)
    return result.account
  }

  async function loginParticipant(email, password, { remember = false } = {}) {
    const result = await api.participantAuth.login({ email: String(email ?? '').trim(), password, remember })
    setSession('participant', result.account)
    return result.account
  }

  /** Ends the server session. Local state is cleared even if the request fails. */
  async function logoutParticipant() {
    try {
      await api.participantAuth.logout()
    } finally {
      setSession('participant', null)
    }
  }

  // ----- Organizers ---------------------------------------------------------

  const ensureOrganizerSession = (options) => ensureSession('organizer', options)

  /** Creates an organizer account; the server signs it in immediately. */
  async function registerOrganizer(payload) {
    const result = await api.organizerAuth.register(payload)
    setSession('organizer', result.organizer)
    return result
  }

  async function loginOrganizer(email, password) {
    const result = await api.organizerAuth.login({ email: String(email ?? '').trim(), password })
    setSession('organizer', result.organizer)
    return result.organizer
  }

  /** Ends the server session. Local state is cleared even if the request fails. */
  async function logoutOrganizer() {
    try {
      await api.organizerAuth.logout()
    } finally {
      setSession('organizer', null)
    }
  }

  /**
   * Ends the matching session and sends the user to sign in again when a
   * request was rejected with 401. Returns true when it handled the error.
   */
  async function handleAuthError(error, role) {
    if (error?.status !== 401) return false
    const redirect = router.currentRoute.value.fullPath
    setSession(role === 'organizer' ? 'organizer' : 'participant', null)
    const path = role === 'organizer' ? '/organizer/login' : '/login'
    await router.replace({ path, query: { reason: 'expired', redirect } })
    return true
  }

  return {
    organizer: readonly(organizer),
    participantAccount: readonly(participantAccount),
    isOrganizer,
    isParticipant,
    restore,
    ensureParticipantSession,
    registerParticipant,
    loginParticipant,
    logoutParticipant,
    ensureOrganizerSession,
    registerOrganizer,
    loginOrganizer,
    logoutOrganizer,
    handleAuthError
  }
}
