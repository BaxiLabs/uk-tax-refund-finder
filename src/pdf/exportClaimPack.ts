import { Platform } from 'react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import type { TaxCheckupResult } from '../engine/types';
import { buildClaimPackHtml } from './claimPackPdf';

function downloadClaimPackHtml(html: string): void {
  const blob = new Blob([html], { type: 'text/html' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'uk-tax-claim-pack.html';
  link.click();
  URL.revokeObjectURL(url);
}

function openWebPrintPreview(html: string): void {
  if (typeof window === 'undefined') {
    return;
  }
  const blob = new Blob([html], { type: 'text/html' });
  const url = URL.createObjectURL(blob);
  const preview = window.open(url, '_blank');
  if (!preview) {
    downloadClaimPackHtml(html);
    return;
  }
  preview.addEventListener('load', () => {
    preview.focus();
    preview.print();
  });
}

export async function exportClaimPackPdf(params: {
  result: TaxCheckupResult;
  claimedReliefIds?: string[];
}): Promise<{ mode: 'share' | 'print' | 'download' }> {
  const html = buildClaimPackHtml(params);

  if (Platform.OS === 'web') {
    // expo-print's web printAsync prints the current app screen, not the
    // supplied HTML, so the claim pack is opened as a dedicated print document.
    openWebPrintPreview(html);
    return { mode: 'print' };
  }

  const file = await Print.printToFileAsync({ html });
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(file.uri, {
      mimeType: 'application/pdf',
      dialogTitle: 'Share your claim pack',
      UTI: 'com.adobe.pdf',
    });
    return { mode: 'share' };
  }

  await Print.printAsync({ html });
  return { mode: 'print' };
}
