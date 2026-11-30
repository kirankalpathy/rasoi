import type { CSSProperties } from 'react';

function hexToRgb(hex: string): [number, number, number] | null {
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex.trim());
  if (!m) return null;
  return [parseInt(m[1]!, 16), parseInt(m[2]!, 16), parseInt(m[3]!, 16)];
}

export function getTagColorProps(color: string): { color?: string; style?: CSSProperties } {
  if (!color || color === 'default') return { color: 'default' };
  if (!color.startsWith('#')) return { color }; // AntD preset - good contrast
  const rgb = hexToRgb(color);
  if (!rgb) return { color };
  const [r, g, b] = rgb;
  // Light pastel background, darker text for readability in light mode
  const mix = (c: number, alpha = 0.14) => Math.round(255 * (1 - alpha) + c * alpha);
  const darken = (c: number) => Math.max(0, Math.round(c * 0.72));
  return {
    style: {
      backgroundColor: `rgb(${mix(r)}, ${mix(g)}, ${mix(b)})`,
      borderColor: `rgb(${mix(r, 0.28)}, ${mix(g, 0.28)}, ${mix(b, 0.28)})`,
      color: `rgb(${darken(r)}, ${darken(g)}, ${darken(b)})`,
    },
  };
}


const TAG_PALETTE = [
  '#E05A47', '#E58A2E', '#D4A017', '#5BA55B', '#2BA6A0',
  '#4A90D9', '#7B68C8', '#D05F8F', '#8B6E4E', '#5B7FA5',
  '#C75B39', '#3D9E6E', '#7A8B3D', '#B05CA0', '#4B8B9E',
];

export function getDeterministicTagColor(name: string): string {
  let hash = 0;
  const str = name.trim().toLowerCase();
  for (let i = 0; i < str.length; i++) hash = (hash * 31 + str.charCodeAt(i)) | 0;
  return TAG_PALETTE[Math.abs(hash) % TAG_PALETTE.length]!;
}
