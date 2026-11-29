/**
 * Central color palette for Rasoi.
 * #54290C brand primary (light) with warm caramel-terracotta lift in dark mode.
 */
export const palette = {
  primary: '#54290C',
  primaryHover: '#6E3712',
  primaryActive: '#3D1D08',
  primaryDark: '#D9823B',
  primaryDarkHover: '#E89652',
  primaryDarkActive: '#BF6D2A',
  accent: '#D46515',
  ink: '#2A1406',
  cream: '#F6EFE3',
  paper: '#FFFFFF',
  shell: '#FAF6F0',
  night: '#14100E',
  darkSurface: '#1D1714',
  darkElevated: '#261E1A',
  darkTableHeader: '#191310',
  darkText: '#F6EFE8',
  lightTableHeader: '#F5EFE6',
  lightTableHover: '#F4EAE0',
  darkTableHover: '#2B2019',
  avatarOnPrimary: '#FFFFFF',
  onPrimary: '#FFFFFF',
  onPrimaryDark: '#1C0D04',
  onError: '#FFF7F2',
  semanticLight: {
    info: '#D46515',
    success: '#5E8B22',
    warning: '#D9820B',
    error: '#C62828',
  },
  semanticDark: {
    info: '#EB7C1E',
    success: '#80B134',
    warning: '#F7AE34',
    error: '#EF5350',
  },
} as const;

export function alpha(hex: string, a: number): string {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}
