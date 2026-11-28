# Organizer accounts, sessions and event ownership

> **Status: development phase, no database.** Everything described here works end to end, but organizer
> accounts, sessions, events, participants and draws live in **temporary in-memory storage**. They are lost
> whenever the server restarts (including dev-server reloads after editing server code) and are not shared
> between server processes. Nothing in this phase should be treated as persistent.

This phase replaces the single shared organizer key (`NUXT_ORGANIZER_API_KEY`, now removed) with individual
organizer accounts. Anyone can register as an organizer, sign in with email and password, create several gift
exchange events and manage only the events they own. Participants join a specific event with its join code.

## Architecture

```
HTTP routes (server/api)            parse, validate, authenticate, authorize, call one service
  │  utils/organizer-validation.ts  registration and login input rules
  │  utils/event-validation.ts      event input rules
  │  utils/organizer-auth.ts        authentication: session cookie -> organizer (401 otherwise)
  │  utils/event-access.ts          authorization: organizer owns :eventId (404 otherwise)
  │  utils/auth-rate-limits.ts      login and registration limits
  ▼
Services (server/services)          business rules, no HTTP and no storage details
  organizer-account-service.ts      register, authenticate, find organizers; strips password hashes
  session-service.ts                create, resolve, revoke sessions; enforces expiry
  event-service.ts                  events, join codes, summaries, public preview, deletion
  participant-service.ts            registration into an event, per-event lookups
  assignment-service.ts             one draw per event
  ▼
server/repositories/index.ts        THE swap point: chooses the storage adapters
  contracts.ts                      interfaces every adapter implements (TypeScript)
  errors.ts                         UniqueConstraintError, DrawAlreadyFinalizedError
  memory/*.ts                       TEMPORARY in-memory adapters (today)
```

Services import storage only from `server/repositories/index.ts`. Routes never touch repositories.

## Authentication

| Step | Endpoint | What happens |
| ---- | -------- | ------------ |
| Register | `POST /api/auth/organizer/register` | Validates input, rejects duplicate emails (409), hashes the password with Argon2id, creates the account, starts a session and sets the cookie (201). The response includes `storage.persistent: false`. |
| Sign in | `POST /api/auth/organizer/login` | Verifies email and password. Unknown emails and wrong passwords get the same 401 `INVALID_CREDENTIALS` and take the same time. Any session the browser already had is revoked and replaced (no session fixation). |
| Who am I | `GET /api/auth/organizer/session` | Returns the organizer and `{ createdAt, expiresAt }`, or 401 and clears a stale cookie. |
| Sign out | `POST /api/auth/organizer/logout` | Deletes the session on the server and clears the cookie (always 204). |

**Passwords** are hashed with Argon2id through Node's built-in `crypto.argon2` (no native dependency), using the
OWASP minimum parameters (19 MiB, 2 iterations, parallelism 1) and stored as standard PHC strings
(`$argon2id$v=19$m=19456,t=2,p=1$salt$hash`), so other Argon2 libraries can verify them later. Plain passwords
are never stored, logged or returned. Rules: 10 to 128 characters, at least one letter and one number, not the
email address. Passwords are not trimmed.

**Sessions** are 256-bit random tokens. The browser gets the token in a cookie; the server stores only its
SHA-256 hash with the organizer id and an absolute `expiresAt` (default 8 hours,
`NUXT_ORGANIZER_SESSION_TTL_MINUTES`, 1 minute to 7 days). Activity does not extend a session. An expired
session is rejected from the exact moment of expiry and deleted.

**Cookie** `monita_organizer_session`: `HttpOnly`, `SameSite=Lax`, `Path=/`, `Max-Age`/`Expires` matching the
session, and `Secure` in production builds (`NUXT_SESSION_COOKIE_SECURE=true|false` overrides). The frontend
never sees the token: it asks `GET /api/auth/organizer/session` who is signed in. Nothing about organizer
sessions is kept in `localStorage` or `sessionStorage`.

**Brute force and abuse** (in memory, per server process):

