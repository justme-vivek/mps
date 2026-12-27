# DECISIONS.md — technical decisions and iteration log

Format: date — decision — reason — alternatives. Newest at the bottom.

- 2026-11 — Build on Expo (one codebase for Android, iOS and web) with the existing Express/MongoDB/ImageKit backend — features and names were already designed; owner wanted functionality first — separate web app (rejected: double the work).
- 2026-11 — Adopt the "Diary" design (ruled paper, red margin line, highlighter "New", Young Serif + Atkinson Hyperlegible) — owner chose option 1 of three; readable and distinctive — "Houses" and "Crest" directions (not chosen).
- 2026-11-05 — Allow improvements inside the architecture (reusable components, loading states, slow/no network handling) — owner request — keeping the code as it was.
- 2026-11 — Offline-first React Query with persisted public cache, retry/backoff, shimmer skeletons, `DataBoundary`/`ErrorState` — slow or missing internet must still show pages — plain spinners.
- 2026-11 — Backward-compatible pagination (`?page&limit`, cap 50, `X-Total-Count`) plus gzip — keeps old clients working — breaking list response shape.
- 2026-12-16 — Browser-test the web build first; fixed back navigation (`backBehavior="history"`), nested interactive controls, label mismatches, tablist misuse, stale offline banner text — found by Playwright and axe — leaving as is.
- 2026-12-16 — Upgrade to Expo SDK 58 to match the owner's Expo Go — SDK 54 was incompatible — staying on 54 and downgrading Expo Go (not possible on a phone).
- 2026-12-16 — Import drawer components from `expo-router/drawer`; drop `@react-navigation/drawer` — standalone package broke the web build on SDK 58 — pinning an older package.
- 2026-12-16 — Git policy: everything on `fix/web-test-findings`, no per-edit branches, no merge/PR to `main` without being asked — owner instruction — feature branches per change.
- 2026-12-16 — Native date/time pickers (`DateTimeField`), event time is optional, date-only stored as UTC midnight — no typed dates; avoids time-zone day shifts — storing local noon (rejected: ambiguous with real times).
- 2026-12-16 — Admin forms become keyboard-safe scrolling sheets/dialogs with pinned Save; shared `AuthLayout` for login and password screens — forms were cramped on small and short screens.
- 2026-12-27 — Remove the photo-library permission request; send real Blobs on web; 120 s upload timeout — Expo Go on Android refused the permission and silently blocked uploads (Expo docs: no permission needed to launch the image library) — keeping the request.
- 2026-12-27 — `asyncRoutes.default = false` — lazy dev bundling made each screen bundle on first open in Expo Go — keeping lazy routes (slower dev navigation).
- 2026-12-27 — Adopt a trimmed engineering plan (`docs/ENGINEERING_PLAN.md`) from the ChatGPT blueprint: no Sentry, OpenTelemetry, FlashList, Maestro, Redux or TypeScript without approval — owner wants the same tools and design — adopting the full blueprint.
- 2026-12-27 — Scaffold with project-init (AGENTS/MEMORY/DECISIONS/WORKFLOWS/references, CI) and migrate CLAUDE.md into it; CLAUDE.md stays as a thin pointer that imports them — Claude Code reads CLAUDE.md automatically, so deleting it would lose the rules — keeping the rules duplicated in CLAUDE.md.
