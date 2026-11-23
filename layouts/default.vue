<template>
  <div class="layout">
    <NuxtRouteAnnouncer />
    <a href="#main-content" class="skip-link">Skip to main content</a>
    <AppNavbar />
    <main id="main-content" class="layout-main" tabindex="-1">
      <slot />
    </main>
    <AppFooter />
    <ToastStack />
  </div>
</template>

<style scoped>
.layout {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
}

.layout-main {
  flex: 1;
  outline: none;
}

.layout-main:focus-visible { box-shadow: none; }
</style>
