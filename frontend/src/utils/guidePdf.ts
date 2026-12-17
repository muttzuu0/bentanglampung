import toast from 'react-hot-toast';

export const GUIDE_PDF_FILENAME = 'Panduan_Publik_Bentang_Lampung.pdf';
export const GUIDE_PDF_VIEW_URL = '/Panduan_Publik_Bentang_Lampung.pdf?v=20261215';
export const GUIDE_PDF_API_DOWNLOAD_URL = '/api/v1/public/panduan-pdf?v=20261215';
export const GUIDE_PDF_API_INLINE_URL = '/api/v1/public/panduan-pdf?inline=1&v=20261215';

function isPdfBuffer(buffer: ArrayBuffer): boolean {
  if (buffer.byteLength < 1024) return false;
  const header = new Uint8Array(buffer, 0, 5);
  return header[0] === 0x25 && header[1] === 0x50 && header[2] === 0x44 && header[3] === 0x46 && header[4] === 0x2d;
}

export async function downloadGuidePdf(): Promise<void> {
  const sources = [GUIDE_PDF_VIEW_URL, GUIDE_PDF_API_DOWNLOAD_URL];

  for (const url of sources) {
    try {
      const response = await fetch(url, {
        method: 'GET',
        cache: 'no-store',
        credentials: 'same-origin',
      });
      if (!response.ok) continue;

      const buffer = await response.arrayBuffer();
      if (!isPdfBuffer(buffer)) continue;

      const blob = new Blob([buffer], { type: 'application/pdf' });
      const blobUrl = window.URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = blobUrl;
      anchor.download = GUIDE_PDF_FILENAME;
      anchor.rel = 'noopener noreferrer';
      anchor.style.display = 'none';
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      window.setTimeout(() => window.URL.revokeObjectURL(blobUrl), 10000);
      toast.success('Panduan PDF berhasil diunduh.');
      return;
    } catch {
      continue;
    }
  }

  window.location.assign(GUIDE_PDF_API_DOWNLOAD_URL);
}
