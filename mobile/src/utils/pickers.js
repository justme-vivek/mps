import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import { Platform } from 'react-native';

// On web a FormData part must be a real Blob/File, not a { uri } object.
async function toBlob(asset) {
  if (Platform.OS !== 'web') return undefined;
  if (asset.file) return asset.file;
  const res = await fetch(asset.uri);
  return res.blob();
}

/**
 * Picks a single image from the device library.
 * Returns an RN upload file { uri, name, type } or null when cancelled.
 */
export async function pickImage() {
  // No permission prompt: the system photo picker needs none, and asking for full
  // library access is refused in Expo Go on Android, which silently broke uploads.
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    quality: 0.85,
    allowsMultipleSelection: false,
  });
  if (result.canceled || !result.assets?.length) return null;
  const asset = result.assets[0];
  const name =
    asset.fileName && asset.fileName.includes('.')
      ? asset.fileName
      : `image-${Date.now()}.${asset.mimeType === 'image/png' ? 'png' : 'jpg'}`;
  return {
    uri: asset.uri,
    name,
    type: asset.mimeType || 'image/jpeg',
    blob: await toBlob(asset),
  };
}

/**
 * Picks a single PDF from the device.
 * Returns an RN upload file { uri, name, type, size } or null when cancelled.
 */
export async function pickPdf() {
  const result = await DocumentPicker.getDocumentAsync({
    type: 'application/pdf',
    multiple: false,
    copyToCacheDirectory: true,
  });
  if (result.canceled || !result.assets?.length) return null;
  const asset = result.assets[0];
  return {
    uri: asset.uri,
    name: asset.name || `document-${Date.now()}.pdf`,
    type: 'application/pdf',
    size: asset.size,
    blob: await toBlob(asset),
  };
}
