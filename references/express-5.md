# Express 5
Sources: https://expressjs.com/en/guide/migrating-5/ and https://expressjs.com/en/blog/2024-10-15-v5-release/ (read 2026-12-27)

- Same basic API as Express 4 but with breaking changes; `app.del()` is removed in favour of `app.delete()`.
- Path matching: wildcards must be named (`*` becomes `*name`); ordered numerical parameters are no longer supported.
- Rejected promises returned from middleware and handlers are passed to error handling (async handlers need no wrapper).
- Requires Node.js 18 or newer (this project runs on Node 22).
- MIME type changes from mime-db updates are not treated as breaking changes.
