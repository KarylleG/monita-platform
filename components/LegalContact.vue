<script setup lang="ts">
/** How to reach the site's operator (NUXT_PUBLIC_CONTACT_EMAIL). */
const contactEmail = useRuntimeConfig().public.contactEmail
</script>

<template>
  <p v-if="contactEmail">Email us at <a :href="`mailto:${contactEmail}`">{{ contactEmail }}</a>.</p>
  <p v-else>Contact the person who runs this Monita site. If you don't know who that is, ask your event organizer.</p>
</template>
