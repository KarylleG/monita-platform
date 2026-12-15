<script setup lang="ts">
// Describes what the app actually does: update it when stored data, cookies,
// third-party services or visibility rules change.
const description = 'How Monita collects, uses and protects your personal information in Monito-Monita gift exchanges.'
useSeoMeta({
  title: 'Privacy Policy',
  ogTitle: 'Privacy Policy · Monita',
  description,
  ogDescription: description
})
</script>

<template>
  <LegalPage
    title="Privacy Policy"
    effective="December 15, 2026"
    intro="Monita (“we,” “our,” or “us”) values your privacy. This Privacy Policy explains how we collect, use, and protect your personal information when you use our Monito-Monita gift exchange website and services."
  >
    <h2>1. Information We Collect</h2>
    <p>To facilitate your gift exchange groups, we collect the following information:</p>
    <ul>
      <li><strong>Account Data:</strong> Your name, email address, and password. We store only a protected (hashed) form of your password.</li>
      <li><strong>Exchange &amp; Wishlist Data:</strong> Event names, descriptions, dates, budget limits, wishlists, dislikes, notes, and pairings (who is assigned to whom).</li>
      <li><strong>Technical Data:</strong> Your IP address, used briefly to limit repeated sign-in, sign-up, and event code attempts, and the times accounts and records were created or changed.</li>
      <li><strong>Cookies:</strong> Only the cookies needed to keep you signed in. We do not use advertising or analytics cookies.</li>
    </ul>

    <h2>2. How We Use Your Information</h2>
    <p>We use your information strictly to:</p>
    <ul>
      <li>Create, manage, and run Monito-Monita exchange groups.</li>
      <li>Randomly assign gift pairings while keeping assignments secret from other participants.</li>
      <li>Show you who you are gifting, along with their wishlist, dislikes, and notes.</li>
      <li>Maintain security, prevent spam or abuse, and troubleshoot technical issues.</li>
    </ul>

    <h2>3. Sharing of Information</h2>
    <ul>
      <li><strong>Your Monito or Monita:</strong> The person assigned to give you a gift can see your name, wishlist, dislikes, and notes for that exchange. Other participants cannot see them through Monita.</li>
      <li><strong>Your Group Organizer:</strong> The organizer of an exchange you join can see your name, email address, wishlist, dislikes, and notes for that exchange, and all of its pairings, including yours.</li>
      <li><strong>Service Providers:</strong> We use MongoDB Atlas to host our database. We also use Google Fonts for the site's lettering: your browser requests it from Google, which receives your IP address and basic browser details. These providers may process data outside your country.</li>
      <li><strong>Legal Requirements:</strong> We may share information if the law requires it.</li>
      <li><strong>No Selling of Data:</strong> We do not sell, rent, or trade your personal information or wishlists to advertisers or third parties.</li>
    </ul>

    <h2>4. Data Retention and Deletion</h2>
    <p>
      We retain your account and group data only for as long as necessary to provide the service. You may leave an
      exchange yourself at any time before names are drawn, which deletes your wishlist, dislikes, and notes for it.
      When an organizer deletes an event, its participant entries and pairings are deleted too.
    </p>
    <p>
      You may ask us to delete your account at any time by contacting us, after which your personal data will be
      deleted or anonymized within 30 days.
    </p>

    <h2>5. Your Privacy Rights</h2>
    <p>In accordance with applicable data privacy laws (including the Philippine Data Privacy Act of 2012), you have the right to:</p>
    <ul>
      <li>Access and review the personal data we hold about you.</li>
      <li>Correct inaccurate profile or wishlist details.</li>
      <li>Withdraw consent and request deletion of your account and personal data.</li>
    </ul>

    <h2>6. Children's Privacy</h2>
    <p>
      Monita is not intended for children under the age of 13 without parental consent. If we learn we have collected
      personal information from a child without proper consent, we will delete it promptly.
    </p>

    <h2>7. Contact Us</h2>
    <p>If you have questions about this Privacy Policy or wish to exercise your data rights, contact us:</p>
    <LegalContact />
    <p>See also our <NuxtLink to="/terms">Terms of Use</NuxtLink>.</p>
  </LegalPage>
</template>
