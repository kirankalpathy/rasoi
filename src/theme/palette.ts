/**
 * Central color palette for Rasoi.
 * Derived from the rasoi app icon - warm cream background with layered greens.
 */
export const palette = {
  primary: '#3A7D52',
  primaryHover: '#2F6A44',
  primaryActive: '#26593A',
  accent: '#8FC89A',
  ink: '#1C2A21',
  cream: '#F5F1E6',
  paper: '#FFFFFF',
  shell: '#FBFAF5',
  night: '#121812',
  darkSurface: '#1B221D',
  darkElevated: '#242D26',
  darkTableHeader: '#171E19',
  darkText: '#F2F5F1',
  lightTableHeader: '#F7F5EE',
  lightTableHover: '#F2F8F3',
  darkTableHover: '#243028',
  avatarOnPrimary: '#F7FBF8',
  onPrimary: '#F7FBF8',
  onError: '#FFF7F2',
  semanticLight: {
    info: '#1890FF',
    success: '#128937',
    warning: '#FA8C16',
    error: '#DB372D',
  },
  semanticDark: {
    info: '#3C9AE8',
    success: '#30B651',
    warning: '#F5A623',
    error: '#E5484D',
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
