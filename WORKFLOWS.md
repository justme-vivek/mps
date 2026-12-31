# WORKFLOWS.md — how to work on MPS

All commands run from the repo root unless a folder is shown. Windows (cmd) and Linux/macOS both work unless noted.

## Setup
```bash
npm run install:all                      # backend + mobile dependencies
cd mobile && npm install --legacy-peer-deps   # use this form if the plain install complains about peers
```
Create `backend/.env` from `backend/.env.example` and `mobile/.env` from `mobile/.env.example`. Never commit them.

## Develop
```bash
npm run backend          # API on http://localhost:5000 (nodemon)
npm run seed:admin       # create/ensure the admin (dev time)
# change the admin password once, without editing .env:
#   cmd:  set SEED_RESET_PASSWORD=true&& npm run seed:admin
#   bash: SEED_RESET_PASSWORD=true npm run seed:admin
npm run app              # Expo dev server; use: cd mobile && npx expo start -c   after config or env changes
cd mobile && npx expo start --web     # browser build (add the origin to backend CORS_ORIGINS)
```
Physical phone: `EXPO_PUBLIC_API_URL=http://<PC-LAN-IP>:5000/api`, same Wi-Fi, restart with `-c`.

## Verify a change (the gates that exist today)
```bash
cd mobile && npx expo export --platform web --output-dir /tmp/mps-web      # web bundle compiles
cd mobile && npx expo export --platform android --output-dir /tmp/mps-and  # native bundle compiles
cd mobile && npx expo-doctor                                               # project health (needs network)
cd backend && node --check server.js                                       # syntax; CI checks every file
npm audit --audit-level=high --prefix backend
```
```bash
cd mobile && npm run format:check   # Prettier (npm run format to fix), covers mobile and backend
cd mobile && npm run lint            # ESLint (0 errors expected; warnings are known)
cd backend && npm test               # node:test unit tests (upload validation, pagination)
```
Browser regression suites (guest, admin, responsive 360x640..1920x1080, forms, accessibility, offline, upload) live in `e2e/web` and run against a mock API; they are not in CI. Steps are in `e2e/web/README.md` (export the web bundle, start the mock and static servers, run the suites).

## Debug
- App shows "offline": check `mobile/.env` URL (LAN IP, not localhost), backend running, same Wi-Fi, Windows firewall allows Node on the network profile in use, then `npx expo start -c`.
- Login fails: confirm the email (`ADMIN_EMAIL`), reseed with `SEED_RESET_PASSWORD`, check the server console for the request.
- Upload fails: test the endpoint directly (login, then multipart `POST /api/media` with a PNG); a 201 means the backend and ImageKit are fine.
- Web CORS error: add the page origin to `CORS_ORIGINS`.
- OTP needs SMTP even in development (Gmail App Password in `backend/.env`). Codes are never logged or returned by the API; without SMTP the sign-up, reset and password-change endpoints return an error.

## Git
```bash
git checkout fix/web-test-findings
git pull origin fix/web-test-findings
# ...change, verify...
git commit -m "..."       # add the trailers from AGENTS.md section 2
git push origin fix/web-test-findings
```
No other branches, no PR to `main` unless the owner asks.

## Deploy (not set up yet)
Nothing is deployed. Before a first release: rotate all pasted credentials, set production env vars on the host, `NODE_ENV=production` with real SMTP (without both, password-reset codes are returned in API responses), `CORS_ORIGINS` set to the real web origin (in production an empty list now refuses browsers), health checks on `/health` and `/ready`, Atlas network allow-list and backups, build the app with EAS (new tool, needs owner approval), run the gate table in `AGENTS.md`, then smoke test login, a notice with an image, an event with date and time, and a PDF download.
