# e2e/web: browser tests

Playwright suites for the web build, run against a mock API on port 5000 (stop the real backend first) so no database or ImageKit is needed.

```bash
cd mobile && npx expo export --platform web --output-dir dist     # build once (dist/ is git-ignored)
cd ../e2e/web && npm install && npx playwright install chromium
npm run mock &        # mock API :5000  (admin@mps.test / user@mps.test, password Passw0rd!)
npm run serve &       # static server :5056 serving ../../mobile/dist
npm run guest && npm run admin && npm run forms && npm run upload && npm run doubletap && npm run reducedmotion && npm run pdfweb && npm run resilience
npm run responsive    # 11 screen sizes, slow (about 10 minutes)
npm run a11y          # axe + performance report
```
Restart `npm run mock` between full runs: the form tests create records that push seed data off page one. Screenshots go to `shots/` (git-ignored).
Known results (2027-01-01): all suites pass, including accessibility at every width. The performance test budgets gzipped JavaScript (1.2 MB); it measures about 970 KB.

## Error checks and debug logs
Every suite loads `lib.js`, which now collects per page: uncaught page errors, console errors, failed requests and HTTP responses of 400 or more.
- **Summary and exit code:** each run ends with `== <suite>: N passed, M failed | page errors …, failed requests …, HTTP>=400 …`, writes `logs/<suite>.json`, and exits with code 1 if any check failed or the suite crashed (a crash is reported as a failed check, not a silent hang).
- **Evidence on failure:** each failed check saves `logs/<suite>-failN.png` (screenshot), `.html` (page HTML) and `.txt` (url plus the recent page errors, console errors, failed requests and HTTP errors).
- **`DEBUG=1`:** also writes every request, response and console line with a timestamp to `logs/<suite>.log`. Example: `DEBUG=1 npm run forms`.
- **`STRICT=1`:** also fails the run on any uncaught page error or failed request, even if no check looked for it. HTTP 4xx/5xx are only counted, because the forms and resilience suites cause them on purpose.
- `logs/` is git-ignored. Limit: the snapshot is taken from the first open page, so in a multi-page suite it may show the wrong page.