| Limit | Window | Effect |
| ----- | ------ | ------ |
| 5 failed logins per email + client address | 15 min | 429 `TOO_MANY_REQUESTS` with `Retry-After`; a success resets it |
| 50 failed logins per client address | 15 min | 429, against credential stuffing |
| 20 new accounts per client address | 15 min | 429; only well-formed requests count, since each costs a hash |
| 30 unknown or malformed event codes per client address | 15 min | 429 on the event preview and participant registration; correct codes never count |
| 5 failed participant sign-ins per email + client address | 15 min | 429 on `POST /api/participants/login`; a success resets it |
| 30 failed participant sign-ins per client address | 15 min | 429, against guessing across many participants |

The client address ignores `X-Forwarded-For` on purpose (it is trivially spoofed). Behind a trusted reverse
proxy, change `clientAddress()` in `server/utils/auth-rate-limits.ts`.

**CSRF:** besides `SameSite=Lax`, `server/middleware/01.security.js` rejects `POST`, `PUT`, `PATCH` and `DELETE`
requests to `/api` whose `Origin` header names another host (403).

## The three credentials

| Credential | Example | Who | What it does | Where it lives |
| ---------- | ------- | --- | ------------ | -------------- |
| Event access code | `MERRY-4821` | Anyone invited | Finds an event to join and register for. Never signs anyone in. | `events.join_code` |
| Personal access code | `GIFT-7319` | One participant | Signs that participant in, **together with their email**. | Hash only, `participants.access_code_hash` |
| Organizer email + password | | One organizer | Signs the organizer in to manage their own events. | Argon2id hash |

Both code types share the WORD-4DIGITS format and word list (`server/utils/memorable-codes.ts`) but are kept apart:
a new personal code is never equal to any event code (and vice versa), an event code typed at participant sign-in is
simply "incorrect", neither code works as a bearer token, and neither works at organizer sign-in.

### Participant personal access codes

- Generated by the server after a successful registration (`server/services/participant-access-service.js`), shown
  once on the registration success page (copy, download as text file), and stored only as a hash. Participants can
  never choose or change it.
- Unique across all participants: the service checks existing participant codes and event codes before assigning
  one and draws again on a duplicate; the repository's unique index on the hash is the backstop.
- Sign-in: `POST /api/participants/login` with `{ email, accessCode }`. The code is normalised like event codes
  (case, spaces, separator, O/I/L in the digits). Wrong email, wrong code, malformed code and event code all get the
  same 401. Failures are rate limited (see the table above).
- Why email + code: there are only 620,000 possible codes, so a code alone would let someone guessing at random land
  in *some* participant's account (and see their secret recipient) as more people register. Requiring the matching
  email means a guess has to hit one specific person.
- After sign-in (and right after registration) the server issues a random 256-bit **participant session token**
  (`server/services/participant-session-service.ts`): hashed, 30-day expiry, revoked on sign out and on withdrawal.
  This is what the browser keeps and sends as `Authorization: Bearer`, so the dashboard, editing and reveal flows are
  unchanged. The personal code itself is never accepted as a bearer token and never stored in the browser.

## Authorization and event ownership

Every event has an `organizerId`, set by the server from the session when the event is created. Clients
can never choose it (unknown fields are rejected).

Every route under `/api/organizer/events/:eventId/...` goes through `requireOwnedEvent()` in
`server/utils/event-access.ts`:

1. Authenticate the organizer from the session cookie (401 otherwise).
2. Load the event by id.
3. If it does not exist **or** belongs to someone else, answer `404 EVENT_NOT_FOUND`. The two cases look
   identical, so guessing ids reveals nothing (no insecure direct object references).

Inside an event, participant ids are checked against the event too: a participant of another event is 404
even for an organizer who owns both. Listing endpoints only ever return the signed-in organizer's events.

Participants, wishlists and draws are scoped to their event:

- A participant registers with `eventCode` and belongs to exactly one event. The same email can join different
  events (separate registrations, separate personal access codes) but only once per event.
- Each event has its own draw. Drawing names closes registration for that event only.
- A participant's own endpoints authenticate a participant session (bearer token, own records only) and only ever see their
  own event.
- Deleting an event deletes its participants and draw; their codes and sessions stop working.

### Event access codes

