# Part 1 test results

Run on 2026-11-22 with Node.js 26.12.1, Nuxt 3.21.11 (Nitro 2.13.6) and Bruno CLI 4.3.0, on Windows 10.

| Suite                                  | Command                 | Result                          |
| -------------------------------------- | ----------------------- | ------------------------------- |
| Unit tests (assignment algorithm)      | `npm run test:unit`     | **8 / 8 passed**                |
| Bruno API collection (dev server)      | `npm run test:api`      | **56 / 56 requests, 77 / 77 tests passed** |
| Bruno API collection, re-run on the same server | `npm run test:api` | **56 / 56 requests, 77 / 77 tests passed** |
| Bruno API collection (production build) | `npm run build`, `node .output/server/index.mjs`, then `npm run test:api -- --env-var baseUrl=http://localhost:3001` | **56 / 56 requests, 77 / 77 tests passed** |

## Unit tests (`tests/derangement.test.js`)

| Test                                                         | Result |
| ------------------------------------------------------------ | ------ |
| Satisfies every invariant for group sizes 2–50 (200 runs each) | pass |
| Never assigns anyone to themselves (5000 runs, n = 3)        | pass   |
| Every participant has exactly one recipient and one giver    | pass   |
| Uniform over all 9 derangements of 4 participants (45,000 runs, within ±10%) | pass |
| Falls back to a valid single cycle when attempts run out     | pass   |
| Rejects fewer than two participants and duplicate ids        | pass   |
| Sattolo's algorithm never leaves an element in place         | pass   |
| Invariant checker reports self-assignment and duplicate recipients | pass |

## Bruno collection (`bruno/`)

These are the actual response statuses from `bruno/results/latest.json`.

### 01 Health

| Request      | Status | Tests |
| ------------ | ------ | ----- |
| Health check | 200    | 2/2   |

### 02 Participants

| Request                                   | Status | Tests |
| ----------------------------------------- | ------ | ----- |
| Register participant successfully         | 201    | 4/4   |
| Reject registration with missing fields   | 400    | 3/3   |
| Reject registration with invalid email    | 400    | 1/1   |
| Reject server owned fields (`id`, `tokenHash`) | 400 | 1/1  |
| Reject duplicate email (different case)   | 409    | 1/1   |
| Retrieve own participant                  | 200    | 2/2   |
| Retrieve own profile via `me`             | 200    | 1/1   |
| Update participant                        | 200    | 3/3   |
| Reject invalid update                     | 400    | 1/1   |
| Register temporary participant            | 201    | 1/1   |
| Reject update to a taken email            | 409    | 1/1   |
| Delete participant                        | 204    | 1/1   |
| Deleted participant token is rejected     | 401    | 1/1   |

### 03 Randomization

| Request                                              | Status | Tests |
| ---------------------------------------------------- | ------ | ----- |
| Organizer checks registration count                  | 200    | 2/2   |
| Reject randomization with insufficient participants  | 422    | 2/2   |
| No assignment before randomization                   | 404    | 1/1   |
| Register Ben / Cara / Dan                            | 201    | 3/3   |
| Randomize assignments successfully                   | 201    | 3/3   |
| Verify no self assignment                            | 200    | 2/2   |
| Verify no duplicate recipients                       | 200    | 2/2   |
| Verify every participant receives exactly one giver  | 200    | 2/2   |
| Prevent rerandomization                              | 409    | 1/1   |
| Assignments unchanged after rerandomization attempt  | 200    | 1/1   |
| Registration closed while finalized                  | 409    | 1/1   |
| Withdrawal blocked while finalized                   | 409    | 1/1   |
| Participant views own assignment                     | 200    | 3/3   |
| Reset assignments successfully                       | 200    | 1/1   |
| Assignment gone after reset                          | 404    | 1/1   |
| Reject reset without assignments                     | 409    | 1/1   |
| Randomize again after reset                          | 201    | 2/2   |

### 04 Security

| Request                                                   | Status | Tests |
| --------------------------------------------------------- | ------ | ----- |
| Organizer endpoint without credentials                    | 401    | 2/2   |
| Organizer endpoint with wrong key                         | 401    | 1/1   |
| Participant token cannot list participants                | 401    | 1/1   |
| Participant cannot trigger randomization                  | 401    | 1/1   |
| Participant cannot reset assignments                      | 401    | 1/1   |
| Draw survives unauthorized reset attempt                  | 200    | 1/1   |
| Organizer path variants (`/API//Organizer/...`) are protected | 401 | 1/1  |
| Assignment without token                                  | 401    | 1/1   |
| Assignment with invalid token                             | 401    | 1/1   |
| Participant cannot view another participant's assignment  | 403    | 2/2   |
| Participant cannot view another participant's profile     | 403    | 1/1   |
| Participant cannot update another participant             | 403    | 1/1   |
| Participant cannot delete another participant             | 403    | 1/1   |
| Other participant's data is unchanged                     | 200    | 1/1   |
| No public participant listing                             | 404    | 1/1   |
| No public assignment listing                              | 404    | 1/1   |
| Reject non JSON request body                              | 415    | 1/1   |

### 05 Cleanup

| Request                              | Status | Tests |
| ------------------------------------ | ------ | ----- |
| Reset assignments                    | 200    | 1/1   |
| Delete Ana / Ben / Cara / Dan        | 204    | 4/4   |
| Registration count is back to zero   | 200    | 1/1   |

## Manual checks with curl

| Scenario                                          | Server     | Observed response |
| ------------------------------------------------- | ---------- | ----------------- |
| `NUXT_ORGANIZER_API_KEY` unset, organizer request | production | 503 `SERVICE_UNAVAILABLE`, which fails closed |
| `NUXT_ORGANIZER_API_KEY=short-key`, used as the bearer | production | 503 (keys under 32 characters are refused) |
| `NUXT_MIN_PARTICIPANTS=1`                         | production | `minimumRequired: 3` (clamped) |
| Malformed JSON body                               | production | 400 `Invalid JSON body`, no stack trace |
| 20 KB request body                                | dev        | 413 `PAYLOAD_TOO_LARGE` |
| `/api/%6Frganizer/...` without a key              | dev        | 401 |
| Unknown `/api/*` route                            | dev        | JSON 404 (does not fall through to the page renderer) |
