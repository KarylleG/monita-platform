<script setup lang="ts">
/** Shared layout of the Privacy Policy and Terms of Use. */
defineProps({
  title: { type: String, required: true },
  intro: { type: String, required: true },
  effective: { type: String, required: true }
})
</script>

<template>
  <div class="container page legal-page">
    <BaseCard as="article" padding="lg" ribbon class="legal-card">
      <header>
        <h1 class="legal-title">{{ title }}</h1>
        <p class="muted">Effective date: {{ effective }}</p>
        <p class="legal-intro">{{ intro }}</p>
      </header>
      <div class="legal-body">
        <slot />
      </div>
    </BaseCard>
  </div>
</template>

<style scoped>
.legal-card { max-width: 800px; margin-inline: auto; }
.legal-title { margin: 0 0 4px; font-size: clamp(1.8rem, 4vw, 2.5rem); }
.legal-intro { font-size: 1.1rem; }
.legal-body { overflow-wrap: anywhere; }
.legal-body :deep(h2) { margin: 32px 0 8px; font-size: 1.35rem; }
.legal-body :deep(ul) { margin: 0 0 1em; padding-left: 1.4em; }
.legal-body :deep(li) { margin-bottom: 6px; }
</style>
