# MEMORY.md — what to know about MPS

## Purpose
School dashboard for Modern Public School: a mobile app (Expo, also runs on web) and an admin dashboard on one backend. Owner: Vivek.

## Architecture (migrated from the old CLAUDE.md, structure refreshed)
- `backend/` — Express 5 API: auth, content CRUD, media, downloads, favourites, settings. MongoDB (Mongoose 9), ImageKit for files, JWT, SMTP for OTP (required: codes are only ever sent by email).
- `mobile/` — Expo SDK 58 app (React Native 0.88, React 19.3, expo-router 58, NativeWind 4). ONE login screen; the role always comes from the server.
- `docs/ENGINEERING_PLAN.md` — phased improvement plan (audited gaps).

### Roles
- **Guest** — browse only.
- **user** — browse, favourites, PDF download, share.
- **admin** — Admin Dashboard (content and media management). Created only by `npm run seed:admin`.

### Folder structure
```
mobile/
  app/                 expo-router routes: login, (user)/ tabs, admin/ drawer, password flows
  src/components/ui/        primitives (Text, Button, Input, Card, Badge, Skeleton, DateTimeField, AuthLayout...)
  src/components/common/    cards, DiaryRow, DiaryTabBar, favourite/share
  src/components/admin/     FormModal, Field/FormRow/SwitchRow, pickers, AdminList, EntityCard
  src/components/feedback/  skeletons, DataBoundary, ErrorState, NetworkBanner, TopProgress
  src/features/             auth, banners, notices, events, gallery, faculty, downloads, favorites, media, content, settings
  src/hooks/  src/services/ (api, network, queryClient)  src/utils/ (format, ik, pickers, pdf, share)  src/theme/  src/config/
backend/
  config/ controllers/ middleware/ (auth, upload) models/ routes/ scripts/seedAdmin.js utils/ (paginate, media, imageValidation) server.js
```

## Key behaviours
- **Resilience:** network store (online/slow), offline-first React Query with 24 h persisted public cache, writes fail fast offline, retry with backoff, skeletons, `DataBoundary`/`ErrorState`.
- **Pagination:** `?page&limit` (limit max 50), total in `X-Total-Count`. Without `limit` a list returns the first 50 rows; every list route uses `findPaged`.
- **Dates:** pickers only. Date-only values are stored as UTC midnight; values with a time are real instants. `format.js` handles both.
- **Uploads:** multer memory storage, extension + magic bytes, then ImageKit. Web sends a real Blob; native sends `{uri,name,type}`. 120 s upload timeout.
- **Responsive:** breakpoints compact <768, medium >=768, wide >=1024 (`useBreakpoint`). Admin forms are a sheet on phones and a dialog on larger screens.

## Key commands
See `WORKFLOWS.md`.

## Gotchas learned the hard way
- Expo Go on a phone cannot reach `localhost`: set `EXPO_PUBLIC_API_URL=http://<PC-LAN-IP>:5000/api` in `mobile/.env`, restart with `npx expo start -c`, same Wi-Fi.
- Browser builds need the origin in backend `CORS_ORIGINS` (e.g. `http://localhost:8081`).
- Expo Go (Android) refuses a full photo-library permission request; the system picker needs none, so `pickImage` must not ask.
- With expo-router 58 import drawer pieces from `expo-router/drawer`; the standalone `@react-navigation/drawer` breaks the web build.
- The custom tab bar must tolerate a missing `navigation` prop (falls back to `descriptors` / router).
- `app.json` `asyncRoutes.default` is `false`; `"development"` made Expo Go bundle each screen on first open.
- Install mobile dependencies with `npm install --legacy-peer-deps` (the lockfile was generated that way).
- `SEED_RESET_PASSWORD=true` is needed to change an existing admin's password; pass it for a single command instead of editing `.env`.
- In a sandbox without network: no MongoDB, no api.expo.dev; use the mock API in the test harness.

## Owner preferences
- No separate branch per edit; no PR or merge to `main` unless asked.
- Keep the Diary design and the current stack and tools; new tools need approval.
- Wants forms and screens responsive from phones to laptops, native pickers, fast loading, graceful slow/no network.

## Security reminders
Credentials were pasted into chat early on: rotate the Atlas user password, JWT secret, ImageKit private key and SMTP app password, and set Atlas AI client access to Disabled. The app is not yet deployed and was not tested on a physical phone beyond the owner's Expo Go checks.

## Skills and MCP audit (recorded 2026-12-27)
- **Ponytail:** available as an account skill (smallest complete change; each reply ends with what was skipped and the risk). **RTK (Rust Token Killer) v1.4.0:** installed on the owner's PC. The owner uses Claude desktop and the VS Code bridge (not Claude Code), so the auto-hook does not apply: prefix commands sent to the PC with `rtk` (for example `rtk git pull`). Check with `rtk gain`.
- **Project-relevant skills:** frontend-design (only if the design is deliberately changed), docs (plans/guides), skill-creator (if the engineering standard becomes a skill), project-init (this scaffold).
- **Relevant MCP servers:** MongoDB Atlas (database checks; keep scoped to the MPS cluster, read-only use preferred), the VS Code bridge (local files and git), memory (project subtree only).
- **Not relevant to MPS:** Canva, charts/widgets, claude-artifacts publishing, browser/computer control. They are account-level connectors; disable them for this project if you want a smaller tool list.
- **GitHub skills:** none installed under `skills/` yet.

## Quality tooling (added 2026-12-28)
- ESLint 9 + `eslint-config-expo` in `mobile/` (`npm run lint`); three React-compiler rules are off in `eslint.config.js`.
- Backend `npm test` (node:test) in `backend/tests`, including MongoDB tests that run in CI only (`MONGO_TEST_URI`, local servers only); browser suites in `e2e/web`.
- Prettier (`npm run format:check`). `typescript` is a mobile devDependency only because the lint config loads it; app code stays JavaScript.
- CI results can be read with `gh run list -R justme-vivek/mps`; check them after every push.
- Accepted risk: mobile `npm audit` high findings come from `react-native-svg` -> `css-select` -> `domutils`; no safe fix (`--force` breaks). Build/SVG-parse only, no user SVG.

## Related files
`AGENTS.md` rules · `DECISIONS.md` choices · `WORKFLOWS.md` commands · `references/` library notes · `docs/ENGINEERING_PLAN.md` plan · `docs/ARCHITECTURE.md` · `docs/API.md` (generated: `node backend/scripts/apiDoc.js`) · `docs/TESTING.md` · `docs/DEPLOYMENT.md` · `docs/PERFORMANCE.md` · `backend/README.md` API details.
