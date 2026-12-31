# e2e/web: browser tests

Playwright suites for the web build, run against a mock API on port 5000 (stop the real backend first) so no database or ImageKit is needed.

```bash
cd mobile && npx expo export --platform web --output-dir dist     # build once (dist/ is git-ignored)
cd ../e2e/web && npm install && npx playwright install chromium
npm run mock &        # mock API :5000  (admin@mps.test / user@mps.test, password Passw0rd!)
npm run serve &       # static server :5056 serving ../../mobile/dist
npm run guest && npm run admin && npm run forms && npm run upload && npm run doubletap && npm run reducedmotion && npm run resilience
npm run responsive    # 11 screen sizes, slow (about 10 minutes)
npm run a11y          # axe + performance report
```
Restart `npm run mock` between full runs: the form tests create records that push seed data off page one. Screenshots go to `shots/` (git-ignored).
Known result: the a11y run reports one `label-content-name-mismatch` (brand link vs "M" monogram) and the performance test measures raw, uncompressed JavaScript, so it fails the 1.5 MB budget until the build is served with gzip.
