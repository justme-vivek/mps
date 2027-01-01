# MPS engineering plan

Source: the "MPS Engineering Standard" blueprint, reduced to what fits this project.
Rules: same design (Diary), same stack (Expo SDK 58, Express 5, MongoDB, ImageKit, React Query, Axios, NativeWind, RHF + Zod, JS only), no new frameworks.
Everything lands on `fix/web-test-findings`, in small phases, each verified before the next starts.

## 1. Where the project already stands (audited against the repo)

| Blueprint item | Status | Notes |
|---|---|---|
| Cache-first + background refresh | Done | persisted React Query cache, offline-first, 24 h gcTime |
| Shape-matched skeletons, per-section errors | Done | `feedback/skeletons`, `DataBoundary`, `ErrorState` |
| Offline / slow / recovering states | Mostly | banner + slow hint exist; confirm refetch on reconnect |
| Retries with backoff, no retry on 4xx | Done | `queryClient.js` |
| Pagination + infinite lists | Partial | `?page&limit` works, but **no `limit` returns the full list** |
| Gzip, helmet, rate limits, CORS allowlist | Done | `server.js` |
| Role-guarded writes, role re-read per request | Done | `protect` + `adminOnly` |
| Upload validation (extension + magic bytes) | Done | verified live against ImageKit |
| ImageKit transforms | Partial | `ik()` used in 8 places; not every list image is a thumbnail |
| Request cancellation | Missing | React Query passes `signal`; Axios calls ignore it |
| Debounced search | Missing | no search UI yet, add with the first search box |
| Prefetching | Missing | |
| Clear private cache on logout | **Missing** | `clearSession()` clears tokens only |
| DB indexes / `.lean()` / projections | Weak | 3 indexes in total, `.lean()` only in favourites |
| Health/readiness, request IDs, graceful shutdown | Missing | |
| Duplicate-submit protection | Partial | buttons show loading, no idempotency on creates |
| Upload progress | Missing | |
| Reduced-motion for shimmer | Missing | |
| Automated tests, CI | **Missing** | my browser tests live outside the repo |
| Docs folder | Missing | |

Not adopted (new tools, need your OK first): Sentry, OpenTelemetry, FlashList, Maestro, Redux, TypeScript, Firebase.

## 2. Phases

### Phase 1: correctness and safety (do first, small)
_Status 2026-12-28: all four items done except field projections (skipped, lists return full rows). Item 2 uses a default of 50, not 20 (see DECISIONS.md)._
1. Logout and account switch: `queryClient.clear()` and wipe the persisted cache key, so no private data (favourites, downloads, admin lists) survives. Files: `AuthContext.jsx`, `queryClient.js`.
2. Make every list endpoint bounded: no `limit` means default 20 (max 50), always send `X-Total-Count`. Update the few callers that rely on the full array. File: `backend/utils/paginate.js`.
3. Backend reads: `.lean()` on read-only queries, field projections on list endpoints, indexes on the real sort and filter fields (`createdAt`, `status`, `date`, `isPinned`, `type`).
4. `GET /health` and `GET /ready` (DB connected), request-ID middleware (`x-request-id` in logs and error bodies), graceful shutdown on SIGTERM, server request timeout.
Done when: tests in Phase 5 cover each item; no list endpoint can return more than 50 rows.

### Phase 2: data layer standard
1. One freshness table per feature (notices 1 min, events 5 min, faculty/content/settings 30 min, gallery 5 min) in a single `src/features/queryPolicy.js`, used by every hook.
2. Cancellation: pass React Query's `signal` into Axios in each service function.
3. Parallel Home (already independent queries; verify none are chained), prefetch notice/event detail on row press-in and the next page when 70% scrolled.
4. Search (when added): 300 ms debounce, cancel previous request, ignore stale responses.
5. Mutations: disable the submit while pending and send an idempotency key on create endpoints; backend ignores a repeated key for 60 s.
_Status 2026-12-28: items 1 and 2 done (`mobile/src/features/queryPolicy.js`, abort `signal` passed to Axios in every read). Item 5 client half done (double-tap guard in `FormModal`, test `e2e/web/t8_doubletap.js`); server-side idempotency keys skipped. Items 3 and 4 open (prefetch, search)._
Done when: switching quickly between lists never shows older data; double-tapping Save creates one record.

