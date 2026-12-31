import { useSyncExternalStore } from 'react';

// 0..1 while a multipart upload is sending, null otherwise. One upload at a time is enough for this app.
let progress = null;
const listeners = new Set();

export function setUploadProgress(value) {
  if (value === progress) return;
  progress = value;
  listeners.forEach((l) => l());
}

export function useUploadProgress() {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => progress,
    () => null
  );
}
