<script setup lang="ts">
const description = 'The terms for using Monita to join or organize a Monito-Monita gift exchange.'
useSeoMeta({
  title: 'Terms of Use',
  ogTitle: 'Terms of Use · Monita',
  description,
  ogDescription: description
})
</script>

<template>
  <LegalPage
    title="Terms of Use"
    effective="December 15, 2026"
    intro="By accessing or using Monita, you agree to these Terms of Use. If you do not agree, please do not use the service."
  >
    <h2>1. Use of the Service</h2>
    <p>
      Monita provides a digital platform to organize Monito-Monita gift exchanges, generate random pairings, and share
      wishlists. You agree to use it only for lawful, personal, and non-commercial purposes.
    </p>

    <h2>2. User Accounts and Conduct</h2>
    <ul>
      <li>You are responsible for maintaining the confidentiality of your login credentials.</li>
      <li>When creating wishlists, notes, event names, or descriptions, you agree not to post content that is abusive, harassing, offensive, sexually explicit, or unlawful.</li>
      <li>Group organizers are responsible for managing their participants and setting clear rules (such as gift budgets and exchange dates). They must use participants' details only to run the exchange.</li>
    </ul>

    <h2>3. Gift Exchanges and Disputes</h2>
    <p>Monita only facilitates the matching and organization of gift exchanges. We are not responsible for:</p>
    <ul>
      <li>Participants failing to buy or deliver gifts.</li>
      <li>The quality, value, or appropriateness of gifts exchanged.</li>
      <li>Any offline disputes, financial arrangements, or meetups between participants.</li>
    </ul>

    <h2>4. Intellectual Property</h2>
    <p>
      All Monita designs, logos, branding, code, and features belong to the developer of Monita or its licensors. You
      retain ownership of the text and wishlists you submit, granting us a limited license to store that content and
      display it to the people described in our <NuxtLink to="/privacy">Privacy Policy</NuxtLink>.
    </p>

    <h2>5. Limitation of Liability</h2>
    <p>
      Monita is provided on an “as-is” and “as-available” basis. While we strive to ensure random pairings work
      smoothly, we do not guarantee uninterrupted or error-free service and, to the extent the law allows, are not
      liable for any indirect or incidental damages arising from your use of the service.
    </p>

    <h2>6. Termination</h2>
    <p>We reserve the right to suspend or terminate accounts that violate these Terms or disrupt the experience for other users.</p>

    <h2>7. Governing Law</h2>
    <p>These Terms are governed by the laws of the Republic of the Philippines, without regard to conflict of law principles.</p>

    <h2>8. Changes to These Terms</h2>
    <p>
      We may update these Terms or our Privacy Policy from time to time. Continued use of the service after updates
      constitutes acceptance of the revised terms.
    </p>
  </LegalPage>
</template>
