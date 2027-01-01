# Architecture

One backend, one mobile app that also runs in the browser. Facts are kept in `MEMORY.md`; reasons in `DECISIONS.md`; the route list is generated in `API.md`.

```
 Expo app (phones + web)                 Express 5 API                      Services
 mobile/                                 backend/
 ┌───────────────────────┐   HTTPS/JSON  ┌────────────────────────────┐    ┌───────────────┐
 │ expo-router screens   │ ────────────► │ helmet, CORS allow-list,   │───►│ MongoDB Atlas │
 │ react-query (+24 h    │  Bearer JWT   │ rate limits, request id    │    └───────────────┘
 │  public cache)        │ ◄──────────── │ routes → thin controllers  │    ┌───────────────┐
 │ Axios (abort, retry,  │               │ protect / adminOnly        │───►│ ImageKit      │
 │  upload progress)     │               │ multer + magic-byte check  │    └───────────────┘
 └───────────────────────┘               └────────────────────────────┘    ┌───────────────┐
                                                                           │ SMTP (OTP)    │
                                                                           └───────────────┘
```

## Roles and access
Guests read. A signed-in `user` also has favourites and PDF downloads. An `admin` manages content and media. The role is re-read from the database on every authenticated request (tested against a real MongoDB), and admin accounts are created only by `npm run seed:admin`. One login screen serves everyone.

## Mobile app (`mobile/`)
- **Routing:** expo-router. `app/(user)` tabs for everyone, `app/admin` drawer for admins, password flows at the top level.
- **Server state:** react-query. Freshness per feature lives in `src/features/queryPolicy.js`; reads pass an abort signal; the query cache (memory and the persisted copy) is wiped on login, logout and an expired session.
- **Resilience:** network store (online/slow), retry with backoff, writes fail fast offline, skeletons via `DataBoundary`, `ErrorState` with retry, a banner when the connection drops and returns.
- **Forms:** react-hook-form + zod; dates and times use native pickers (`DateTimeField`); the shared `FormModal` is a bottom sheet on phones and a dialog on larger screens and ignores double taps.
- **Images:** every image goes through an ImageKit thumbnail (`ik()`, format chosen automatically) and `expo-image`.
- **Motion:** skeleton, top bar and banner respect the OS reduced-motion setting.
- **Tokens:** stored in expo-secure-store on phones; on the web they live in memory only (lost on reload, never in localStorage).

## Backend (`backend/`)
- `server.js` wires middleware, mounts routers, exposes `/health` (process up) and `/ready` (database connected), logs one line per request (`[request-id] METHOD path status ms`) and shuts down cleanly on SIGTERM.
- Lists use `findPaged` (`utils/paginate.js`): at most 50 rows, plain objects, total in `X-Total-Count`.
- Uploads: multer in memory, extension and magic-byte validation, then ImageKit; deleting or replacing a record removes the ImageKit file.
- OTP: codes are sent only by email, stored hashed, five attempts, consumed atomically (`utils/otp.js`).
- Settings and content updates write only allow-listed text fields.
