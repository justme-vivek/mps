# Testing

Run everything the CI runs, plus the browser suites CI does not.

| What | Command | Where it runs |
|---|---|---|
| Format | `cd mobile && npm run format:check` | CI, local |
| Lint | `cd mobile && npm run lint` | CI, local |
| Backend tests | `cd backend && npm test` | CI (with MongoDB), local (database tests skip) |
| Mobile build | `cd mobile && npx expo export --platform web` and `--platform android` | CI, local |
| Browser suites | see `e2e/web/README.md` | local only (mock API) |
| API latency snapshot | `cd backend && MONGO_TEST_URI=mongodb://localhost:27017/mps_bench npm run bench` | CI (non-blocking), local with a local MongoDB |

## Backend tests (`backend/tests`)
- Without a database: upload validation, pagination, route guards on every write route, OTP logic, settings/content allow-lists, mailer never logging codes, `docs/API.md` freshness.
- `db.test.js` needs `MONGO_TEST_URI` pointing at a **local** MongoDB (it refuses anything else, so Atlas is never touched). It covers health, login, roles, paging, settings and OTP races against a real database. CI provides a `mongo:7` service; locally, run a MongoDB and export the variable, otherwise these tests are skipped.

## Browser suites (`e2e/web`)
Guest, admin, 11 screen sizes (360x640 to 1920x1080), forms and pickers, upload, double-tap, offline and slow network, reduced motion, PDF download on the web, accessibility (axe-core) and cold-load performance. They run against a mock API, so they prove the screens, not the real backend.

## Not covered
Real phones (Expo Go date/time dialogs, photo picker, PDF share), the live backend with Atlas and ImageKit, and email delivery. Check these by hand before a release.
