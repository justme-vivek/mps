# ImageKit URL transformations
Sources: https://imagekit.io/docs/image-transformation and https://imagekit.io/blog/improve-image-seo-with-imagekit/ (read 2026-12-27)

- Transformations go in the `tr` query parameter, for example `?tr=q-80`, or in the path as `tr:w-100,dpr-auto`. `mobile/src/utils/ik.js` uses `?tr=`.
- Default quality is 80 (per the ImageKit blog). Width/height use `w-`/`h-`; crop mode example `c-at_max` limits scaling without upscaling.
- Format: leaving format unset lets ImageKit choose the best format for the requesting browser (AVIF/WebP/JPEG); `f-auto` can also be added explicitly.
- `dpr-auto` and `w-auto` use client hints (Sec-CH-DPR, Sec-CH-Width) and need browser-side hint setup, so they are not a fit for React Native image requests.
