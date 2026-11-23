# monita-platform
A web-based gift exchange management platform for participant registration, wishlist management, randomized assignments, and organizer administration.

> **Status:** Nuxt 3 + Nitro API (in-memory storage) with a complete pastel Christmas-themed frontend:
> landing page, registration, participant dashboard and assignment reveal, and an organizer dashboard.

## Getting started

Requirements: Node.js `^20.19.0 || >=22.12.0`.

```bash
npm install
cp .env.example .env          # then set NUXT_ORGANIZER_API_KEY (32+ chars)
npm run dev                   # http://localhost:3000
```

Generate an organizer key with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
```

| Script              | Purpose                                                      |
| ------------------- | ------------------------------------------------------------ |
| `npm run dev`       | Start the Nuxt dev server                                    |
| `npm run build`     | Production build (`node .output/server/index.mjs` to run it) |
| `npm run preview`   | Preview the production build                                 |
| `npm run test:unit` | Unit tests for the assignment algorithm (`node --test`)      |
| `npm run test:api`  | Run the Bruno collection against a running server            |
| `npm run test:e2e`  | Run the browser end-to-end suites against a running server   |

### Configuration

| Variable                 | Default | Description                                                                                        |
| ------------------------ | ------- | -------------------------------------------------------------------------------------------------- |
| `NUXT_ORGANIZER_API_KEY` | (empty) | Organizer bearer key. If it is unset or shorter than 32 characters, organizer endpoints return 503. |
| `NUXT_MIN_PARTICIPANTS`  | `3`     | Minimum participants needed to draw. Values below 3 are clamped to 3.                              |

## Project structure

```
nuxt.config.js            Nuxt config, runtime config, route rules, error-handler registration
app.vue, error.vue        App root and the festive 404/500 page
layouts/default.vue       Navbar, footer, skip link, toasts, route announcer
pages/                    index, register, login, dashboard, reveal, organizer/{login,index,participants,assignments,complete}
components/               Reusable UI (buttons, fields, cards, modals, alerts, illustrations, domain cards)
composables/              useApi (API client), useAuth (sessions), useNotify (toasts)
middleware/               participant and organizer route guards
plugins/auth.client.js    Restores a saved session before the first navigation
utils/                    Form validation, formatting and safe-redirect helpers
assets/css/main.css       Design tokens and base styles
e2e/                      Browser end-to-end suites (headless Edge/Chrome over DevTools)
server/
  api/                    HTTP layer: parse, validate, authorize, call services
    participants/         Participant self-service endpoints
    organizer/            Organizer-only endpoints
    [...].js              JSON 404 for unknown /api routes
    health.get.js
  services/               Business logic (no HTTP parsing, no storage details)
  repositories/           In-memory storage behind an async interface (swap for a DB in Part 2)
  middleware/             01.security (headers, body limits) and 02.organizer-auth
  utils/                  Validation, email, tokens, auth helpers, errors, config, derangement
  error-handler.js        Sanitized JSON errors for /api
