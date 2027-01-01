# Deployment checklist

Nothing is deployed yet. The owner approves before anything is published.

## Before the first release
1. **Rotate every credential that was ever pasted into chat:** the Atlas user password, `JWT_SECRET`, the ImageKit private key and the SMTP app password. Set Atlas "AI client access" to Disabled.
2. **Backend environment** (host settings, never committed): `NODE_ENV=production`, `PORT`, `MONGO_URI`, `JWT_SECRET` (long and random), `IMAGEKIT_PUBLIC_KEY`, `IMAGEKIT_PRIVATE_KEY`, `IMAGEKIT_URL_ENDPOINT`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`, `CORS_ORIGINS` (the real web origin; in production an empty list refuses browsers).
3. **SMTP is required.** Codes are only ever sent by email; without SMTP sign-up, password reset and password change return an error.
4. **Admin account:** run `npm run seed:admin` once with `ADMIN_EMAIL` and `ADMIN_PASSWORD` set for that command.
5. **Mobile build:** `EXPO_PUBLIC_API_URL` must be the public API URL (ending in `/api`). Store builds need EAS, which is a new tool and needs owner approval.
6. **Host checks:** point the health check at `/health` and the readiness check at `/ready` (503 while the database is down). Serve responses compressed (gzip): the web JavaScript is about 950 KB gzipped and about 5.4 MB raw.
7. **Atlas:** allow the host's IP in the network access list, use a database user limited to the MPS database, and set up backups (below).
8. **Gates:** CI is green, then smoke test by hand: sign in, a notice with an image, an event with date and time, and a PDF download, on a real phone and in a browser.

## Backups (Atlas)
- **Free cluster:** Atlas offers an optional backup subscription for Free clusters with daily snapshots (the last four kept), available as a private preview and not shown for every cluster. Otherwise back up yourself with `mongodump --uri "<connection string>"` and restore with `mongorestore`. Free clusters cannot dump the `admin` database.
- **Paid tiers:** turn on Atlas cloud backup.
- Whichever applies, test a restore once before relying on it.

## Rollback
Redeploy the previous release of the backend (it is stateless) and, if a release changed data, restore the latest backup. The mobile app reads the API only, so an older app version keeps working as long as the API stays compatible; avoid removing response fields.
