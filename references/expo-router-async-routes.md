# expo-router 58: async routes
Sources (read 2026-12-28): https://docs.expo.dev/router/web/async-routes/ , https://docs.expo.dev/router/migrate/sdk-57-to-58/ , https://docs.expo.dev/router/error-handling/

- SDK 58: async routes are on by default for web (dev and production). Native defaults stay off; native production builds load routes synchronously.
- Configure in the expo-router plugin: `["expo-router", { "asyncRoutes": ... }]`. `false` disables everywhere; `{ "web": false }` disables web only.
- Async routes ignore custom `SuspenseFallback` exports from layouts; web uses the default loading fallback. To use a custom fallback on web set `asyncRoutes: { web: false }`.
- Why MPS keeps native off: the value "development" made Expo Go bundle each screen on first open (see DECISIONS.md).
- Note: SDK 58 `web.output: "server"` renders per request; use "static" plus `apiRoutes: true` to keep the old behaviour (MPS does not use server output).