tests/                    Unit tests (node:test)
bruno/                    Bruno API collection
scripts/run-api-tests.mjs Runs the Bruno collection with the organizer key from .env
scripts/run-e2e-tests.mjs Runs the browser suites in e2e/
docs/TEST_RESULTS.md      Verified backend test results
docs/FRONTEND_TEST_RESULTS.md Verified frontend test results
```

## Frontend

Plain JavaScript Vue single-file components with scoped CSS, so there are no UI libraries or extra dependencies. Fonts
(Fredoka and Nunito) load from Google Fonts with system fallbacks.

| Page                       | Who         | What it does                                                                                    |
| -------------------------- | ----------- | ----------------------------------------------------------------------------------------------- |
| `/`                        | Everyone    | Hero, how it works, get started                                                                 |
| `/register`                | Everyone    | Registration form, then the one-time access key (copy, download, "I saved it" confirmation)     |
| `/login`                   | Participant | Sign in with the access key, optional "keep me signed in on this device"                        |
| `/dashboard`               | Participant | Own registration, registration and assignment status, edit details, withdraw (before the draw) |
| `/reveal`                  | Participant | Unwrap animation, then the recipient's name, wishlist, dislikes and notes                       |
| `/organizer/login`         | Organizer   | Sign in with the organizer key                                                                  |
| `/organizer`               | Organizer   | Statistics, draw readiness and latest registrations                                             |
| `/organizer/participants`  | Organizer   | Search, sort and view each participant's details and preferences                                |
| `/organizer/assignments`   | Organizer   | Draw names and reset, both with confirmation dialogs; pairings hidden until requested          |
| `/organizer/complete`      | Organizer   | Festive confirmation of the draw and instructions to share with participants                    |

### Sessions and authorization

The backend uses bearer credentials only, so the frontend has no login endpoint of its own:

- **Participants** sign in with the access key returned once by `POST /api/participants`. The key is checked with
  `GET /api/participants/me` before a session starts. It is kept in `sessionStorage`, or in `localStorage` only
  when the participant ticks "keep me signed in".
- **Organizers** sign in with `NUXT_ORGANIZER_API_KEY`. The key is checked with
  `GET /api/organizer/participants/count` and kept in `sessionStorage` only, so it is cleared when the tab closes.
- Route middleware keeps signed-out visitors away from private pages. Those pages render client-side only
  (`routeRules`) because the credentials live in the browser. The backend still authorizes every request.
- Any `401` response ends that session and returns to the matching sign-in page. `?redirect=` only accepts same-site paths.
- The reveal page only calls `/api/participants/me/assignment`, so it can only ever show the signed-in participant's
  own assignment. Assignments are never generated or stored on the client.
- User-provided text is always rendered with Vue interpolation (never `v-html`).

## API

Every request body must be JSON (`Content-Type: application/json`, at most 16 KB).
Errors look like `{ "error": true, "statusCode", "message", "data": { "code", "details?" } }`.

### Authentication

- **Participant:** `POST /api/participants` returns an `accessToken` **once**.
  Send it as `Authorization: Bearer <accessToken>`. Only its SHA-256 hash is stored.
- **Organizer:** `Authorization: Bearer <NUXT_ORGANIZER_API_KEY>`.

### Public

| Method | Path                | Description                                                   |
| ------ | ------------------- | ------------------------------------------------------------- |
| GET    | `/api/health`       | Liveness probe                                                |
| POST   | `/api/participants` | Register (201 with `participant` and `accessToken`)           |

### Participant (own records only)

| Method | Path                                | Description                                             |
| ------ | ----------------------------------- | ------------------------------------------------------- |
| GET    | `/api/participants/me`              | Own profile                                             |
| GET    | `/api/participants/:id`             | Own profile by id (403 for any other id)                |
| PATCH  | `/api/participants/:id`             | Partial update of own registration                      |
| DELETE | `/api/participants/:id`             | Withdraw (204). Blocked (409) while the draw is final.  |
| GET    | `/api/participants/:id/assignment`  | Own recipient: name and gift preferences only           |
| GET    | `/api/participants/me/assignment`   | Same, resolved from the token                           |

Participant fields: `fullName` (required, 2–100 characters), `email` (required, valid, unique regardless of case),
`wishlist`, `dislikes`, `notes` (optional, up to 1000 characters each). Unknown fields are rejected.

### Organizer

| Method | Path                                  | Description                                                   |
| ------ | ------------------------------------- | ------------------------------------------------------------- |
| GET    | `/api/organizer/participants`         | All participants                                              |
| GET    | `/api/organizer/participants/count`   | Count, minimum required, `canGenerate`, `assignmentsFinalized` |
| GET    | `/api/organizer/participants/:id`     | One participant's details                                     |
| POST   | `/api/organizer/assignments`          | Draw and finalize (201). 409 if already final, 422 if too few |
| GET    | `/api/organizer/assignments`          | Draw status and all giver → receiver pairs                    |
| DELETE | `/api/organizer/assignments`          | Reset the draw and reopen registration (409 if nothing to reset) |

### Draw lifecycle

```
OPEN --(organizer POST assignments)--> FINALIZED --(organizer DELETE assignments)--> OPEN
```

While the draw is finalized, a second draw returns 409, and so do new registrations and withdrawals.
Profile updates (for example, wishlist changes) are still allowed.

## Assignment algorithm

`server/utils/derangement.js` generates a **uniformly random derangement**, which is a permutation with no fixed points:

1. Shuffle the participant ids with **Fisher–Yates**, using `crypto.randomInt`, a CSPRNG with no modulo bias.
2. **Rejection sampling:** if anyone landed on themselves, shuffle again. About 1/e (≈ 36.8%) of permutations are
   derangements, so about 2.7 shuffles are expected. Accepted results are uniform over all derangements.
3. **Fallback:** after 100 failed attempts (probability around 10⁻²⁰), **Sattolo's algorithm** produces a single cycle,
   which can never contain a fixed point.
4. Every result is checked again before it is saved: one recipient per giver, one giver per recipient, nobody draws themselves.

Because the result is a permutation, it cannot run into the dead end that independent random picks can
(for example, the last giver being left with only themselves).

## Security

- Organizer key comes from an environment variable. If it is missing or weak the server fails closed (503).
  Keys are compared in constant time.
- Organizer routes are protected twice: by a middleware that normalizes the path (case, encoding, duplicate slashes)
  and by a guard inside each handler.
- Participant tokens are 256-bit random values. Only their hashes are stored, and they are never returned again after registration.
- Ownership is checked on every `:id` route. A mismatch is always 403, so the endpoint can't be used to probe which ids exist.
- A participant's assignment shows only the recipient's name and preferences. It never shows emails or who the participant's own giver is.
- Strict input validation: unknown fields are rejected, control characters are rejected, lengths are limited, emails are normalized.
- `Cache-Control: no-store`, `nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, and a restrictive CSP are set on `/api`.
- Errors never include stack traces. Unexpected errors are logged on the server and returned as a generic 500.

