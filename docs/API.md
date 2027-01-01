# API reference

_Generated from `backend/routes/*` by `node backend/scripts/apiDoc.js`. Do not edit by hand; a test fails when it is stale._

Base URL: the value of `EXPO_PUBLIC_API_URL` (ends in `/api`). Lists accept `?page&limit` (limit 1 to 50, default 50) and return the total in the `X-Total-Count` header.
Access: **Public** needs no token, **Signed in** needs a valid token, **Admin** needs a token whose user is an admin in the database.

## /api/auth

Rate limit: `authLimiter`.

| Method | Path | Access | Notes |
|---|---|---|---|
| POST | `/api/auth/login` | Public |  |
| POST | `/api/auth/register/initiate` | Public |  |
| POST | `/api/auth/register/verify` | Public |  |
| POST | `/api/auth/forgot-password/initiate` | Public |  |
| POST | `/api/auth/forgot-password/verify` | Public |  |
| POST | `/api/auth/reset-password` | Public |  |
| GET | `/api/auth/me` | Signed in |  |
| POST | `/api/auth/change-password/initiate` | Signed in |  |
| POST | `/api/auth/change-password/confirm` | Signed in |  |

## /api/media

Rate limit: `apiLimiter`.

| Method | Path | Access | Notes |
|---|---|---|---|
| GET | `/api/media` | Admin |  |
| POST | `/api/media` | Admin | multipart file upload (type and content checked) |
| DELETE | `/api/media/:id` | Admin |  |

## /api/downloads

Rate limit: `apiLimiter`.

| Method | Path | Access | Notes |
|---|---|---|---|
| GET | `/api/downloads` | Public |  |
| POST | `/api/downloads` | Admin | multipart file upload (type and content checked) |
| PUT | `/api/downloads/:id` | Admin | multipart file upload (type and content checked) |
| DELETE | `/api/downloads/:id` | Admin |  |
| POST | `/api/downloads/:id/download` | Signed in |  |

## /api/favorites

Rate limit: `apiLimiter`.

| Method | Path | Access | Notes |
|---|---|---|---|
| GET | `/api/favorites` | Signed in |  |
| POST | `/api/favorites` | Signed in |  |
| GET | `/api/favorites/ids` | Signed in |  |
| DELETE | `/api/favorites/:id` | Signed in |  |

## /api/events

Rate limit: `apiLimiter`.

| Method | Path | Access | Notes |
|---|---|---|---|
| GET | `/api/events` | Public |  |
| GET | `/api/events/:id` | Public |  |
| POST | `/api/events` | Admin | multipart file upload (type and content checked) |
| PUT | `/api/events/:id` | Admin | multipart file upload (type and content checked) |
| DELETE | `/api/events/:id` | Admin |  |

## /api/notices

Rate limit: `apiLimiter`.

| Method | Path | Access | Notes |
|---|---|---|---|
| GET | `/api/notices` | Public |  |
| GET | `/api/notices/:id` | Public |  |
| POST | `/api/notices` | Admin | multipart file upload (type and content checked) |
| PUT | `/api/notices/:id` | Admin | multipart file upload (type and content checked) |
| DELETE | `/api/notices/:id` | Admin |  |

## /api/faculty

Rate limit: `apiLimiter`.

| Method | Path | Access | Notes |
|---|---|---|---|
| GET | `/api/faculty` | Public |  |
| GET | `/api/faculty/:id` | Public |  |
| POST | `/api/faculty` | Admin | multipart file upload (type and content checked) |
| PUT | `/api/faculty/:id` | Admin | multipart file upload (type and content checked) |
| DELETE | `/api/faculty/:id` | Admin |  |

## /api/gallery

Rate limit: `apiLimiter`.

| Method | Path | Access | Notes |
|---|---|---|---|
| GET | `/api/gallery` | Public |  |
| GET | `/api/gallery/:id` | Public |  |
| POST | `/api/gallery` | Admin | multipart file upload (type and content checked) |
| PUT | `/api/gallery/:id` | Admin | multipart file upload (type and content checked) |
| DELETE | `/api/gallery/:id` | Admin |  |

## /api/banners

Rate limit: `apiLimiter`.

| Method | Path | Access | Notes |
|---|---|---|---|
| GET | `/api/banners` | Public |  |
| GET | `/api/banners/:id` | Public |  |
| POST | `/api/banners` | Admin | multipart file upload (type and content checked) |
| PUT | `/api/banners/:id` | Admin | multipart file upload (type and content checked) |
| DELETE | `/api/banners/:id` | Admin |  |

## /api/content

Rate limit: `apiLimiter`.

| Method | Path | Access | Notes |
|---|---|---|---|
| GET | `/api/content/:sectionId` | Public |  |
| PUT | `/api/content/:sectionId` | Admin |  |

## /api/settings

Rate limit: `apiLimiter`.

| Method | Path | Access | Notes |
|---|---|---|---|
| GET | `/api/settings` | Public |  |
| PUT | `/api/settings` | Admin |  |
