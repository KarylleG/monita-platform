<script setup lang="ts">
import { KeyRound, Menu, X } from 'lucide-vue-next'

/**
 * Top navigation. Links depend on the active session(s), which only exist
 * in the browser, so that part is rendered client-side.
 *
 * Guests see participant access (Log In, Get Started) and, set apart, the
 * Organizer Portal, so the two kinds of account are easy to tell apart.
 */
const auth = useAuth()
const notify = useNotify()
const router = useRouter()

const participantLinks = [
  { to: '/login', label: 'Log In', variant: 'link' },
  { to: '/register', label: 'Get Started', variant: 'cta' }
]
const organizerLink = { to: '/organizer/login', label: 'Organizer Portal' }

const SIGNED_OUT_TOAST = {
  title: 'See you next time! 🎄',
  message: "You've successfully signed out. Wishing you a joyful Christmas season!"
}

const sessionLinks = computed(() => {
  const links = []
  if (auth.isParticipant.value) {
    links.push({ to: '/dashboard', label: 'My gift exchanges' }, { to: '/join', label: 'Join an event' })
  }
  if (auth.isOrganizer.value) {
    links.push({ to: '/organizer', label: 'My events' })
  }
  return links
})

const isSignedIn = computed(() => auth.isParticipant.value || auth.isOrganizer.value)

// Mobile menu
const menuOpen = ref(false)
const toggleRef = ref<HTMLButtonElement | null>(null)
const navRef = ref<HTMLElement | null>(null)
const route = useRoute()

watch(() => route.fullPath, () => { menuOpen.value = false })

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && menuOpen.value) {
    menuOpen.value = false
    toggleRef.value?.focus()
  }
}

// Tapping outside the open menu closes it.
function onPointerDown(event: PointerEvent) {
  if (menuOpen.value && !navRef.value?.contains(event.target as Node | null)) menuOpen.value = false
}

onMounted(() => {
  document.addEventListener('keydown', onKeydown)
  document.addEventListener('pointerdown', onPointerDown)
})
onBeforeUnmount(() => {
  document.removeEventListener('keydown', onKeydown)
  document.removeEventListener('pointerdown', onPointerDown)
})

const signingOut = ref(false)

async function signOut() {
  if (signingOut.value) return
  signingOut.value = true
  menuOpen.value = false
  try {
    const wasOrganizerOnly = auth.isOrganizer.value && !auth.isParticipant.value
    // A browser may hold both kinds of session; signing out ends both.
    const endings = []
    if (auth.isParticipant.value) endings.push(auth.logoutParticipant())
    if (auth.isOrganizer.value) endings.push(auth.logoutOrganizer())
    const results = await Promise.allSettled(endings)
    const failed = results.some((result) => result.status === 'rejected')
    await router.push(wasOrganizerOnly ? '/organizer/login' : '/')
    if (failed) {
      notify.error('We could not reach the server, so your session may stay active on the server until it expires.')
    } else {
      notify.festive(SIGNED_OUT_TOAST.message, { title: SIGNED_OUT_TOAST.title, key: 'signed-out' })
    }
  } finally {
    signingOut.value = false
  }
}
</script>

<template>
  <header class="navbar">
    <nav ref="navRef" class="container navbar-inner" aria-label="Main">
      <NuxtLink to="/" class="brand">
        <FestiveIllustration name="gift" :size="36" class="brand-gift" />
        <span class="brand-text">Monita<span class="brand-accent">Platform</span></span>
      </NuxtLink>

      <button
        ref="toggleRef"
        type="button"
        class="menu-toggle"
        :aria-expanded="menuOpen ? 'true' : 'false'"
        aria-controls="main-menu"
        @click="menuOpen = !menuOpen"
      >
        <X v-if="menuOpen" :size="22" />
        <Menu v-else :size="22" />
        <span class="sr-only">{{ menuOpen ? 'Close menu' : 'Open menu' }}</span>
      </button>

      <ul id="main-menu" class="nav-links" :class="{ 'nav-links--open': menuOpen }">
        <li><NuxtLink to="/" class="nav-link" exact-active-class="is-active">Home</NuxtLink></li>
        <li><NuxtLink to="/#how-it-works" class="nav-link">How it works</NuxtLink></li>
        <ClientOnly>
          <template v-if="isSignedIn">
            <li v-for="link in sessionLinks" :key="link.to">
              <NuxtLink :to="link.to" class="nav-link" active-class="is-active">{{ link.label }}</NuxtLink>
            </li>
            <li class="nav-action">
              <BaseButton
                variant="secondary"
                size="sm"
                :loading="signingOut"
                loading-label="Signing out…"
                @click="signOut"
              >
                Sign out
              </BaseButton>
            </li>
          </template>
          <template v-else>
            <li v-for="link in participantLinks" :key="link.to">
              <NuxtLink :to="link.to" class="nav-link" :class="`nav-link--${link.variant}`" active-class="is-active">
                {{ link.label }}
              </NuxtLink>
            </li>
            <li class="nav-divider" aria-hidden="true" />
            <li>
              <NuxtLink :to="organizerLink.to" class="nav-link nav-link--organizer" active-class="is-active">
                <KeyRound :size="16" aria-hidden="true" />
                {{ organizerLink.label }}
              </NuxtLink>
            </li>
          </template>
          <template #fallback>
            <li v-for="link in participantLinks" :key="link.to">
              <NuxtLink :to="link.to" class="nav-link" :class="`nav-link--${link.variant}`">{{ link.label }}</NuxtLink>
            </li>
            <li class="nav-divider" aria-hidden="true" />
            <li>
              <NuxtLink :to="organizerLink.to" class="nav-link nav-link--organizer">
                <KeyRound :size="16" aria-hidden="true" />
                {{ organizerLink.label }}
              </NuxtLink>
            </li>
          </template>
        </ClientOnly>
      </ul>
    </nav>
  </header>
