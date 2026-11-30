import type { Ref } from 'vue'
import type { AccountRegistrationInput, PublicOrganizer, PublicParticipantAccount } from '~~/shared/types/api'
import { ApiError } from './useApi'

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

export type AuthRole = 'organizer' | 'participant'

interface RoleProfiles {
  organizer: PublicOrganizer
  participant: PublicParticipantAccount
}

interface RoleState<R extends AuthRole> {
  state: Ref<RoleProfiles[R] | null>
  checked: Ref<boolean>
  fetch: () => Promise<RoleProfiles[R]>
}

// Written by earlier versions (shared organizer key, participant tokens);
// removed on sight so nothing stale lingers in the browser.
const LEGACY_STORAGE_KEYS = ['monita.organizerKey', 'monita.participantToken']

function removeLegacyStorage(): void {
  for (const kind of ['localStorage', 'sessionStorage'] as const) {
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
function restore(): void {
  if (!import.meta.server) removeLegacyStorage()
}

// One in-flight session check per role, shared by every caller (client only).
const pendingChecks: Record<AuthRole, Promise<unknown> | null> = { organizer: null, participant: null }

export function useAuth() {
  const api = useApi()
  // Captured during setup: async callers may run after the Nuxt context is gone.
  const router = useRouter()

  const organizer = useState<PublicOrganizer | null>('auth:organizer', () => null)
  const organizerChecked = useState<boolean>('auth:organizerChecked', () => false)
  const participantAccount = useState<PublicParticipantAccount | null>('auth:participantAccount', () => null)
  const participantChecked = useState<boolean>('auth:participantChecked', () => false)

  const isOrganizer = computed(() => Boolean(organizer.value))
  const isParticipant = computed(() => Boolean(participantAccount.value))

  const roles: { [R in AuthRole]: RoleState<R> } = {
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

  function setSession<R extends AuthRole>(role: R, profile: RoleProfiles[R] | null | undefined): void {
    const { state, checked } = roles[role] as RoleState<R>
    state.value = profile ?? null
    checked.value = true
  }

  /**
   * Asks the backend whether this role's session cookie is live and returns
   * the account (or null). Cached for the page load; pass `force` to ask
   * again. Network failures are rethrown, not treated as "signed out".
   */
  async function ensureSession<R extends AuthRole>(role: R, { force = false } = {}): Promise<RoleProfiles[R] | null> {
    if (import.meta.server) return null
    const { state, checked, fetch } = roles[role] as RoleState<R>
    if (checked.value && !force) return state.value
    pendingChecks[role] ??= fetch()
      .then((profile) => {
        setSession(role, profile)
        return profile
      })
      .catch((error: unknown) => {
        if (!(error instanceof ApiError) || error.status !== 401) throw error
        setSession(role, null)
        return null
      })
      .finally(() => {
        pendingChecks[role] = null
      })
    return pendingChecks[role] as Promise<RoleProfiles[R] | null>
  }

  // ----- Participants -------------------------------------------------------

  const ensureParticipantSession = (options?: { force?: boolean }) => ensureSession('participant', options)

  /** Creates a participant account; the server signs it in immediately. */
  async function registerParticipant(payload: AccountRegistrationInput): Promise<PublicParticipantAccount> {
    const result = await api.participantAuth.register(payload)
    setSession('participant', result.account)
    return result.account
  }

  async function loginParticipant(
    email: string,
    password: string,
    { remember = false }: { remember?: boolean } = {}
  ): Promise<PublicParticipantAccount> {
    const result = await api.participantAuth.login({ email: String(email ?? '').trim(), password, remember })
    setSession('participant', result.account)
    return result.account
  }

  /** Saves the signed-in participant's name (stored in MongoDB) and updates the local account. */
  async function updateParticipantProfile(fullName: string): Promise<PublicParticipantAccount> {
    const { account } = await api.participant.updateProfile({ fullName: fullName.trim() })
    setSession('participant', account)
    return account
  }

  /** Ends the server session. Local state is cleared even if the request fails. */
  async function logoutParticipant(): Promise<void> {
    try {
      await api.participantAuth.logout()
    } finally {
      setSession('participant', null)
    }
  }

  // ----- Organizers ---------------------------------------------------------

  const ensureOrganizerSession = (options?: { force?: boolean }) => ensureSession('organizer', options)

  /** Creates an organizer account; the server signs it in immediately. */
  async function registerOrganizer(payload: AccountRegistrationInput) {
    const result = await api.organizerAuth.register(payload)
    setSession('organizer', result.organizer)
    return result
  }

  async function loginOrganizer(email: string, password: string): Promise<PublicOrganizer> {
    const result = await api.organizerAuth.login({ email: String(email ?? '').trim(), password })
    setSession('organizer', result.organizer)
    return result.organizer
  }

  /** Ends the server session. Local state is cleared even if the request fails. */
  async function logoutOrganizer(): Promise<void> {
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
  async function handleAuthError(error: unknown, role: AuthRole): Promise<boolean> {
    if (!(error instanceof ApiError) || error.status !== 401) return false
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
    updateParticipantProfile,
    logoutParticipant,
    ensureOrganizerSession,
    registerOrganizer,
    loginOrganizer,
    logoutOrganizer,
    handleAuthError
  }
}