## Testing

```bash
npm run test:unit     # algorithm invariants and uniformity
npm run dev           # in another terminal
npm run test:api      # Bruno collection (56 requests, 77 tests)
npm run test:e2e      # browser suites (4 suites, 68 checks)
```

The Bruno collection creates its own participants and deletes them at the end, so it can be re-run.
It expects that no other participants are registered. Results: [docs/TEST_RESULTS.md](docs/TEST_RESULTS.md).

The browser suites drive headless Edge or Chrome over the DevTools protocol, using only Node built-ins. Set
`E2E_BROWSER` if the browser isn't found automatically, `BASE` to test another server (for example the production
build on port 3001), and `E2E_SCREENSHOTS=<dir>` to save screenshots. Like the Bruno collection, they draw and reset
names and clean up their own participants, so **run them only against a development or test server**.
Results: [docs/FRONTEND_TEST_RESULTS.md](docs/FRONTEND_TEST_RESULTS.md).

## Known limitations

- Storage is in memory: data is lost on restart or dev hot reload, and it works only within a single server process.
- There is one draw (event) per server. Multiple events and exclusion rules (such as couples) are not supported yet.
- A lost participant token can't be recovered. There is no email delivery or token rotation yet.
- The organizer has a single shared key, with no per-user accounts and no rate limiting on authentication attempts.
- The body-size limit relies on `Content-Length`. Chunked bodies are still parsed by h3's own reader.
- Credentials are bearer tokens kept in Web Storage, as the API offers no cookie session. Signing out only forgets
  them in the browser; the backend has no way to revoke a participant token other than withdrawing.
- After the draw, a participant's profile edits (such as a wishlist change) are allowed by the API and immediately
  visible to their Monito/Monita, but nobody is notified about the change.
