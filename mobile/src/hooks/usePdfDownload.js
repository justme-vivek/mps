import React, { useCallback, useState } from 'react';
import { useRouter } from 'expo-router';
import { useAuth } from '../features/auth/AuthContext';
import { useToast } from '../components/ui/Toast';
import { useIncrementDownload } from '../features/downloads/downloadService';
import { Platform } from 'react-native';
import { downloadPdf, openInBrowser, sharePdf } from '../utils/pdf';
import { formatBytes } from '../utils/format';

/**
 * Download-and-share flow for PDF files.
 * Signed-in feature: guests are prompted to log in.
 * Registers the download with the backend (increments the counter).
 * `status` is a short progress label for the item being downloaded, e.g. "42% of 1.2 MB".
 */
export function usePdfDownload() {
  const { status } = useAuth();
  const router = useRouter();
  const toast = useToast();
  const increment = useIncrementDownload();
  const [busyId, setBusyId] = useState(null);
  const [progressLabel, setProgressLabel] = useState('');

  const run = useCallback(
    async (item) => {
      if (status !== 'authenticated') {
        toast.show('Sign in to download files', 'info');
        router.push('/login');
        return;
      }
      setBusyId(item._id);
      setProgressLabel('Starting…');
      try {
        const url = item.fileUrl || item.pdfUrl;
        if (Platform.OS === 'web') {
          // Browsers cannot save to the app cache: open the PDF in a new tab, where it can be saved.
          await openInBrowser(url);
        } else {
          const uri = await downloadPdf(url, `${item.title || 'document'}.pdf`, ({ written, total }) =>
            setProgressLabel(
              total ? `${Math.round((written / total) * 100)}% of ${formatBytes(total)}` : formatBytes(written)
            )
          );
          await sharePdf(uri);
        }
        increment.mutate(item._id);
      } catch (error) {
        toast.show('Download failed. Please try again.', 'error');
      } finally {
        setBusyId(null);
        setProgressLabel('');
      }
    },
    [status, router, toast, increment]
  );

  return { run, busyId, status: progressLabel };
}
