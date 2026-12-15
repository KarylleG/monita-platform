# monita-platform
A web-based gift exchange management platform for participant registration, wishlist management, randomized assignments, and organizer administration.

> **Status:** Nuxt 3 + Nitro API with a pastel Christmas-themed frontend. Organizers have their own accounts
> and run several events each; participants join an event with its invite link.
>
> **No database yet.** Organizer accounts, sessions, events, participants and draws live in **temporary
> in-memory storage** and are lost whenever the server restarts. See
> [docs/ORGANIZER_ACCOUNTS.md](docs/ORGANIZER_ACCOUNTS.md) for the design and the database integration plan.

## Getting started

Requirements: Node.js `>=24.7` (organizer passwords use the built-in `crypto.argon2`, and the unit tests run the
TypeScript server modules with Node's built-in type stripping).

```bash
npm install
cp .env.example .env          # optional: the defaults work for development
npm run dev                   # http://localhost:3000
```

Open `/organizer/register` to create an organizer account, create an event, and share its invite link.

| Script              | Purpose                                                      |
| ------------------- | ------------------------------------------------------------ |
| `npm run dev`       | Start the Nuxt dev server                                    |
| `npm run build`     | Production build (`node .output/server/index.mjs` to run it) |
| `npm run preview`   | Preview the production build                                 |
| `npm run test:unit` | Unit tests: draw algorithm, passwords, sessions, ownership   |
| `npm run typecheck` | Type-check the app (vue-tsc) and the server code             |
| `npm run test:api`  | Run the Bruno collection against a running server            |
| `npm run test:e2e`  | Run the browser end-to-end suites against a running server   |

### Configuration

| Variable                             | Default | Description                                                                 |
| ------------------------------------ | ------- | --------------------------------------------------------------------------- |
| `NUXT_MIN_PARTICIPANTS`              | `4`     | Minimum participants needed to draw an event. Values below 4 become 4.       |
| `ALLOW_MEMORY_STORAGE`               | (empty) | `true` lets production start without `MONGODB_URI`; all data is lost on restart. |
| `NUXT_ORGANIZER_SESSION_TTL_MINUTES` | `480`   | Organizer session lifetime (absolute), 1 minute to 7 days.                   |
| `NUXT_SESSION_COOKIE_SECURE`         | (empty) | `true`/`false`; empty means the session cookie is `Secure` in production only. |
| `NUXT_PUBLIC_CONTACT_EMAIL`          | (empty) | Contact address shown on `/privacy` and `/terms`; visible to everyone.        |

The shared `NUXT_ORGANIZER_API_KEY` is no longer used and can be removed from existing `.env` files.

## Project structure

```
nuxt.config.ts            Nuxt config, runtime config, route rules, error-handler registration
app.vue, error.vue        App root and the festive 404/500 page
layouts/default.vue       Navbar, footer, skip link, toasts, route announcer
pages/                    index, register, login, dashboard, reveal, organizer/{login,register,index},
                          organizer/events/[eventId]/{index,participants,assignments,complete}
components/               Reusable UI (buttons, fields, cards, modals, alerts, illustrations, domain cards)
composables/              useApi (API client), useAuth (sessions), useNotify (toasts)
middleware/               participant, organizer and organizer-guest route guards
plugins/auth.client.ts    Restores a participant session and checks for an organizer session
utils/                    Form validation, formatting and safe-redirect helpers
shared/types/api.ts       API contract types used by both the server and the client
assets/css/main.css       Design tokens and base styles
e2e/                      Browser end-to-end suites (headless Edge/Chrome over DevTools)
server/
  api/                    HTTP layer: parse, validate, authorize, call services
    auth/organizer/       Organizer register, login, logout, session
    events/[code].get.ts  Public event preview for the join page
    participants/         Participant self-service endpoints
    organizer/events/     Organizer event endpoints (ownership-checked)
    [...].ts              JSON 404 for unknown /api routes
    health.get.ts
  services/               Business logic (no HTTP parsing, no storage details)
  repositories/           Storage contracts, the adapter index and TEMPORARY in-memory adapters
  plugins/                Start-up warning while storage is not persistent
  middleware/             01.security (headers, origin check, body limits) and 02.organizer-auth
  utils/                  Validation, passwords, sessions cookie, auth, ownership, rate limits, errors, config
  error-handler.ts        Sanitized JSON errors for /api
tests/                    Unit tests (node:test; they import the TypeScript server modules directly)
bruno/                    Bruno API collection
scripts/run-api-tests.mjs Runs the Bruno collection (no secrets needed)
scripts/run-e2e-tests.mjs Runs the browser suites in e2e/
docs/ORGANIZER_ACCOUNTS.md Organizer accounts, sessions, ownership and the database plan
docs/TEST_RESULTS.md      Verified backend test results
docs/FRONTEND_TEST_RESULTS.md Verified frontend test results
```

## Frontend

TypeScript Vue single-file components (`<script setup lang="ts">`) with scoped CSS, so there are no UI libraries or
extra runtime dependencies. Fonts (Fredoka and Nunito) load from Google Fonts with system fallbacks.

| Page                       | Who         | What it does                                                                                    |
| -------------------------- | ----------- | ----------------------------------------------------------------------------------------------- |
| `/`                        | Everyone    | Hero, how it works, get started                                                                 |
| `/register?code=…`         | Everyone    | Enter an event code such as `MERRY-4821` (or open the invite link), then register and get a one-time personal access code like `GIFT-7319` |
| `/login`                   | Participant | Sign in with email + personal access code, optional "keep me signed in on this device"          |
| `/dashboard`               | Participant | Own registration and event, assignment status, edit details, withdraw (before the draw)         |
| `/reveal`                  | Participant | Unwrap animation, then the recipient's name, wishlist, dislikes and notes                       |
| `/organizer/register`      | Everyone    | Create an organizer account (live password checklist)                                          |
| `/organizer/login`         | Organizer   | Sign in with email and password                                                                 |
| `/organizer`               | Organizer   | Own events with their codes, create an event, copy invite links                                 |
| `/organizer/events/:id`    | Owner       | Statistics, draw readiness, event code and invite link, edit details, latest registrations, delete |
| `…/participants`           | Owner       | Search, sort and view each participant's details and preferences                                |
| `…/assignments`            | Owner       | Draw names and reset, both with confirmation dialogs; pairings hidden until requested          |
| `…/complete`               | Owner       | Festive confirmation of the draw and instructions to share with participants                    |

### Sessions and authorization

- **Participants** receive a memorable personal access code (e.g. `GIFT-7319`) once, after registering, and sign in
  later with their email plus that code. The server answers with a random session token, which the browser keeps in
  `sessionStorage` (or `localStorage` when they tick "keep me signed in") and sends as a bearer token. The code
  itself is never stored in the browser, and signing out revokes the session on the server.
- **Organizers** sign in with email and password. The server keeps the session and sets an `HttpOnly`,
  `SameSite=Lax` cookie (`Secure` in production); the token is never visible to JavaScript or stored in Web
  Storage. The frontend learns who is signed in from `GET /api/auth/organizer/session`, and signing out
  revokes the session on the server.
- Route middleware keeps signed-out visitors away from private pages; organizer guards ask the server. Private
  pages render client-side only (`routeRules`). The backend still authenticates and authorizes every request,
  including whether the organizer owns the event.
- Any `401` response ends that session and returns to the matching sign-in page. `?redirect=` only accepts same-site paths.
- The reveal page only calls `/api/participants/me/assignment`, so it can only ever show the signed-in participant's
  own assignment. Assignments are never generated or stored on the client.
- User-provided text is always rendered with Vue interpolation (never `v-html`).

## API

Every request body must be JSON (`Content-Type: application/json`, at most 16 KB).
Errors look like `{ "error": true, "statusCode", "message", "data": { "code", "details?" } }`.

### Authentication

- **Participant:** `POST /api/participants` returns a personal `accessCode` (WORD-4DIGITS, shown **once**) and a
  session `accessToken`. Later, `POST /api/participants/login` with `{ email, accessCode }` returns a new
  `accessToken`. Send it as `Authorization: Bearer <accessToken>`. Only hashes of codes and tokens are stored; the
  personal code alone is never accepted as a bearer token.
- **Organizer:** the `monita_organizer_session` cookie from `POST /api/auth/organizer/register` or
  `/login`. Bearer keys are not accepted for organizer routes.

### Public

| Method | Path                                | Description                                                         |
| ------ | ----------------------------------- | ------------------------------------------------------------------- |
| GET    | `/api/health`                       | Liveness probe                                                      |
| GET    | `/api/events/:code`                 | Event preview by code (e.g. `MERRY-4821`, any case or spacing): name, description, date, whether registration is open |
| POST   | `/api/participants`                 | Register into the event `eventCode` (201 with `participant`, `accessCode`, `accessToken`) |
| POST   | `/api/participants/login`           | Participant sign-in with `email` + `accessCode` (200 with a session `accessToken`; 401 / 429) |
| POST   | `/api/participants/logout`          | Revoke the bearer session (204)                                     |
| POST   | `/api/auth/organizer/register`      | Create an organizer account and sign in (201)                       |
| POST   | `/api/auth/organizer/login`         | Sign in (200). 401 for wrong credentials, 429 after repeated failures |
| POST   | `/api/auth/organizer/logout`        | End the session (204)                                               |
| GET    | `/api/auth/organizer/session`       | Signed-in organizer and session expiry, or 401                      |

### Participant (own records only)

| Method | Path                                | Description                                             |
| ------ | ----------------------------------- | ------------------------------------------------------- |
| GET    | `/api/participants/me`              | Own profile                                             |
| GET    | `/api/participants/:id`             | Own profile by id (403 for any other id)                |
| PATCH  | `/api/participants/:id`             | Partial update of own registration                      |
| DELETE | `/api/participants/:id`             | Withdraw (204). Blocked (409) while the draw is final.  |
| GET    | `/api/participants/:id/assignment`  | Own recipient: name and gift preferences only           |
| GET    | `/api/participants/me/assignment`   | Same, resolved from the token                           |

Participant fields: `eventCode` (required on registration only), `fullName` (required, 2–100 characters),
`email` (required, valid, unique per event regardless of case), `wishlist`, `dislikes`, `notes` (optional, up to
1000 characters each). Unknown fields are rejected.

### Organizer (signed in; event routes only for the event's owner)

| Method | Path                                                         | Description                                          |
| ------ | ------------------------------------------------------------ | ---------------------------------------------------- |
| GET    | `/api/organizer/events`                                      | Own events with counts and draw status               |
| POST   | `/api/organizer/events`                                      | Create an event (201)                                |
| GET    | `/api/organizer/events/:eventId`                             | Count, minimum, `canGenerate`, `assignmentsFinalized`, join code |
| PATCH  | `/api/organizer/events/:eventId`                             | Rename or change note/date; the event code never changes |
| DELETE | `/api/organizer/events/:eventId`                             | Delete the event with its participants and draw (204) |
| GET    | `/api/organizer/events/:eventId/participants`                | The event's participants                             |
| GET    | `/api/organizer/events/:eventId/participants/:participantId` | One participant's details                            |
| POST   | `/api/organizer/events/:eventId/assignments`                 | Draw and finalize (201). 409 if already final, 422 if too few |
| GET    | `/api/organizer/events/:eventId/assignments`                 | Draw status and all giver → receiver pairs           |
| DELETE | `/api/organizer/events/:eventId/assignments`                 | Reset the draw and reopen registration (409 if nothing to reset) |

Another organizer's event is answered exactly like a missing one (`404 EVENT_NOT_FOUND`).

Event codes look like `MERRY-4821` (a festive word and four random digits). The server generates them, keeps
them unique, never changes them, and treats them only as a way for participants to find an event, never as an
organizer credential. Wrong codes are rate limited (30 per address per 15 minutes).

### Draw lifecycle (per event)

```
OPEN --(organizer POST assignments)--> FINALIZED --(organizer DELETE assignments)--> OPEN
```

While an event's draw is finalized, a second draw returns 409, and so do new registrations and withdrawals for
that event. Profile updates (for example, wishlist changes) are still allowed. Other events are unaffected.

## Assignment algorithm

`server/utils/derangement.ts` generates a **uniformly random derangement**, which is a permutation with no fixed points:

1. Shuffle the participant ids with **Fisher–Yates**, using `crypto.randomInt`, a CSPRNG with no modulo bias.
2. **Rejection sampling:** if anyone landed on themselves, shuffle again. About 1/e (≈ 36.8%) of permutations are
   derangements, so about 2.7 shuffles are expected. Accepted results are uniform over all derangements.
3. **Fallback:** after 100 failed attempts (probability around 10⁻²⁰), **Sattolo's algorithm** produces a single cycle,
   which can never contain a fixed point.
4. Every result is checked again before it is saved: one recipient per giver, one giver per recipient, nobody draws themselves.

Because the result is a permutation, it cannot run into the dead end that independent random picks can
(for example, the last giver being left with only themselves).

## Security

- Organizer passwords are hashed with Argon2id (OWASP parameters) and never stored, logged or returned. Failed
  logins look and take the same whether the email exists or not, and are rate limited (429 with `Retry-After`).
- Organizer sessions are server-side, stored as hashes, expire at a fixed time and are revoked on sign out. The
  cookie is `HttpOnly`, `SameSite=Lax` and `Secure` in production; state-changing requests from another origin are
  rejected (403).
- Organizer routes are protected twice: by a middleware that normalizes the path (case, encoding, duplicate slashes)
  and by a guard inside each handler. Event routes also check ownership and hide other organizers' events (404).
- Participant personal codes are short, so they only work together with the registered email, failures are rate
  limited, and only their hashes are stored. API requests use separate 256-bit session tokens (hashed, 30-day expiry,
  revoked on sign out or withdrawal).
- Ownership is checked on every `:id` route. A mismatch is always 403, so the endpoint can't be used to probe which ids exist.
- A participant's assignment shows only the recipient's name and preferences. It never shows emails or who the participant's own giver is.
- Strict input validation: unknown fields are rejected, control characters are rejected, lengths are limited, emails are normalized.
- `Cache-Control: no-store`, `nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, and a restrictive CSP are set on `/api`.
- Errors never include stack traces. Unexpected errors are logged on the server and returned as a generic 500.

## Testing

```bash
npm run test:unit     # 57 tests: algorithm, passwords, sessions, rate limits, ownership, codes
npm run dev           # in another terminal
npm run test:api      # Bruno collection (134 requests, 266 tests)
npm run test:e2e      # browser suites (4 suites, 86 checks)
```

The Bruno collection creates its own organizers, events and participants and deletes the events at the end, so it
can be re-run and does not depend on other data on the server. No secrets are needed.
Results: [docs/TEST_RESULTS.md](docs/TEST_RESULTS.md).

The browser suites drive headless Edge or Chrome over the DevTools protocol, using only Node built-ins. Set
`E2E_BROWSER` if the browser isn't found automatically, `BASE` to test another server (for example the production
build on port 3001), and `E2E_SCREENSHOTS=<dir>` to save screenshots. Like the Bruno collection, they draw and reset
names and clean up their own participants, so **run them only against a development or test server**.
Results: [docs/FRONTEND_TEST_RESULTS.md](docs/FRONTEND_TEST_RESULTS.md).

## Known limitations

- **No database:** accounts, sessions, events, participants and draws are kept in temporary memory. They are lost
  on restart or dev hot reload and work only within a single server process. See
  [docs/ORGANIZER_ACCOUNTS.md](docs/ORGANIZER_ACCOUNTS.md) for what a database will replace.
- No organizer password reset, email verification, account deletion or event editing yet.
- Exclusion rules (such as couples who should not draw each other) are not supported yet.
- A lost personal access code can't be recovered. There is no email delivery or code reset yet.
- The body-size limit relies on `Content-Length`. Chunked bodies are still parsed by h3's own reader.
- Participant session tokens are kept in Web Storage (readable by page scripts), unlike the organizer's HttpOnly
  cookie. They expire after 30 days and are revoked on sign out.
- After the draw, a participant's profile edits (such as a wishlist change) are allowed by the API and immediately
  visible to their Monito/Monita, but nobody is notified about the change.
