# NativeWind 4 setup
Sources (read 2026-12-28): https://www.nativewind.dev/docs/getting-started/installation , https://www.nativewind.dev/v5/guides/migrate-from-v4

- v4.2.7 documents Expo SDK 57 support; it keeps the Tailwind CSS 3 config, the NativeWind Babel preset and `withNativeWind(config, { input })` in metro.config.js, plus `import "./global.css"` at the app entry.
- v5 is a separate migration (Tailwind 4, no `nativewind/babel`, `withNativewind`). MPS stays on v4; moving to v5 is an architecture-level change and needs owner approval.
- TODO: confirm v4.2.x compatibility statement for SDK 58 on the install page (the excerpt names SDK 57 only).
