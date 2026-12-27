# expo-image
Source (read 2026-12-28): https://docs.expo.dev/versions/latest/sdk/image/

- Default `cachePolicy` is `'disk'`; on Android and iOS the disk cache ignores Cache-Control and Expires headers of the response.
- `recyclingKey` resets the view to blank/placeholder when it changes; meant for recycling lists such as FlashList.
- Supports BlurHash/ThumbHash placeholders, transitions on source change, `contentFit`/`contentPosition`.
- MPS: always load `ik()` thumbnails in lists, never originals.
