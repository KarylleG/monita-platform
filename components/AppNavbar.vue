<script setup>
/**
 * Top navigation. Links depend on the active session(s), which only exist
 * in the browser, so that part is rendered client-side.
 */
const auth = useAuth()
const notify = useNotify()
const router = useRouter()

const guestLinks = [
  { to: '/register', label: 'Register' },
  { to: '/login', label: 'Participant sign in' },
  { to: '/organizer/login', label: 'Organizer' }
]

const sessionLinks = computed(() => {
  const links = []
  if (auth.isParticipant.value) {
    links.push({ to: '/dashboard', label: 'My dashboard' }, { to: '/reveal', label: 'My Monito/Monita' })
  }
  if (auth.isOrganizer.value) {
    links.push({ to: '/organizer', label: 'Organizer dashboard' })
  }
  return links
})

const isSignedIn = computed(() => auth.isParticipant.value || auth.isOrganizer.value)

// Mobile menu
const menuOpen = ref(false)
const toggleRef = ref(null)
const route = useRoute()

watch(() => route.fullPath, () => { menuOpen.value = false })

function onKeydown(event) {
  if (event.key === 'Escape' && menuOpen.value) {
    menuOpen.value = false
    toggleRef.value?.focus()
  }
}

onMounted(() => document.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => document.removeEventListener('keydown', onKeydown))

async function signOut() {
  menuOpen.value = false
  const wasOrganizerOnly = auth.isOrganizer.value && !auth.isParticipant.value
  auth.logoutParticipant()
  auth.logoutOrganizer()
  notify.info('You have been signed out. See you soon!')
  await router.push(wasOrganizerOnly ? '/organizer/login' : '/')
}
</script>

<template>
  <header class="navbar">
    <nav class="container navbar-inner" aria-label="Main">
      <NuxtLink to="/" class="brand">
        <FestiveIllustration name="gift" :size="36" />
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
        <span class="menu-icon" :class="{ 'menu-icon--open': menuOpen }" aria-hidden="true">
          <span /><span /><span />
        </span>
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
            <li>
              <BaseButton variant="secondary" size="sm" @click="signOut">Sign out</BaseButton>
            </li>
          </template>
          <template v-else>
            <li v-for="link in guestLinks" :key="link.to">
              <NuxtLink :to="link.to" class="nav-link" active-class="is-active">{{ link.label }}</NuxtLink>
            </li>
          </template>
          <template #fallback>
            <li v-for="link in guestLinks" :key="link.to">
              <NuxtLink :to="link.to" class="nav-link">{{ link.label }}</NuxtLink>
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
  background: rgba(255, 255, 255, 0.88);
  backdrop-filter: blur(10px);
  border-bottom: 1px solid var(--border);
}

.navbar-inner {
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
}

.brand:hover { color: var(--ink); }
.brand-accent { color: var(--red-500); margin-left: 4px; }

.nav-links {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  align-items: center;
  gap: 4px;
}

.nav-link {
  display: inline-block;
  padding: 8px 12px;
  border-radius: var(--radius-pill);
  font-weight: 700;
  color: var(--ink);
  text-decoration: none;
}

.nav-link:hover { background: var(--pink-100); color: var(--ink); }

.nav-link.is-active {
  background: var(--pink-100);
  color: var(--red-700);
}

.menu-toggle {
  display: none;
  width: 44px;
  height: 44px;
  border: 2px solid var(--border);
  border-radius: var(--radius-sm);
  background: var(--white);
  cursor: pointer;
}

.menu-toggle:focus-visible { box-shadow: var(--focus-ring); }

.menu-icon {
  display: inline-flex;
  flex-direction: column;
  gap: 4px;
}

.menu-icon span {
  display: block;
  width: 20px;
  height: 2px;
  border-radius: 2px;
  background: var(--ink);
  transition: transform 0.2s ease, opacity 0.2s ease;
}

.menu-icon--open span:nth-child(1) { transform: translateY(6px) rotate(45deg); }
.menu-icon--open span:nth-child(2) { opacity: 0; }
.menu-icon--open span:nth-child(3) { transform: translateY(-6px) rotate(-45deg); }

@media (max-width: 960px) {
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
    padding: 12px var(--gutter) 20px;
    background: var(--white);
    border-bottom: 1px solid var(--border);
    box-shadow: var(--shadow-md);
  }

  .nav-links--open { display: flex; }

  .nav-link {
    display: block;
    padding: 12px 14px;
    border-radius: var(--radius-sm);
  }

  .nav-links :deep(.btn) { width: 100%; margin-top: 8px; }
}
</style>
