# Frontend test results

Run on 2026-11-28 with Node.js 26.12.1, Nuxt 3.21.11, Bruno CLI 4.3.0 and headless Microsoft Edge on Windows 10, against the production build on port 3001
(`NODE_ENV=production`, so the organizer session cookie was `Secure`).

| Suite | Command | Result |
| ----- | ------- | ------ |
| Browser end-to-end | `BASE=http://localhost:3001 npm run test:e2e` | **4 / 4 suites, 86 / 86 checks** |
| Production build | `npm run build` | Built with no warnings |

Each suite creates its own organizer account and event through the API, so the suites do not depend on each
other or on existing data. Every suite also asserts that the browser console has no errors, apart from the network
log lines the browser always prints for expected 401, 404 and 409 responses. The suites were also run against
`npm run dev` during development.

All data lives in the temporary in-memory storage adapter; see [ORGANIZER_ACCOUNTS.md](ORGANIZER_ACCOUNTS.md).

## Organizer and draw lifecycle (`e2e/draw-lifecycle.e2e.mjs`)

| Check | Result |
| ----- | ------ |
| Organizer pages require sign in | pass |
| Wrong organizer password is rejected | pass |
| Session cookie is HttpOnly and nothing is stored in Web Storage | pass |
| Events dashboard lists the organizer’s event | pass |
| Event overview shows live statistics and the invite link | pass |
| Renaming the event keeps its code | pass |
| Participant list supports search and details | pass |
| Another organizer cannot open this event | pass |
| Participant sees that the draw is pending | pass |
| Cancelling the draw confirmation changes nothing | pass |
| Confirming the draw shows the completion page | pass |
| Pairings are hidden until requested | pass |
| Participant reveals exactly their backend assignment | pass |
| Registration is closed while the draw is final | pass |
| Reset asks for confirmation and reopens registration | pass |
| Completion page reports when no draw exists | pass |
| An invalid organizer session cookie ends the session | pass |
| Signing out revokes the server session | pass |
| No unexpected console errors | pass |

## Participant journey (`e2e/participant.e2e.mjs`)

| Check | Result |
| ----- | ------ |
| Landing page shows hero and how it works | pass |
| Get started navigates to registration | pass |
| Registration asks for an event code first | pass |
| A malformed event code gets a format hint | pass |
| A valid event code opens the registration form | pass |
| Required fields are validated before submitting | pass |
| Invalid email is rejected on the client | pass |
| Registration succeeds and shows the one-time access key | pass |
| Continue opens the dashboard with the submitted details | pass |
| Sign out clears the session | pass |
| Wrong personal access code shows an error | pass |
| The event code does not work as a personal code | pass |
| Email and loosely typed personal code sign in | pass |
| Participant can edit their wishlist | pass |
| Edit form validates input | pass |
| Withdrawal asks for confirmation and removes the registration | pass |
| No unexpected console errors | pass |

## Resilience, security and accessibility (`e2e/resilience.e2e.mjs`)

| Check | Result |
| ----- | ------ |
| Network failure while registering keeps the form and explains | pass |
| Rapid repeated clicks register only once | pass |
| Duplicate email is reported on the email field | pass |
| Participants cannot open organizer pages | pass |
| A participant key does not work as an organizer password | pass |
| A tampered participant token ends the session | pass |
| External redirect targets are ignored after sign in | pass |
| Dashboard load failure offers a working retry | pass |
| "keep me signed in" uses localStorage and sign out clears it | pass |
| First Tab reaches a visible skip link, then a focus ring | pass |
| Dialogs trap focus, close on Escape and restore focus | pass |
| Reduced motion reveals immediately without confetti | pass |
| No unexpected console errors | pass |

## Responsive layout (`e2e/responsive.e2e.mjs`)

| Check | Result |
| ----- | ------ |
| Phone: / has no horizontal scrolling | pass |
| Phone: /register has no horizontal scrolling | pass |
| Phone: /register?code=<event code>-3915 has no horizontal scrolling | pass |
| Phone: /login has no horizontal scrolling | pass |
| Phone: /organizer/login has no horizontal scrolling | pass |
| Phone: /organizer/register has no horizontal scrolling | pass |
| Phone: participant dashboard fits | pass |
| Phone: /organizer fits | pass |
| Phone: /organizer/events/:eventId fits | pass |
| Phone: /organizer/events/:eventId/participants fits | pass |
| Phone: /organizer/events/:eventId/assignments fits | pass |
| Tablet: / has no horizontal scrolling | pass |
| Tablet: /register has no horizontal scrolling | pass |
| Tablet: /register?code=<event code>-3915 has no horizontal scrolling | pass |
| Tablet: /login has no horizontal scrolling | pass |
| Tablet: /organizer/login has no horizontal scrolling | pass |
| Tablet: /organizer/register has no horizontal scrolling | pass |
| Tablet: participant dashboard fits | pass |
| Tablet: /organizer fits | pass |
| Tablet: /organizer/events/:eventId fits | pass |
| Tablet: /organizer/events/:eventId/participants fits | pass |
| Tablet: /organizer/events/:eventId/assignments fits | pass |
| Desktop: / has no horizontal scrolling | pass |
| Desktop: /register has no horizontal scrolling | pass |
| Desktop: /register?code=<event code>-3915 has no horizontal scrolling | pass |
| Desktop: /login has no horizontal scrolling | pass |
| Desktop: /organizer/login has no horizontal scrolling | pass |
| Desktop: /organizer/register has no horizontal scrolling | pass |
| Desktop: participant dashboard fits | pass |
| Desktop: /organizer fits | pass |
| Desktop: /organizer/events/:eventId fits | pass |
| Desktop: /organizer/events/:eventId/participants fits | pass |
| Desktop: /organizer/events/:eventId/assignments fits | pass |
| Phone: menu button toggles navigation | pass |
| Phone: Escape closes the menu | pass |
| Phone: menu closes after navigating | pass |
| No unexpected console errors | pass |

Screens of the new organizer pages (registration with validation, events dashboard, create-event dialog,
event overview with invite link, join page with an event code, phone layouts) were also reviewed by hand.

## Colour contrast (WCAG 2.1 AA, normal text needs 4.5:1)

| Pair                                    | Ratio  |
| --------------------------------------- | ------ |
| Body text `#3a2530` on cream `#fffaf6`   | 13.62  |
| Muted text `#6b5560` on white            | 6.79   |
| Muted text on pink-100 `#ffe8ee`         | 5.83   |
| Placeholder `#7f6873` on white           | 5.08   |
| White on primary red `#c8203a`           | 5.64   |
| Red link `#a91a31` on white              | 7.29   |
| White on green `#377d50`                 | 4.99   |
| Warning badge `#6d4c00` on `#fdf0cc`     | 6.90   |

The green was darkened from `#3f8a5a` (4.20:1) to pass.
