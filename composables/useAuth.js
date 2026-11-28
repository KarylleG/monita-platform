/**
 * Client-side session handling for both roles.
 *
 * Participants sign in with their email and memorable personal access code
 * (e.g. GIFT-7319). The server answers with a random session token, which is
 * what the browser keeps (sessionStorage, or localStorage when the
 * participant opts into "remember me on this device") and sends as a bearer
 * token. The personal code itself is never stored in the browser.
 *
 * Organizers sign in with email and password. The server keeps the session
 * and identifies it with an HttpOnly cookie, so the session token is never
 * visible to JavaScript and never stored in Web Storage. The client only
 * remembers *who* is signed in, which it learns from
 * GET /api/auth/organizer/session; the backend remains the source of truth
 * and authorizes every organizer request itself.
 */
const PARTICIPANT_STORAGE_KEY = 'monita.participantToken'
// Written by the retired shared-key sign-in; removed on sight.
const LEGACY_ORGANIZER_KEY = 'monita.organizerKey'

function storage(kind) {
  try {
    return kind === 'local' ? window.localStorage : window.sessionStorage
  } catch {
    return null // Storage can be blocked (private mode, strict settings).
  }
}

function readStored(kind, key) {
  try {
    return storage(kind)?.getItem(key) || null
  } catch {
    return null
  }
}

function writeStored(kind, key, value) {
  try {
    storage(kind)?.setItem(key, value)
  } catch {
    // Session continues in memory only.
  }
}

function removeStored(key) {
  for (const kind of ['local', 'session']) {
    try {
      storage(kind)?.removeItem(key)
    } catch {
      // Ignore: nothing to clean up.
    }
  }
}

// One in-flight organizer session check shared by every caller (client only).
let organizerCheck = null

export function useAuth() {
  const api = useApi()
  // Captured during setup: async callers may run after the Nuxt context is gone.
  const router = useRouter()
  const participantToken = useState('auth:participantToken', () => null)
  const participant = useState('auth:participant', () => null)
  const organizer = useState('auth:organizer', () => null)
  const organizerChecked = useState('auth:organizerChecked', () => false)
  const restored = useState('auth:restored', () => false)

  const isParticipant = computed(() => Boolean(participantToken.value))
  const isOrganizer = computed(() => Boolean(organizer.value))

  /** Restores a persisted participant session once per page load (client only). */
  function restore() {
    if (import.meta.server || restored.value) return
    participantToken.value =
      readStored('session', PARTICIPANT_STORAGE_KEY) || readStored('local', PARTICIPANT_STORAGE_KEY)
    removeStored(LEGACY_ORGANIZER_KEY)
    restored.value = true
  }

  function startParticipantSession(token, profile, { remember = false } = {}) {
    removeStored(PARTICIPANT_STORAGE_KEY)
    writeStored(remember ? 'local' : 'session', PARTICIPANT_STORAGE_KEY, token)
    participantToken.value = token
    participant.value = profile ?? null
  }

  /** Signs in with email and personal access code; the server checks both. */
  async function loginParticipant(email, accessCode, { remember = false } = {}) {
    const { participant: profile, accessToken } = await api.participants.login({
      email: String(email ?? '').trim(),
      accessCode: String(accessCode ?? '')
    })
    startParticipantSession(accessToken, profile, { remember })
    return profile
  }

  /** Forgets the session here and asks the server to revoke it (best effort). */
  function logoutParticipant() {
    if (participantToken.value) api.participants.logout(participantToken.value).catch(() => {})
    removeStored(PARTICIPANT_STORAGE_KEY)
    participantToken.value = null
    participant.value = null
  }

  /** Loads (or reloads) the signed-in participant's own profile. */
  async function loadParticipant({ force = false } = {}) {
    if (!participantToken.value) return null
    if (participant.value && !force) return participant.value
    const { participant: profile } = await api.participants.me(participantToken.value)
    participant.value = profile
    return profile
  }

  function setOrganizer(profile) {
    organizer.value = profile ?? null
    organizerChecked.value = true
  }

  /**
   * Asks the backend whether an organizer session cookie is live and returns
   * the organizer (or null). The answer is cached for the page load; pass
   * `force` to ask again. Network failures are rethrown, not treated as
   * "signed out".
   */
  async function ensureOrganizerSession({ force = false } = {}) {
    if (import.meta.server) return null
    if (organizerChecked.value && !force) return organizer.value
    organizerCheck ??= api.organizerAuth.session()
      .then(({ organizer: profile }) => {
        setOrganizer(profile)
        return profile
      })
      .catch((error) => {
        if (error?.status !== 401) throw error
        setOrganizer(null)
        return null
      })
      .finally(() => {
        organizerCheck = null
      })
    return organizerCheck
  }

  /** Creates an organizer account; the server signs it in immediately. */
  async function registerOrganizer(payload) {
    const result = await api.organizerAuth.register(payload)
    setOrganizer(result.organizer)
    return result
  }

  async function loginOrganizer(email, password) {
    const result = await api.organizerAuth.login({ email: String(email ?? '').trim(), password })
    setOrganizer(result.organizer)
    return result.organizer
  }

  /** Ends the server session. Local state is cleared even if the request fails. */
  async function logoutOrganizer() {
    try {
      await api.organizerAuth.logout()
    } finally {
      setOrganizer(null)
    }
  }

  /**
   * Ends the matching session and sends the user to sign in again when a
   * request was rejected with 401. Returns true when it handled the error.
   */
  async function handleAuthError(error, role) {
    if (error?.status !== 401) return false
    const redirect = router.currentRoute.value.fullPath
    if (role === 'organizer') {
      setOrganizer(null)
      await router.replace({ path: '/organizer/login', query: { reason: 'expired', redirect } })
    } else {
      logoutParticipant()
      await router.replace({ path: '/login', query: { reason: 'expired', redirect } })
    }
    return true
  }

  return {
    participantToken: readonly(participantToken),
    participant,
    organizer: readonly(organizer),
    isParticipant,
    isOrganizer,
    restore,
    startParticipantSession,
    loginParticipant,
    logoutParticipant,
    loadParticipant,
    ensureOrganizerSession,
    registerOrganizer,
    loginOrganizer,
    logoutOrganizer,
    handleAuthError
  }
}
