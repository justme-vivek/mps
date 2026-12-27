# expo-image-picker
Source: https://docs.expo.dev/versions/latest/sdk/imagepicker/ (read 2026-12-27; page age shown by the tool: 794 days, so re-check for SDK 58 changes)

- The documented usage example carries the comment: "No permissions request is necessary for launching the image library."
- Same page: settings that return the original asset (including HEIC and AVIF files) skip compression, but iOS then requires media library permission to access the original file and shows a permission dialog.
- Tutorial usage (https://docs.expo.dev/tutorial/image-picker/, read 2026-12-27): `launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, quality: 1 })`; result has `canceled` and `assets`.
- Project use: `mobile/src/utils/pickers.js` calls `launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.85 })` and does not request permission.
