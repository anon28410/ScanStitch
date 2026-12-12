import { jsPDF } from 'jspdf';
import { ScannedPage } from '../types';

/**
 * Applies a high-contrast grayscale document filter to a canvas context in place.
 */
export function applyDocumentFilter(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number
): void {
  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;
  const contrast = 1.65;
  const brightness = 18;

  for (let i = 0; i < data.length; i += 4) {
    const gray = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    let adjusted = (gray - 128) * contrast + 128 + brightness;
    adjusted = Math.max(0, Math.min(255, adjusted));
    data[i] = adjusted;
    data[i + 1] = adjusted;
    data[i + 2] = adjusted;
  }

  ctx.putImageData(imageData, 0, 0);
}

function finalizeCanvas(
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
  useDocFilter: boolean,
  lossless: boolean,
  jpegQuality = 0.88
): { dataUrl: string; width: number; height: number } {
  if (useDocFilter) {
    applyDocumentFilter(ctx, canvas.width, canvas.height);
  }
  return {
    dataUrl: lossless
      ? canvas.toDataURL('image/png')
      : canvas.toDataURL('image/jpeg', jpegQuality),
    width: canvas.width,
    height: canvas.height,
  };
}

/**
 * Captures the current video frame onto an offscreen canvas and returns a JPEG or PNG data URL.
 */
export function captureFromVideo(
  video: HTMLVideoElement,
  useDocFilter: boolean,
  lossless = false
): { dataUrl: string; width: number; height: number } {
  const width = video.videoWidth || 1280;
  const height = video.videoHeight || 1706;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  ctx.drawImage(video, 0, 0, width, height);
  return finalizeCanvas(canvas, ctx, useDocFilter, lossless);
}

/**
 * Loads an uploaded image File onto an offscreen canvas (with optional document filter).
 */
export function captureFromFile(
  file: File,
  useDocFilter: boolean,
  lossless = false
): Promise<{ dataUrl: string; width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Failed to decode image'));
      img.onload = () => {
        const maxDim = 2000;
        let { width, height } = img;
        if (!lossless && (width > maxDim || height > maxDim)) {
          const scale = maxDim / Math.max(width, height);
          width = Math.round(width * scale);
          height = Math.round(height * scale);
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('Canvas 2D context unavailable'));

        ctx.drawImage(img, 0, 0, width, height);
        resolve(finalizeCanvas(canvas, ctx, useDocFilter, lossless));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Generates a realistic mock scanned page for desktop testing without a camera.
 */
export function generateMockPage(
  label: string,
  useDocFilter: boolean,
  lossless = false
): { dataUrl: string; width: number; height: number } {
  const width = 900;
  const height = 1272; // A4 aspect ratio
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = useDocFilter ? '#ffffff' : '#f5f2eb';
  ctx.fillRect(0, 0, width, height);

  // Subtle border
  ctx.strokeStyle = '#d4d4d8';
  ctx.lineWidth = 4;
  ctx.strokeRect(24, 24, width - 48, height - 48);

  // Header
  ctx.fillStyle = '#18181b';
  ctx.font = 'bold 54px system-ui, sans-serif';
  ctx.fillText(label, 72, 130);

  ctx.fillStyle = '#52525b';
  ctx.font = '24px system-ui, sans-serif';
  ctx.fillText(`Simulated Scan · ${new Date().toLocaleTimeString()}`, 72, 178);

  // Mock body lines
  ctx.fillStyle = '#3f3f46';
  for (let i = 0; i < 16; i++) {
    const y = 250 + i * 52;
    const lineWidth = i % 5 === 4 ? 460 : 750;
    ctx.fillRect(72, y, lineWidth, 16);
  }

  // Footer
  ctx.fillStyle = '#71717a';
  ctx.font = '22px monospace';
  ctx.fillText('SCANSTITCH TEST DOCUMENT', 72, height - 64);

  return finalizeCanvas(canvas, ctx, useDocFilter, lossless, 0.85);
}

/**
 * Interleaves odd and even page arrays into final reading order (1, 2, 3, 4...).
 */
export function interleavePages(
  oddPages: ScannedPage[],
  evenPages: ScannedPage[],
  reverseEven: boolean
): ScannedPage[] {
  const orderedEven = reverseEven ? [...evenPages].reverse() : evenPages;
  const result: ScannedPage[] = [];
  const maxLen = Math.max(oddPages.length, orderedEven.length);

  for (let i = 0; i < maxLen; i++) {
    if (oddPages[i]) result.push(oddPages[i]);
    if (orderedEven[i]) result.push(orderedEven[i]);
  }

  return result;
}

/**
 * Exports all stitched pages into a single A4 PDF while preserving each image's aspect ratio.
 */
export function exportPagesToPdf(
  pages: ScannedPage[],
  filename: string,
  lossless = false
): void {
  if (pages.length === 0) return;

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: !lossless,
  });

  const pageWidth = pdf.internal.pageSize.getWidth(); // 210mm
  const pageHeight = pdf.internal.pageSize.getHeight(); // 297mm
  const margin = 5;
  const maxW = pageWidth - margin * 2;
  const maxH = pageHeight - margin * 2;

  pages.forEach((page, index) => {
    if (index > 0) pdf.addPage();

    const imgRatio = page.width / page.height;
    const boxRatio = maxW / maxH;

    let drawW = maxW;
    let drawH = maxH;

    if (imgRatio > boxRatio) {
      drawH = maxW / imgRatio;
    } else {
      drawW = maxH * imgRatio;
    }

    const offsetX = (pageWidth - drawW) / 2;
    const offsetY = (pageHeight - drawH) / 2;

    const format = page.dataUrl.startsWith('data:image/png') ? 'PNG' : 'JPEG';
    pdf.addImage(
      page.dataUrl,
      format,
      offsetX,
      offsetY,
      drawW,
      drawH,
      undefined,
      lossless ? 'NONE' : 'FAST'
    );
  });

  const cleanName = filename.trim().endsWith('.pdf')
    ? filename.trim()
    : `${filename.trim() || 'scan'}.pdf`;

  pdf.save(cleanName);
}

export function getDefaultFilename(): string {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `scan-${yyyy}-${mm}-${dd}.pdf`;
}