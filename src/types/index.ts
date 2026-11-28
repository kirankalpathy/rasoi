export const Theme = {
  Light: 'light',
  Dark: 'dark',
} as const;
export type Theme = (typeof Theme)[keyof typeof Theme];

export const HeaderBarPosition = {
  Integrated: 'integrated',
  Standalone: 'standalone',
} as const;
export type HeaderBarPosition = (typeof HeaderBarPosition)[keyof typeof HeaderBarPosition];

export type FontSize = 'small' | 'medium' | 'large';

export interface AppSettings {
  id: 'primary';
  colorMode: 'system' | 'light' | 'dark';
  boldText: boolean;
  fontSize: FontSize;
  customTitleBarEnabled: boolean;
  headerBarPosition: HeaderBarPosition;
}
