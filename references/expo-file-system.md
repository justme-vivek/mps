# expo-file-system (SDK 58) and the legacy API
Sources (read 2026-12-28): https://docs.expo.dev/versions/latest/sdk/filesystem/ , https://docs.expo.dev/versions/latest/sdk/filesystem-legacy/

- The main entry exposes the new class API (`File`, `Directory`, `Paths`, e.g. `File.downloadFileAsync(url, directory)`). Old methods imported from the main entry are deprecated and throw at runtime.
- The legacy API is still shipped: `import * as FileSystem from 'expo-file-system/legacy'` (`downloadAsync`, `cacheDirectory`, `createDownloadResumable`).
- MPS: `mobile/src/utils/pdf.js` uses the legacy import (fixed 2026-12-28). Migrating to `File`/`Directory` is optional later work.
