# expo-secure-store
Sources (read 2026-12-28): https://docs.expo.dev/versions/latest/sdk/securestore/ , https://docs.expo.dev/guides/authentication/ , https://docs.expo.dev/router/advanced/authentication/

- API: `getItemAsync(key)` resolves to string or null; `setItemAsync(key, value)`. Platforms: Android, iOS, tvOS (no web).
- Expo enforces no size limit, but platforms can reject large values (some iOS releases refused values above about 2048 bytes). Keep to tokens and small secrets.
- No web equivalent exists. Expo's own auth guide falls back to local storage on web; MPS keeps web tokens in memory only (`authService.js`, lost on reload; never localStorage), native tokens in SecureStore.
