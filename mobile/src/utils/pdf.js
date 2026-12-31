import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import * as WebBrowser from 'expo-web-browser';

/**
 * Downloads a remote PDF into the app cache and returns the local uri.
 * `onProgress({ written, total })` is called while bytes arrive (total is 0 when the server does not say).
 */
export async function downloadPdf(url, filename, onProgress) {
  const safeName = (filename || 'document.pdf').replace(/[^\w.\-]+/g, '-');
  const target = `${FileSystem.cacheDirectory}${safeName}`;
  const task = FileSystem.createDownloadResumable(url, target, {}, (p) =>
    onProgress?.({ written: p.totalBytesWritten, total: p.totalBytesExpectedToWrite })
  );
  const result = await task.downloadAsync();
  if (!result?.uri) throw new Error('Download did not finish');
  return result.uri;
}

/** Opens the native share sheet for a local file uri. */
export async function sharePdf(uri) {
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: 'MPS Download' });
  } else {
    await WebBrowser.openBrowserAsync(uri);
  }
}

export async function openInBrowser(url) {
  await WebBrowser.openBrowserAsync(url);
}