Every event gets a memorable access code in the format **WORD-4DIGITS**, for example `MERRY-4821`, `NOEL-2026` or
`SANTA-5842` (`server/utils/event-codes.ts`):

- The word comes from a fixed list of 62 short, readable festive words; the digits are four random digits
  (`crypto.randomInt`, `0000`-`9999`).
- The server generates the code when the event is created. It checks existing events before saving and draws a new
  code on a collision; the repository's unique index on the code is the backstop for two simultaneous creations.
- Nobody can choose or edit a code. Renaming an event (`PATCH /api/organizer/events/:eventId`) changes only its
  name, note or date; the code stays tied to the same event, so invite links, participant registrations, personal codes
  and draws keep working. There is no regeneration feature yet.
- Participant input is normalised on the server: case does not matter, spaces are trimmed, and a space, underscore
  or nothing may replace the hyphen (`" merry 4821 "` becomes `MERRY-4821`). In the digit part, `O` is read as `0`
  and `I`/`L` as `1`. Anything that is not a word from the list followed by four digits is rejected.
- A code is **only an event identifier for participants**, never an organizer credential. It does not work as a
  bearer token or as a password, and event management always needs the organizer's own session.
- `GET /api/events/:code` shows only `name`, `description`, `exchangeDate` and `registrationOpen`.

Memorable codes trade guessability for convenience: there are 620,000 possible codes, against about 10^14 for the
previous random codes. A correctly guessed code lets someone see that event's name and date and register for it,
nothing more. To keep guessing impractical, unknown or malformed codes on the event preview and on participant
registration share a limit of 30 failures per client address per 15 minutes (`server/utils/event-code-limits.ts`).

## API

| Method | Path | Who | Description |
| ------ | ---- | --- | ----------- |
| POST | `/api/auth/organizer/register` | Public | Create an account and sign in (201) |
| POST | `/api/auth/organizer/login` | Public | Sign in (200), 401 / 429 |
| POST | `/api/auth/organizer/logout` | Anyone | End the session (204) |
| POST | `/api/participants/login` | Public | Participant sign-in with `email` + `accessCode`; returns a session token |
| POST | `/api/participants/logout` | Participant | Revoke the bearer session (204) |
| GET | `/api/auth/organizer/session` | Organizer | Current organizer and expiry |
| GET | `/api/events/:code` | Public | Event preview for the join page |
| GET | `/api/organizer/events` | Organizer | Own events with counts and draw status |
| POST | `/api/organizer/events` | Organizer | Create an event (`name`, optional `description`, `exchangeDate`) |
| GET | `/api/organizer/events/:eventId` | Owner | Event summary |
| PATCH | `/api/organizer/events/:eventId` | Owner | Change name, description or date; the access code never changes |
| DELETE | `/api/organizer/events/:eventId` | Owner | Delete the event, its participants and draw (204) |
| GET | `/api/organizer/events/:eventId/participants` | Owner | Participants of the event |
| GET | `/api/organizer/events/:eventId/participants/:participantId` | Owner | One participant |
| GET / POST / DELETE | `/api/organizer/events/:eventId/assignments` | Owner | Draw status and pairs / draw / reset |

## Temporary storage

`server/repositories/memory/*.ts` keep everything in JavaScript `Map`s:

- **Lost on restart:** accounts, sessions, events, participants and draws.
- **Single process only:** two server instances would each have their own data and sessions.
- **Rate-limit counters** are in memory too, so they also reset on restart and are not shared.
- The server logs a warning at start-up, `nuxt.config.ts` exposes `runtimeConfig.public.persistentStorage: false`,
  and the organizer registration page and dashboard show a "Development preview" notice while it is false.
- There are no hardcoded organizer accounts. Every account is created through registration.

## Database integration plan

### What to replace

