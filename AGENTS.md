# AGENTS.md — engineering rules for MPS

Binding for every human and AI contributor. Facts about the project live in `MEMORY.md`, choices and their reasons in `DECISIONS.md`, commands in `WORKFLOWS.md`, library notes in `references/`.

## 1. Hard rules (migrated unchanged from the old CLAUDE.md, SDK number corrected)

**Stack:** React Native (Expo SDK 58) mobile app; Node.js + Express 5 + MongoDB (Mongoose 9) + ImageKit backend. JavaScript only.

**Never use**
- TypeScript / TSX
- Firebase
- Any media type other than images (jpg, jpeg, png, gif, webp) and PDF
- localStorage (use expo-secure-store for tokens, async-storage for prefs and the public query cache)

**Always use**
- JSX, function components, hooks
- expo-router (file-based routing)
- NativeWind (Tailwind classes in React Native)
- @tanstack/react-query for server state
- react-hook-form + zod for form validation

**Architecture rules**
- Components stay under 300 lines; compose, never duplicate.
- Reads are public (guest browsing); EVERY write route is `protect` + `adminOnly`.
- Role is re-read from the database on every authenticated request; the client never decides the role.
- ONE login screen for every account type. Admin accounts are created only by `npm run seed:admin` (dev time); no endpoint creates or escalates to admin.
- All uploads are validated by extension AND magic bytes before ImageKit.
- Tokens live only in expo-secure-store; a 401 clears the session.
- API base URL comes from `EXPO_PUBLIC_API_URL` in `mobile/.env`.
- All secrets live in git-ignored `.env` files (`backend/.env`, `mobile/.env`); never commit them, never print them in logs or chat.
- Do not change this architecture unless the owner explicitly asks. Improvements inside it (resilience, pagination, forms, pickers) are allowed.

## 2. Git rules (owner's instruction)
- Work only on `fix/web-test-findings`. Do not create a branch per edit.
- Never open a pull request or merge into `main` unless the owner asks.
- Commit trailers: `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>` and the `Claude-Session:` line.
- Never commit `.env` files, tokens, or database dumps.

## 3. Code standards
- **Structure:** feature code in `mobile/src/features/<domain>` (service + hooks); primitives in `components/ui`, shared cards in `components/common`, admin pieces in `components/admin`; screens only compose and handle interaction.
- **Naming:** components `PascalCase.jsx`, hooks `useThing.js`, services `thingService.js`, constants `UPPER_SNAKE`.
- **Server state:** one query-key set per feature, freshness set deliberately, mutations invalidate by key, no fetching in components with `useEffect`.
- **Forms:** react-hook-form + zod; dates and times use `DateTimeField` (never typed); date-only values go through `fromPickerState` / `toPickerState`.
- **Loading and errors:** use `DataBoundary` with a shape-matched skeleton and `ErrorState` with retry; keep old data visible during refetch.
- **Images:** render through `ik()` thumbnails and `expo-image`; never load originals in lists.
- **Backend:** thin controllers, async handlers, cap list sizes (`findPaged`, max 50), never trust request bodies (allow-list fields), consistent error messages without internals.
- **Design:** the "Diary" design (tokens in `mobile/src/theme/tokens.js`, Young Serif + Atkinson Hyperlegible). Do not restyle without the owner asking.
- **Security (OWASP):** server-side authorization, input validation, rate limits, helmet, CORS allow-list, no secrets in logs, file validation, rotate any credential that was ever pasted into chat.
- **Accessibility:** every control has an accessible name that matches its visible text, tap targets at least 44 px, no nested interactive elements, visible focus, reduced-motion respected, contrast AA.
- **SOLID in practice:** one reason to change per module, small hooks/services, UI depends on hooks not on Axios.

## 4. Quality gates
| Gate | State | How |
|---|---|---|
| Secrets not tracked | Automated (CI) | CI fails if any `.env` is tracked |
| Backend syntax | Automated (CI) | `node --check` on all backend files |
| Mobile build (web + Android bundles) | Automated (CI) | `npx expo export` |
| Dependency security | Automated (CI, non-blocking) | `npm audit --audit-level=high` |
| Browser tests (guest, admin, responsive, forms, offline, a11y, upload) | In repo, run locally (mock API) | `e2e/web/README.md` |
| Backend tests | Automated (CI) | `cd backend && npm test` (node:test) |
| Lint | Automated (CI) | `cd mobile && npm run lint` (ESLint 9 + eslint-config-expo) |
| Formatting | Automated (CI) | `cd mobile && npm run format:check` (Prettier, covers mobile and backend; `npm run format` fixes) |
| Type check | Not applicable | JavaScript-only by rule |

## 5. Agent roles (run in this order; each hands off in writing)
1. **Design** — input: request + `mobile/src/theme/tokens.js` + existing screens. Output: a short UI note (states, breakpoints, a11y). Handoff: Architecture gets the note; no new visual language.
2. **Architecture** — input: design note + `MEMORY.md` + `DECISIONS.md`. Output: which files change, data flow, API changes, risks; adds a `DECISIONS.md` entry for anything non-obvious. Handoff: Development gets a file list and acceptance checks.
3. **Development** — input: the plan. Output: small commits on `fix/web-test-findings`, following section 3. Handoff: QA gets the commit range and what to check.
4. **QA** — input: commits + acceptance checks. Output: test results across the gate table and the 11 test resolutions (360x640 to 1920x1080), plus a bug list. Handoff: failures go back to Development; green goes to Deployment.
5. **Deployment** — input: green QA. Output: release notes, env checklist, rollback note. Handoff: owner approves before anything is published; no deploy without explicit approval.

## 6. Before you change anything
Read `MEMORY.md` and the file you will edit. After the change run the relevant gates and report files changed, tests run, failures, and risks left. Do not claim performance wins without a measurement.
