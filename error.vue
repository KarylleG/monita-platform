<script setup lang="ts">
/** App-wide error page for unknown routes and unexpected page errors. */
const props = defineProps({
  error: { type: Object, required: true }
})

const notFound = computed(() => Number(props.error?.statusCode) === 404)

useHead({ titleTemplate: siteTitle })
useSeoMeta({ title: () => (notFound.value ? 'Page not found' : 'Something went wrong') })

function goHome() {
  clearError({ redirect: '/' })
}
</script>

<template>
  <NuxtLayout>
    <div class="container page error-page">
      <BaseCard padding="lg" ribbon class="error-card">
        <FestiveIllustration :name="notFound ? 'snowflake' : 'ornament'" :size="110" class="error-art" />
        <p class="error-code">{{ error.statusCode || 500 }}</p>
        <h1>{{ notFound ? 'This page got lost in the snow' : 'Oh no, something went wrong' }}</h1>
        <p class="muted">
          {{ notFound
            ? "We couldn't find the page you were looking for. It may have moved, or the link might be mistyped."
            : 'An unexpected error interrupted the festivities. Please try again in a moment.' }}
        </p>
        <div class="error-actions">
          <BaseButton @click="goHome">Back to home</BaseButton>
          <BaseButton variant="secondary" to="/register" @click="clearError()">Join the exchange</BaseButton>
        </div>
      </BaseCard>
    </div>
  </NuxtLayout>
</template>

<style scoped>
.error-page {
  display: grid;
  place-items: center;
}

.error-card {
  max-width: 620px;
  text-align: center;
}

.error-art { margin: 0 auto 8px; }

.error-code {
  margin: 0;
  font-family: var(--font-display);
  font-size: 1rem;
  font-weight: 600;
  letter-spacing: 0.2em;
  color: var(--red-600);
}

.error-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 12px;
  margin-top: 8px;
}
</style>