| Replace | With |
| ------- | ---- |
| `server/repositories/memory/organizer-repository.ts` | Database `OrganizerRepository` |
| `server/repositories/memory/session-repository.ts` | Database (or Redis) `SessionRepository` |
| `server/repositories/memory/event-repository.ts` | Database `EventRepository` |
| `server/repositories/memory/participant-repository.ts` | Database `ParticipantRepository` |
| `server/repositories/memory/participant-session-repository.ts` | Database (or Redis) `ParticipantSessionRepository` |
| `server/repositories/memory/assignment-repository.ts` | Database `AssignmentRepository` (transactional `saveFinalized`) |
| Exports and `STORAGE` in `server/repositories/index.ts` | Database adapters, `persistent: true` |
| `runtimeConfig.public.persistentStorage` in `nuxt.config.ts` | `true` (removes the UI notices) |
| `server/utils/rate-limiter.ts` storage (optional) | Shared store such as Redis, if more than one instance runs |
| `server/plugins/storage-notice.js` | Delete, or keep for future non-persistent adapters |

Services, routes, validation, authentication, authorization and the whole frontend stay as they are. Each
adapter must follow `server/repositories/contracts.ts`: async methods, plain copies, `null` for missing rows, and
`UniqueConstraintError` for constraint violations.

### Proposed schema

```sql
CREATE TABLE organizers (
  id             UUID PRIMARY KEY,
  full_name      VARCHAR(100) NOT NULL,
  email          VARCHAR(254) NOT NULL UNIQUE,      -- stored lower-cased
  password_hash  TEXT NOT NULL,                     -- Argon2id PHC string
  created_at     TIMESTAMPTZ NOT NULL,
  updated_at     TIMESTAMPTZ NOT NULL
);

CREATE TABLE organizer_sessions (
  id             UUID PRIMARY KEY,
  organizer_id   UUID NOT NULL REFERENCES organizers(id) ON DELETE CASCADE,
  token_hash     CHAR(64) NOT NULL UNIQUE,          -- SHA-256 hex of the cookie token
  created_at     TIMESTAMPTZ NOT NULL,
  expires_at     TIMESTAMPTZ NOT NULL
);
CREATE INDEX organizer_sessions_expires_at ON organizer_sessions (expires_at);

CREATE TABLE events (
  id             UUID PRIMARY KEY,
  organizer_id   UUID NOT NULL REFERENCES organizers(id) ON DELETE RESTRICT,
  name           VARCHAR(80) NOT NULL,
  description    VARCHAR(500) NOT NULL DEFAULT '',
  exchange_date  DATE NULL,                         -- '' in the API when NULL
  join_code      VARCHAR(13) NOT NULL UNIQUE      -- WORD-4DIGITS, e.g. MERRY-4821; never updated
                 CHECK (join_code ~ '^[A-Z]{3,8}-[0-9]{4}$'),
  created_at     TIMESTAMPTZ NOT NULL,
  updated_at     TIMESTAMPTZ NOT NULL
);
CREATE INDEX events_organizer_id ON events (organizer_id, created_at DESC);

CREATE TABLE participants (
  id             UUID PRIMARY KEY,
  event_id       UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  full_name      VARCHAR(100) NOT NULL,
  email          VARCHAR(254) NOT NULL,
  wishlist       VARCHAR(1000) NOT NULL DEFAULT '',
  dislikes       VARCHAR(1000) NOT NULL DEFAULT '',
  notes          VARCHAR(1000) NOT NULL DEFAULT '',
  access_code_hash CHAR(64) NOT NULL UNIQUE,        -- hash of the WORD-4DIGITS personal access code
  created_at     TIMESTAMPTZ NOT NULL,
  updated_at     TIMESTAMPTZ NOT NULL,
  UNIQUE (event_id, email)
);

CREATE TABLE participant_sessions (
  id             UUID PRIMARY KEY,
  participant_id UUID NOT NULL REFERENCES participants(id) ON DELETE CASCADE,
  token_hash     CHAR(64) NOT NULL UNIQUE,          -- SHA-256 hex of the bearer session token
  created_at     TIMESTAMPTZ NOT NULL,
  expires_at     TIMESTAMPTZ NOT NULL               -- 30 days after creation
);

CREATE TABLE draws (
  event_id       UUID PRIMARY KEY REFERENCES events(id) ON DELETE CASCADE,
  finalized_at   TIMESTAMPTZ NOT NULL
);

CREATE TABLE assignments (
  event_id       UUID NOT NULL REFERENCES draws(event_id) ON DELETE CASCADE,
  giver_id       UUID NOT NULL REFERENCES participants(id),
  receiver_id    UUID NOT NULL REFERENCES participants(id),
  PRIMARY KEY (event_id, giver_id),
  UNIQUE (event_id, receiver_id),
  CHECK (giver_id <> receiver_id)
);
```

