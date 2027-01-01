# Performance measurements

Measured on 2027-01-01. These are baselines, not promises: none of them were taken on a real phone or against Atlas.

| Measure | Result | How |
|---|---|---|
| Web first contentful paint | 556 ms | `e2e/web` `npm run a11y`, cold load, 1366x768, local server, no throttling |
| Web largest contentful paint | 1184 ms | same |
| Layout shift | 0.008 | same |
| Web JavaScript sent on first load | 970 KB gzipped (about 5.4 MB raw) | same; the test fails above 1.2 MB gzipped |
| Web build | 32 JavaScript files, 984 KB gzipped in total; the shared bundle is 447 KB gzipped, the app entry 298 KB | `mobile/dist/_expo/static/js/web` after `expo export` |
| API `GET /notices?limit=12` | p50 2.9 ms, p95 4.2 ms | `backend/scripts/bench.js`, GitHub Actions runner with a local MongoDB, 200 sequential requests |
| API `GET /events?limit=12` | p50 2.5 ms, p95 3.0 ms | same |
| API `GET /notices` (no limit, 50 rows) | p50 2.9 ms, p95 3.8 ms | same |

Budgets from the plan stay targets until measured on a real phone: first content under 2 s on a typical connection, list API p95 under 500 ms, smooth scrolling on a mid-range Android. The API numbers leave out network time and Atlas latency, so expect real ones to be much higher. In production every request is also logged with its duration, so real p50/p95 can be read from the host's logs.
