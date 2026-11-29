export interface CookModeSettings {
  fontScale: number;
  theme: 'light' | 'dark';
  stayAwake: boolean;
  vegOnly: boolean;
}

const STORAGE_KEY = 'rasoi:cook-mode-settings';

export const DEFAULT_COOK_MODE_SETTINGS: CookModeSettings = {
  fontScale: 1,
  theme: 'light',
  stayAwake: true,
  vegOnly: false,
};

function clampFontScale(value: unknown): number {
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n)) return DEFAULT_COOK_MODE_SETTINGS.fontScale;
  return Math.min(1.4, Math.max(0.85, Math.round(n * 10) / 10));
}

export function loadCookModeSettings(fallbackTheme: 'light' | 'dark'): CookModeSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_COOK_MODE_SETTINGS, theme: fallbackTheme };
    const parsed = JSON.parse(raw) as Partial<CookModeSettings>;
    return {
      fontScale: clampFontScale(parsed.fontScale),
      theme: parsed.theme === 'dark' || parsed.theme === 'light' ? parsed.theme : fallbackTheme,
      stayAwake: typeof parsed.stayAwake === 'boolean' ? parsed.stayAwake : DEFAULT_COOK_MODE_SETTINGS.stayAwake,
      vegOnly: typeof parsed.vegOnly === 'boolean' ? parsed.vegOnly : DEFAULT_COOK_MODE_SETTINGS.vegOnly,
    };
  } catch {
    return { ...DEFAULT_COOK_MODE_SETTINGS, theme: fallbackTheme };
  }
}

export function saveCookModeSettings(settings: CookModeSettings): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // optional persistence
  }
}
