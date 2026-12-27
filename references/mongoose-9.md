# Mongoose 9
Source (read 2026-12-28): https://mongoosejs.com/docs/migrating_to_9.html , https://mongoosejs.com/docs/deprecations.html

- `pre` middleware no longer receives `next()`; use async functions or return a promise. `isAsync` middleware is gone.
- `useDb()` second argument supports only `{ useCache }` (`noListener` removed).
- `validateSync()` is deprecated and removed in Mongoose 10; use `validate()`.
- Checked 2026-12-28: the only middleware (`User.js` pre-save) is already `async function ()`.
- TODO: read the rest of the 8-to-9 guide (query and populate changes) before adding indexes or `.lean()` work in plan Phase 1.