</template>

<style scoped>
.navbar {
  position: sticky;
  top: 0;
  z-index: 40;
  background: rgba(255, 255, 255, 0.9);
  backdrop-filter: blur(10px);
  border-bottom: 1px solid var(--border);
}

.navbar-inner {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  min-height: 68px;
}

.brand {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  text-decoration: none;
  color: var(--ink);
  font-family: var(--font-display);
  font-weight: 600;
  font-size: 1.3rem;
  white-space: nowrap;
}

.brand:hover { color: var(--ink); }
.brand-accent { color: var(--red-500); margin-left: 4px; }

.brand-gift { transition: transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1); }
.brand:hover .brand-gift { transform: rotate(-8deg) scale(1.06); }

.nav-links {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  align-items: center;
  gap: 4px;
}

.nav-link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 40px;
  padding: 8px 14px;
  border: 2px solid transparent;
  border-radius: var(--radius-pill);
  font-weight: 700;
  line-height: 1.2;
  color: var(--ink);
  text-decoration: none;
  white-space: nowrap;
  transition: background-color 0.15s ease, color 0.15s ease, border-color 0.15s ease, transform 0.15s ease;
}

.nav-link:hover { background: var(--pink-100); color: var(--ink); }
.nav-link:focus-visible { border-radius: var(--radius-pill); }

.nav-link.is-active {
  background: var(--pink-100);
  color: var(--red-700);
}

/* Primary participant call to action. */
.nav-link--cta {
  margin-left: 4px;
  background: var(--red-500);
  color: var(--white);
  font-family: var(--font-display);
  font-weight: 600;
  box-shadow: 0 4px 12px rgba(200, 32, 58, 0.22);
}

.nav-link--cta:hover {
  background: var(--red-600);
  color: var(--white);
  transform: translateY(-1px);
}

.nav-link--cta.is-active {
  background: var(--red-700);
  color: var(--white);
}

/* Organizer access: quieter, outlined and marked with a key. */
.nav-link--organizer {
  color: var(--ink-muted);
  border-color: var(--border);
  font-size: 0.95rem;
}

.nav-link--organizer .lucide { color: var(--red-500); }

.nav-link--organizer:hover {
  background: var(--pink-50);
  border-color: var(--pink-300);
  color: var(--ink);
}

.nav-link--organizer.is-active {
  background: var(--pink-100);
  border-color: var(--pink-300);
  color: var(--red-700);
}

.nav-divider {
  width: 1px;
  height: 24px;
  margin: 0 6px;
  background: var(--border);
}

.nav-action { margin-left: 4px; }

.menu-toggle {
  display: none;
  width: 44px;
  height: 44px;
  border: 2px solid var(--border);
  border-radius: var(--radius-sm);
  background: var(--white);
  color: var(--ink);
  cursor: pointer;
  transition: background-color 0.15s ease, border-color 0.15s ease;
}

.menu-toggle:hover { background: var(--pink-50); border-color: var(--pink-300); }
.menu-toggle:focus-visible { box-shadow: var(--focus-ring); }

@media (max-width: 1040px) {
  .menu-toggle { display: inline-grid; place-items: center; }

  .nav-links {
    display: none;
    position: absolute;
    top: 100%;
    left: 0;
    right: 0;
    flex-direction: column;
    align-items: stretch;
    gap: 4px;
    max-height: calc(100vh - 68px);
    overflow-y: auto;
    padding: 12px var(--gutter) 20px;
    background: var(--white);
    border-bottom: 1px solid var(--border);
    box-shadow: var(--shadow-md);
  }

  .nav-links--open {
    display: flex;
    animation: menu-in 0.2s ease-out;
  }

  .nav-link {
    display: flex;
    width: 100%;
    min-height: 48px;
    padding: 12px 14px;
    border-radius: var(--radius-sm);
  }

  .nav-link:focus-visible { border-radius: var(--radius-sm); }

  .nav-link--cta {
    justify-content: center;
    margin: 4px 0 0;
    border-radius: var(--radius-pill);
  }

  .nav-link--cta:focus-visible { border-radius: var(--radius-pill); }
  .nav-link--cta:hover { transform: none; }

  .nav-divider {
    width: auto;
    height: 1px;
    margin: 10px 0 6px;
  }

  .nav-link--organizer { justify-content: center; border-radius: var(--radius-pill); }
  .nav-link--organizer:focus-visible { border-radius: var(--radius-pill); }

  .nav-action { margin-left: 0; }
  .nav-links :deep(.btn) { width: 100%; margin-top: 8px; }
}

@keyframes menu-in {
  from { opacity: 0; transform: translateY(-6px); }
}
</style>