### Phase 3: media
_Update 2026-12-31: item 4 done. Downloads store `fileSize` (shown on the card), the download button/card shows live progress ("42% of 1.2 MB") on phones, and on the web the PDF opens in a new tab (the app-cache download API does not exist in browsers; this was silently failing before)._
_Status 2026-12-31: items 1 and 3 verified (every image goes through `ik()` thumbnails and `expo-image`; every delete/replace path removes the ImageKit file), `f-auto` added to `ik()`, item 5 done in the global top bar (`services/uploadProgress.js`). Item 2 mostly present (`recyclingKey`, fixed sizes); `cachePolicy` left at the expo-image default `disk`. Item 4 (PDF size and progress) open._
1. Every list/card image uses an ImageKit thumbnail (`w-400,q-70,f-auto`), detail uses `w-1000`, full size only in the viewer.
2. `expo-image`: `cachePolicy="memory-disk"`, placeholder colour, fixed aspect ratios (no layout shift), `recyclingKey` in lists.
3. Deleting a notice/event/gallery item or media asset removes its ImageKit file (check each controller; media controller already does).
4. PDFs keep the current preview/download flow; show size and progress.
5. Upload progress bar in `ImagePickerField` and the Media library (Axios `onUploadProgress`).

### Phase 4: UI system and resilience polish
_Status 2026-12-31: all four items done or verified. Skeleton audit found nothing missing (faculty is admin-only and already has one; profile reads the signed-in user from memory). Reduced motion done (`useReducedMotion`, test `e2e/web/t9_reducedmotion.js`). The "Back online" banner and refetch on reconnect already existed._
1. Audit before adding: add only the missing skeletons (avatar/profile for faculty and account).
2. Respect reduced motion: shimmer becomes a static tone.
3. Confirm "recovering" state: on reconnect, refetch stale active queries and show a short "Back online" toast.
4. Same Diary look; no visual redesign.

### Phase 5: tests and CI (no new framework)
_Status 2026-12-31: items 1 to 3 done. 34 backend tests: database-free ones plus MongoDB integration tests (`backend/tests/db.test.js`: health, login, roles, paging, settings, OTP concurrency) that run in CI against a MongoDB service container and skip locally unless `MONGO_TEST_URI` points at a local server. Item 4 (Jest for the mobile app) not approved._
1. `backend/tests/`: Node's built-in test runner (`node --test`) against a test MongoDB: auth, role guards on every write route, pagination limits, upload validation, OTP single use, health.
2. `e2e/web/`: move my Playwright suites (guest, admin, responsive, forms, offline, accessibility) and the mock API into the repo, with a README.
3. `.github/workflows/ci.yml`: install, backend tests, `expo export` for web and Android, Playwright run. Triggers on pushes to `fix/web-test-findings` and on pull requests, never deploys.
4. Mobile unit tests (Jest) only if you approve the dev dependency.

### Phase 6: security review
_Status 2026-12-31 (code review, no live database): fixed OTP atomic consume/attempt limit, mass assignment in settings and content, CORS closed by default in production, rate limit on media/downloads/favorites, error messages without internals. Checked and fine: file validation on all 13 upload routes, auth bodies validated with zod, no tokens in logs. Dev-OTP mode removed on 2026-12-31 (codes only by email). Open: Atlas backup note, credential rotation (owner)._
OTP atomic consumption (verify and test), mass-assignment on every controller (allow-listed fields), file-type checks on all routes that take files, CORS and rate-limit settings per environment, log hygiene (no tokens or OTPs in logs), secrets only in `.env`, backup and restore note for Atlas.

### Phase 7: measurement
_Status 2027-01-01: done as far as a sandbox allows. Results in `docs/PERFORMANCE.md`. Still needs a real phone (scroll smoothness, real first content) and Atlas latency._
Reuse the existing web performance script and record: first content, API p50/p95 from server logs (request-ID middleware logs duration), bundle size per route. Budgets are targets until measured on a real phone: first content under 2 s on a typical connection, list API p95 under 500 ms, scroll without visible jank on a mid-range Android.

### Phase 8: documentation
_Status 2027-01-01: done. `docs/API.md` is generated from the routes and a test fails when it is stale; `ARCHITECTURE.md`, `TESTING.md`, `DEPLOYMENT.md`, `PERFORMANCE.md` written from the code as it is._
`docs/ARCHITECTURE.md`, `API.md`, `TESTING.md`, `DEPLOYMENT.md` generated from the real code, so they stay accurate.

## 3. Suggested order
Phase 1 → 2 → 5 (tests protect the rest) → 3 → 4 → 6 → 7 → 8. Phases 1, 2 and 5 are the foundation.

## 4. Per-phase working rules
Inspect the code first, change in small steps, run the browser and API tests, then report files changed, tests run, failures, and risks left. No performance claim without a measurement.
