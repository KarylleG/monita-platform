# Frontend test results

Run on 2026-11-23 with Node.js 26.12.1, Nuxt 3.21.11 and headless Microsoft Edge on Windows 10.
The final run used the production build (`npm run build`, then `node .output/server/index.mjs` on port 3001).

| Suite                                   | Command                                                     | Result               |
| --------------------------------------- | ----------------------------------------------------------- | -------------------- |
| Browser end-to-end (production build)   | `BASE=http://localhost:3001 npm run test:e2e`                | **4 / 4 suites, 68 / 68 checks** |
| Backend unit tests (regression)         | `npm run test:unit`                                          | **8 / 8 passed**     |
| Bruno API collection (regression, after the browser suites) | `npm run test:api -- --env-var baseUrl=http://localhost:3001` | **56 / 56 requests, 77 / 77 tests** |
| Production build                        | `npm run build`                                              | Built with no warnings |

The suites were also run during development against `npm run dev`. Every suite also asserts that the browser
console has no errors, apart from the network log lines the browser always prints for expected 401, 404 and 409 responses.

## Participant journey (`e2e/participant.e2e.mjs`)

| Check                                                         | Result |
| ------------------------------------------------------------- | ------ |
| Landing page shows hero and how it works                      | pass   |
| Get started navigates to registration                         | pass   |
| Required fields are validated before submitting (no API call) | pass   |
| Invalid email is rejected on the client                       | pass   |
| Registration succeeds and shows the one-time access key       | pass   |
| Continue opens the dashboard with the submitted details       | pass   |
| Sign out clears the session                                   | pass   |
| Wrong access key shows an error                               | pass   |
| Correct access key signs in                                   | pass   |
| Participant can edit their wishlist                           | pass   |
| Edit form validates input                                     | pass   |
| Withdrawal asks for confirmation and removes the registration | pass   |
| No unexpected console errors                                  | pass   |

## Organizer and draw lifecycle (`e2e/draw-lifecycle.e2e.mjs`)

| Check                                                    | Result |
| -------------------------------------------------------- | ------ |
| Organizer pages require sign in                          | pass   |
| Wrong organizer key is rejected                          | pass   |
| Overview shows live statistics                           | pass   |
| Participant list supports search and details             | pass   |
| Participant sees that the draw is pending                | pass   |
| Cancelling the draw confirmation changes nothing         | pass   |
| Confirming the draw shows the completion page            | pass   |
| Pairings are hidden until requested                      | pass   |
| Participant reveals exactly their backend assignment     | pass   |
| Registration is closed while the draw is final           | pass   |
| Reset asks for confirmation and reopens registration     | pass   |
| Completion page reports when no draw exists              | pass   |
| An invalid stored organizer key ends the session         | pass   |
| No unexpected console errors                             | pass   |

## Resilience, security and accessibility (`e2e/resilience.e2e.mjs`)

| Check                                                          | Result |
| -------------------------------------------------------------- | ------ |
| Network failure while registering keeps the form and explains  | pass   |
| Rapid repeated clicks register only once                       | pass   |
| Duplicate email is reported on the email field                 | pass   |
| Participants cannot open organizer pages                       | pass   |
| A participant key does not work as an organizer key            | pass   |
| A tampered participant token ends the session                  | pass   |
| External redirect targets are ignored after sign in            | pass   |
| Dashboard load failure offers a working retry                  | pass   |
| "Keep me signed in" uses localStorage and sign out clears it   | pass   |
| First Tab reaches a visible skip link, then a focus ring       | pass   |
| Dialogs trap focus, close on Escape and restore focus          | pass   |
| Reduced motion reveals immediately without confetti            | pass   |
| No unexpected console errors                                   | pass   |

## Responsive layout (`e2e/responsive.e2e.mjs`)

Phone (375 × 812), tablet (768 × 1024) and desktop (1280 × 900). For every page below, the check confirms
there is no horizontal scrolling at that width.

| Page                       | Phone | Tablet | Desktop |
| -------------------------- | ----- | ------ | ------- |
| `/`                        | pass  | pass   | pass    |
| `/register`                | pass  | pass   | pass    |
| `/login`                   | pass  | pass   | pass    |
| `/organizer/login`         | pass  | pass   | pass    |
| `/dashboard`               | pass  | pass   | pass    |
| `/organizer`               | pass  | pass   | pass    |
| `/organizer/participants`  | pass  | pass   | pass    |
| `/organizer/assignments`   | pass  | pass   | pass    |

The phone menu was also tested: the toggle updates `aria-expanded`, Escape closes the menu, and so does navigating.
Screenshots at each width were reviewed by hand as well. That review found the hero and organizer grids crushed
on phones, which was then fixed.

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
