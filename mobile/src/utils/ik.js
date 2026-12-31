/**
 * Appends an ImageKit URL transformation (e.g. "w-600,q-80") to a URL.
 * Non-ImageKit URLs are returned untouched.
 */
export function ik(url, transformation) {
  if (!url || !transformation) return url || '';
  try {
    const u = new URL(url);
    if (!u.hostname.endsWith('ik.imagekit.io')) return url;
    // f-auto lets ImageKit serve WebP/AVIF where the device supports it
    u.searchParams.set('tr', /(^|,)f-/.test(transformation) ? transformation : `${transformation},f-auto`);
    return u.toString();
  } catch {
    return url;
  }
}
