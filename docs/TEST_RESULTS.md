# Backend test results

Run on 2026-11-28 with Node.js 26.12.1, Nuxt 3.21.11, Bruno CLI 4.3.0 and headless Microsoft Edge on Windows 10, against the **production build** (`npm run build`, then
`NODE_ENV=production PORT=3001 node .output/server/index.mjs`), so session cookies carried the `Secure` flag.

> All API tests run against the TEMPORARY in-memory storage adapter. They prove behaviour, not persistence.
> Checks that need a database are listed as pending in [ORGANIZER_ACCOUNTS.md](ORGANIZER_ACCOUNTS.md#tests-and-what-they-rely-on).

| Suite | Command | Result |
| ----- | ------- | ------ |
| Unit tests | `npm run test:unit` | **57 / 57 passed** |
| Bruno API collection | `npm run test:api -- --env-var baseUrl=http://localhost:3001` | **134 / 134 requests, 266 / 266 tests passed** |
| Bruno API collection, re-run on the same server | same | **134 / 134 requests, 266 / 266 tests passed** |
| Production build | `npm run build` | Built with no warnings |

The collection was also run twice against `npm run dev` during development with the same result.

## Unit tests (`tests/`)

### generateDerangement (`tests/derangement.test.js`)

| Test | Result |
| ---- | ------ |
| Satisfies every invariant for group sizes 2 to 50 | pass |
| Never assigns anyone to themselves | pass |
| Gives every participant exactly one recipient and one giver | pass |
| Is uniform over all 9 derangements of 4 participants | pass |
| Falls back to a valid single cycle when attempts are exhausted | pass |
| Rejects fewer than two participants and duplicate ids | pass |

### sattoloCycle (`tests/derangement.test.js`)

| Test | Result |
| ---- | ------ |
| Never leaves an element in place | pass |

### findDerangementProblems (`tests/derangement.test.js`)

| Test | Result |
| ---- | ------ |
| Reports self-assignment and duplicate recipients | pass |

### event access codes (`tests/event-codes.test.js`)

| Test | Result |
| ---- | ------ |
| Generates WORD-4DIGITS codes from the word list | pass |
| Uses a clean word list: unique, upper-case letters only, 3 to 8 long | pass |
| Spreads digits across the whole range, including leading zeros | pass |
| Normalises case, spaces and separators | pass |
| Reads look-alike letters in the digit part as digits | pass |
| Rejects anything that cannot be a code | pass |

### event code assignment (`tests/event-codes.test.js`)

| Test | Result |
| ---- | ------ |
| Gives every event its own code and finds it again from loose input | pass |
| Returns null for well-formed codes that no event uses | pass |
| Keeps the code when the event is renamed | pass |

### event ownership (`tests/event-ownership.test.js`)

| Test | Result |
| ---- | ------ |
| Only the creator owns an event | pass |
| Lists only the organizer’s own events | pass |
| Keeps participants inside their event | pass |
| Allows the same email in different events but not twice in one | pass |
| Rejects unknown event codes | pass |
| Previews only public fields | pass |
| Deleting an event removes its participants | pass |

### organizer validation (`tests/organizer-accounts.test.js`)

| Test | Result |
| ---- | ------ |
| Accepts a valid registration and normalises the email | pass |
| Reports every missing field | pass |
| Rejects short passwords and passwords without a number | pass |
| Rejects a mismatched confirmation and the email as password | pass |
| Rejects server-owned fields | pass |
| Does not trim passwords on login | pass |

### organizer account service (`tests/organizer-accounts.test.js`)

| Test | Result |
| ---- | ------ |
| Registers without exposing the password hash | pass |
| Rejects a duplicate email with 409 | pass |
| Authenticates only with the right password | pass |

### participant personal access codes (`tests/participant-access.test.js`)

| Test | Result |
| ---- | ------ |
| Issues a WORD-4DIGITS code and a separate random session token | pass |
| Never stores or returns the code itself | pass |
| Gives every participant a different code that never matches an event code | pass |
| Signs in only with the matching email and code | pass |
| Hashes codes in their own namespace | pass |

### participant sessions (`tests/participant-access.test.js`)

| Test | Result |
| ---- | ------ |
| Resolve to the participant until revoked | pass |
| End when the participant withdraws | pass |
| Expire after 30 days | pass |
| Reject the personal code used as a bearer token | pass |

### password hashing (`tests/passwords.test.js`)

| Test | Result |
| ---- | ------ |
| Produces an Argon2id PHC string, not the password | pass |
| Uses a fresh salt for every hash | pass |
| Verifies the right password and rejects others | pass |
| Returns false instead of throwing for malformed input | pass |
| Refuses to hash empty or oversized passwords | pass |
| Flags hashes made with weaker parameters | pass |
| Dummy verification always fails | pass |

### rate limiter (`tests/rate-limiter.test.js`)

| Test | Result |
| ---- | ------ |
| Blocks after the limit and reports when to retry | pass |
| Keeps keys independent | pass |
| Opens again when the window ends or the key is reset | pass |
| Stays within its key budget | pass |

### organizer sessions (`tests/sessions.test.js`)

| Test | Result |
| ---- | ------ |
| Issues an opaque token that resolves to the organizer | pass |
| Rejects unknown, empty and oversized tokens | pass |
| Expires exactly at expiresAt and stays gone | pass |
| Revokes one session or all sessions of an organizer | pass |

## Bruno collection (`bruno/`)

Actual response statuses from `bruno/results/latest.json`. The runner uses `--disable-cookies`; organizer
requests send their session cookie explicitly.

### 01 Health

Independent of storage.

| Request | Status | Tests |
| ------- | ------ | ----- |
| Health check | 200 | 2/2 |

### 02 Organizer accounts

Runs against the temporary in-memory storage adapter.

| Request | Status | Tests |
| ------- | ------ | ----- |
| Register organizer successfully | 201 | 5/5 |
| Reject duplicate email | 409 | 3/3 |
| Reject missing fields | 400 | 4/4 |
| Reject invalid email | 400 | 2/2 |
| Reject weak password | 400 | 2/2 |
| Reject password without a number | 400 | 2/2 |
| Reject mismatched confirmation | 400 | 2/2 |
| Reject server owned fields | 400 | 2/2 |
| Register a second organizer | 201 | 1/1 |

### 03 Organizer sessions

Runs against the temporary in-memory storage adapter.

| Request | Status | Tests |
| ------- | ------ | ----- |
| Sign in with correct credentials | 200 | 4/4 |
| Session validation returns the organizer | 200 | 3/3 |
| Session expires after its fixed lifetime | 200 | 3/3 |
| Reject wrong password | 401 | 3/3 |
| Unknown email gets the same answer | 401 | 3/3 |
| Reject invalid login body | 400 | 2/2 |
| Access without authentication | 401 | 3/3 |
| Session validation without a cookie | 401 | 2/2 |
| Reject a forged session cookie | 401 | 2/2 |
| Reject the retired shared organizer key | 401 | 2/2 |
| Failed sign-in attempt 1 | 401 | 1/1 |
| Failed sign-in attempt 2 | 401 | 1/1 |
| Failed sign-in attempt 3 | 401 | 1/1 |
| Failed sign-in attempt 4 | 401 | 1/1 |
| Failed sign-in attempt 5 | 401 | 1/1 |
| Sixth attempt is rate limited | 429 | 3/3 |
| Rate limit does not affect other accounts | 200 | 1/1 |
| Log out | 204 | 2/2 |
| Session is rejected after logout | 401 | 1/1 |
| Logged out session cannot reach organizer data | 401 | 1/1 |
| Log out without a session | 204 | 1/1 |
| Sign in again | 200 | 1/1 |

### 04 Events

Runs against the temporary in-memory storage adapter.

| Request | Status | Tests |
| ------- | ------ | ----- |
| Create event | 201 | 6/6 |
| Reject invalid event data | 400 | 2/2 |
| Create event without a session | 401 | 1/1 |
| List own events | 200 | 2/2 |
| View own event | 200 | 2/2 |
| Public event preview | 200 | 2/2 |
| Event code ignores case, spaces and the hyphen | 200 | 2/2 |
| Malformed event code | 404 | 2/2 |
| Rename event keeps its code | 200 | 3/3 |
| Reject changing the event code | 400 | 2/2 |
| Reject an invalid rename | 400 | 2/2 |
| Preview shows the new name under the same code | 200 | 2/2 |
| Second organizer creates their own event | 201 | 1/1 |

### 05 Participants

Runs against the temporary in-memory storage adapter.

| Request | Status | Tests |
| ------- | ------ | ----- |
| Register participant successfully | 201 | 7/7 |
| Reject registration with missing fields | 400 | 3/3 |
| Reject registration with invalid email | 400 | 2/2 |
| Reject server owned fields | 400 | 2/2 |
| Reject duplicate email in the same event | 409 | 2/2 |
| Same email may join another event with a loosely typed code | 201 | 2/2 |
| Reject unknown event code | 404 | 3/3 |
| Retrieve own participant | 200 | 2/2 |
| Retrieve own profile via me | 200 | 2/2 |
| Update participant | 200 | 2/2 |
| Reject invalid update | 400 | 2/2 |
| Participants cannot switch events | 400 | 2/2 |
| Register temporary participant | 201 | 1/1 |
| Reject update to a taken email | 409 | 2/2 |
| Delete participant | 204 | 1/1 |
| Deleted participant token is rejected | 401 | 2/2 |
| Sign in with email and personal code | 200 | 3/3 |
| New session reaches the participant data | 200 | 2/2 |
| Reject a wrong personal code | 401 | 3/3 |
| Reject the right code with another email | 401 | 2/2 |
| An event code is not a personal code | 401 | 2/2 |
| A personal code is not a bearer token | 401 | 2/2 |
| Reject an invalid sign-in body | 400 | 2/2 |
| Sign out ends only that session | 204 | 1/1 |
| Signed-out session is rejected | 401 | 2/2 |
| Other sessions stay signed in | 200 | 1/1 |

### 06 Randomization

Runs against the temporary in-memory storage adapter.

| Request | Status | Tests |
| ------- | ------ | ----- |
| Organizer checks registration count | 200 | 3/3 |
| Reject randomization with insufficient participants | 422 | 3/3 |
| No assignment before randomization | 404 | 1/1 |
| Register Ben | 201 | 1/1 |
| Register Cara | 201 | 1/1 |
| Register Dan | 201 | 1/1 |
| Randomize assignments successfully | 201 | 3/3 |
| Verify no self assignment | 200 | 2/2 |
| Verify no duplicate recipients | 200 | 1/1 |
| Verify every participant receives exactly one giver | 200 | 1/1 |
| Prevent rerandomization | 409 | 2/2 |
| Assignments unchanged after rerandomization attempt | 200 | 1/1 |
| Registration closed while finalized | 409 | 2/2 |
| Event preview shows registration closed | 200 | 2/2 |
| Other events stay open | 200 | 2/2 |
| Withdrawal blocked while finalized | 409 | 2/2 |
| Participant views own assignment | 200 | 3/3 |
| Reset assignments successfully | 200 | 2/2 |
| Assignment gone after reset | 404 | 1/1 |
| Reject reset without assignments | 409 | 2/2 |
| Randomize again after reset | 201 | 2/2 |

### 07 Security and ownership

Runs against the temporary in-memory storage adapter.

| Request | Status | Tests |
| ------- | ------ | ----- |
| Organizer endpoint without a session | 401 | 3/3 |
| Participant token cannot list participants | 401 | 2/2 |
| Participant cannot trigger randomization | 401 | 1/1 |
| Participant cannot reset assignments | 401 | 1/1 |
| Draw survives unauthorized reset attempts | 200 | 1/1 |
| Organizer path variants are also protected | 401 | 2/2 |
| Other organizer cannot view the event | 404 | 3/3 |
| Other organizer cannot list its participants | 404 | 3/3 |
| Other organizer cannot view a participant or wishlist | 404 | 3/3 |
| Other organizer cannot view secret assignments | 404 | 3/3 |
| Other organizer cannot run the draw | 404 | 2/2 |
| Other organizer cannot reset the draw | 404 | 2/2 |
| Other organizer cannot delete the event | 404 | 2/2 |
| Event is untouched after foreign attempts | 200 | 2/2 |
| Organizers only list their own events | 200 | 2/2 |
| Participants of another event are not reachable | 404 | 2/2 |
| Cross-site requests are rejected | 403 | 2/2 |
| Assignment without token | 401 | 2/2 |
| Assignment with invalid token | 401 | 1/1 |
| Participant cannot view another participant's assignment | 403 | 3/3 |
| Participant cannot view another participant's profile | 403 | 1/1 |
| Participant cannot update another participant | 403 | 1/1 |
| Participant cannot delete another participant | 403 | 1/1 |
| Other participant's data is unchanged | 200 | 1/1 |
| No public participant listing | 404 | 2/2 |
| No public assignment listing | 404 | 2/2 |
| No public event listing | 404 | 2/2 |
| Reject non JSON request body | 415 | 2/2 |
| Other organizer cannot rename the event | 404 | 2/2 |
| Event name and code unchanged after the foreign rename | 200 | 2/2 |
| An event code is not an organizer credential | 401 | 2/2 |
| An event code cannot be used as a password | 401 | 2/2 |
| A personal code cannot sign in an organizer | 401 | 2/2 |
| An organizer session is not a participant credential | 401 | 2/2 |

### 08 Cleanup

Removes the events this run created. Organizer accounts stay in memory until the server restarts (no account deletion yet).

| Request | Status | Tests |
| ------- | ------ | ----- |
| Delete event | 204 | 1/1 |
| Deleted event is gone | 404 | 2/2 |
| Deleted event's participant tokens stop working | 401 | 1/1 |
| Delete second organizer event | 204 | 1/1 |
| Log out first organizer | 204 | 1/1 |
| Log out second organizer | 204 | 1/1 |
| Organizer accounts remain until restart | 200 | 1/1 |
| Final log out | 204 | 1/1 |

## Manual checks

| Scenario | Server | Observed response |
| -------- | ------ | ----------------- |
| Start-up | production | Logs `[monita] Using TEMPORARY in-memory storage (development only)...` |
| Organizer registration | production | `Set-Cookie: monita_organizer_session=...; Max-Age=28799; Path=/; Expires=...; HttpOnly; Secure; SameSite=Lax` |
| Organizer registration | dev | Same cookie without `Secure` (plain http://localhost) |
| Old shared key from `.env` sent as `Authorization: Bearer` | dev | 401 |
| `POST /api/auth/organizer/logout` with `Origin: https://evil.example` | dev | 403 `Cross-site requests are not allowed` |
| Organizer account after editing server code | dev | Gone (dev-server reload clears the in-memory storage, as documented) |
| Second organizer requests another organizer's event, participants, draw, reset, delete | dev | 404 for every one; the owner still gets 200 |
| 31 unknown codes (`SNOW-0001` ... `SNOW-0031`) from one address | dev | 30 x 404, then 429 with `Retry-After` |
| New event, participant joins with ` polar 8491 `, organizer renames the event | dev | Code stays `POLAR-8491`, participant count 1, participant sees the new name; `PATCH {"joinCode": ...}` is 400 |
| Register into `WREATH-3355`, then sign in with ` chime 3591 ` (the personal code) | dev | 200 with a new session token; wrong email 401, event code as personal code 401, personal code as bearer 401 |
| Registration success page in a browser with clipboard permission | dev | Code masked, Show reveals `DOVE-7365`, Hide masks again; Copy code puts exactly the code on the clipboard; the downloaded `monita-personal-access-code.txt` names the code, email and event |
