/**
 * Client-side session handling for both roles.
 *
 * The backend authenticates with bearer credentials only (there is no login
 * or cookie endpoint):
 *   - participants use the personal access token issued once at registration;
 *   - organizers use the server's organizer API key.
 *
 * Credentials are verified against a real endpoint before a session starts,
 * kept in reactive state, and persisted only in Web Storage:
 *   - organizer key: sessionStorage only (cleared when the tab closes);
 *   - participant token: sessionStorage, or localStorage when the participant
 *     explicitly opts into "remember me on this device".
 */
const PARTICIPANT_STORAGE_KEY = 'monita.participantToken'
const ORGANIZER_STORAGE_KEY = 'monita.organizerKey'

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

export function useAuth() {
  const api = useApi()
  // Captured during setup: async callers may run after the Nuxt context is gone.
  const router = useRouter()
  const participantToken = useState('auth:participantToken', () => null)
  const participant = useState('auth:participant', () => null)
  const organizerKey = useState('auth:organizerKey', () => null)
  const restored = useState('auth:restored', () => false)

  const isParticipant = computed(() => Boolean(participantToken.value))
  const isOrganizer = computed(() => Boolean(organizerKey.value))

  /** Restores persisted credentials once per page load (client only). */
  function restore() {
    if (import.meta.server || restored.value) return
    participantToken.value =
      readStored('session', PARTICIPANT_STORAGE_KEY) || readStored('local', PARTICIPANT_STORAGE_KEY)
    organizerKey.value = readStored('session', ORGANIZER_STORAGE_KEY)
    restored.value = true
  }

  function startParticipantSession(token, profile, { remember = false } = {}) {
    removeStored(PARTICIPANT_STORAGE_KEY)
    writeStored(remember ? 'local' : 'session', PARTICIPANT_STORAGE_KEY, token)
    participantToken.value = token
    participant.value = profile ?? null
  }

  /** Verifies a participant access token with the backend, then signs in. */
  async function loginParticipant(token, { remember = false } = {}) {
    const cleaned = String(token ?? '').trim()
    const { participant: profile } = await api.participants.me(cleaned)
    startParticipantSession(cleaned, profile, { remember })
    return profile
  }

  function logoutParticipant() {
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

  /** Verifies the organizer key against an organizer-only endpoint. */
  async function loginOrganizer(key) {
    const cleaned = String(key ?? '').trim()
    await api.organizer.count(cleaned)
    writeStored('session', ORGANIZER_STORAGE_KEY, cleaned)
    organizerKey.value = cleaned
  }

  function logoutOrganizer() {
    removeStored(ORGANIZER_STORAGE_KEY)
    organizerKey.value = null
  }

  /**
   * Ends the matching session and sends the user to sign in again when a
   * request was rejected with 401. Returns true when it handled the error.
   */
  async function handleAuthError(error, role) {
    if (error?.status !== 401) return false
    const redirect = router.currentRoute.value.fullPath
    if (role === 'organizer') {
      logoutOrganizer()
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
    organizerKey: readonly(organizerKey),
    isParticipant,
    isOrganizer,
    restore,
    startParticipantSession,
    loginParticipant,
    logoutParticipant,
    loadParticipant,
    loginOrganizer,
    logoutOrganizer,
    handleAuthError
  }
}