### Event ownership relationship

`events.organizer_id` is the single source of ownership. It is written once at creation from the authenticated
session and never updated through the API. `requireOwnedEvent()` compares it with the session's organizer, so
the rule does not change when storage does. `ON DELETE RESTRICT` keeps an organizer from being deleted while
they still own events; account deletion (not built yet) should delete or transfer events first. Participants,
draws and assignments hang off `events` with `ON DELETE CASCADE`, which matches `deleteEvent()` today.

### Session persistence strategy

- Store sessions in `organizer_sessions` (or Redis with a TTL equal to `expires_at`), keyed by the token hash.
  Never store the raw token.
- Keep the absolute expiry check in `session-service.ts`; add a scheduled job (or rely on Redis TTL) that runs
  `deleteExpired(now)` so expired rows do not pile up.
- With a shared store, sessions survive restarts and work across instances, and `revokeAllSessions()` can be
  used after password changes or for "sign out everywhere".
- Move the rate-limit counters to the same shared store when running more than one instance.
- Keep `Secure` cookies on in production. If the app is served from several subdomains, revisit the cookie
  name (`__Host-` prefix) and domain.

## Tests and what they rely on

| Area | Where | Depends on temporary storage? |
| ---- | ----- | ----------------------------- |
| Argon2id hashing, verification, rehash detection | `tests/passwords.test.js` | No |
| Account validation, duplicates, authentication | `tests/organizer-accounts.test.js` | Yes (memory repository) |
| Session expiry at the exact moment, revocation | `tests/sessions.test.js` (mocked clock) | Yes |
| Rate limiter windows and eviction | `tests/rate-limiter.test.js` | No |
| Ownership rule, per-event scoping | `tests/event-ownership.test.js` | Yes |
| WORD-4DIGITS format, normalisation, uniqueness over 200 events, renaming keeps the code | `tests/event-codes.test.js` | Partly (generation and normalisation do not) |
| Personal codes: format, uniqueness against participants and events, email + code sign-in, sessions, expiry, revocation | `tests/participant-access.test.js` | Yes |
| Participant sign-in, wrong codes, code separation, sign out | Bruno `05 Participants`, `07 Security and ownership` | Yes |
| Registration, duplicates, invalid data | Bruno `02 Organizer accounts` | Yes |
| Login, wrong credentials, session validation, expiry metadata, brute force, logout | Bruno `03 Organizer sessions` | Yes |
| Events and public preview | Bruno `04 Events` | Yes |
| Participants per event | Bruno `05 Participants` | Yes |
| Draw per event | Bruno `06 Randomization` | Yes |
| Access without auth, organizer isolation (IDOR), CSRF, participant isolation | Bruno `07 Security and ownership` | Yes |
| Browser flows, HttpOnly cookie, sign out revocation, second organizer blocked | `e2e/*.e2e.mjs` | Yes |

**Pending until a database is connected** (deliberately not written as failing tests):

- Accounts, sessions, events and draws survive a server restart.
- A session created on one instance works on another; rate limits are shared across instances.
- Database constraints (`UNIQUE`, foreign keys, `CHECK`) reject bad data even if application checks are bypassed.
- Concurrent registrations with the same email are rejected by the database, not only by the in-process check.
- Expired-session clean-up job removes old rows.

## Known limitations of this phase

- No persistence (see above).
- No password reset, email verification, password change or account deletion.
- Event codes cannot be regenerated yet (for example after a code was shared too widely); the event would have to
  be recreated.
- Registration answers 409 for an email that already has an account, which reveals that the account exists.
  This was accepted so the form can give a clear message; the registration rate limit slows down probing.
- Rate limits use the direct client address; behind a proxy every client may share one address until
  `clientAddress()` is adapted.
- Participant session tokens live in Web Storage (readable by page scripts), unlike the organizer's HttpOnly cookie.
- A lost personal access code cannot be recovered or reset yet.
