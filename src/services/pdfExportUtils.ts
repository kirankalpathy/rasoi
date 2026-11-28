import dayjs from 'dayjs';
import { jsPDF } from 'jspdf';

export function exportDateTimeLabel(): string {
  const now = dayjs();
  return `${now.format('DD/MM/YYYY')} - ${now.format('hh:mm:ss A')}`;
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

let interFontsPromise: Promise<{ regular: string; bold: string } | null> | null = null;

async function loadInterFonts(): Promise<{ regular: string; bold: string } | null> {
  if (!interFontsPromise) {
    interFontsPromise = (async () => {
      try {
        const [regRes, boldRes] = await Promise.all([
          fetch('/fonts/inter/Inter-Regular.ttf'),
          fetch('/fonts/inter/Inter-Bold.ttf'),
        ]);
        if (!regRes.ok || !boldRes.ok) return null;
        const [regBuf, boldBuf] = await Promise.all([regRes.arrayBuffer(), boldRes.arrayBuffer()]);
        return { regular: arrayBufferToBase64(regBuf), bold: arrayBufferToBase64(boldBuf) };
      } catch {
        return null;
      }
    })();
  }
  return interFontsPromise;
}

export async function registerInterFont(doc: jsPDF): Promise<string> {
  const fonts = await loadInterFonts();
  if (!fonts) return 'helvetica';
  doc.addFileToVFS('Inter-Regular.ttf', fonts.regular);
  doc.addFont('Inter-Regular.ttf', 'Inter', 'normal');
  doc.addFileToVFS('Inter-Bold.ttf', fonts.bold);
  doc.addFont('Inter-Bold.ttf', 'Inter', 'bold');
  return 'Inter';
}

export async function loadLogoDataUrl(url: string): Promise<{ dataUrl: string; width: number; height: number } | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const svgText = await res.text();
    const blob = new Blob([svgText], { type: 'image/svg+xml;charset=utf-8' });
    const objectUrl = URL.createObjectURL(blob);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = () => reject(new Error('logo load failed'));
        image.src = objectUrl;
      });
      const scale = 2;
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      return { dataUrl: canvas.toDataURL('image/png'), width: img.naturalWidth || canvas.width / scale, height: img.naturalHeight || canvas.height / scale };
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  } catch {
    return null;
  }
}

export type Rgb = [number, number, number];

export function drawRoundedRect(
  doc: jsPDF,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: Rgb,
  stroke?: Rgb,
) {
  doc.setFillColor(...fill);
  if (stroke) doc.setDrawColor(...stroke);
  else doc.setDrawColor(...fill);
  doc.setLineWidth(stroke ? 0.6 : 0);
  doc.roundedRect(x, y, w, h, r, r, stroke ? 'FD' : 'F');
}

export function sanitizeFileNamePart(value: string): string {
  if (!value) return 'Recipe';
  let sanitized = value.replace(/[\\/:*?"<>|%#^&{}[\]`;=+~]/g, '_').replace(/_+/g, '_').replace(/^[_.\s]+|[_.\s]+$/g, '');
  if (!sanitized) sanitized = 'Recipe';
  return sanitized.length > 100 ? sanitized.substring(0, 100) : sanitized;
}
