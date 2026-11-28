import { HeaderBarPosition, type AppSettings, type FontSize } from '../types';

export const HEADER_BAR_POSITION_KEY = 'rasoi:headerBarPosition';
export const CUSTOM_TITLE_BAR_KEY = 'rasoi:customTitleBarEnabled';
const SETTINGS_KEY = 'rasoi:settings';

export const DEFAULT_SETTINGS: AppSettings = {
  id: 'primary',
  colorMode: 'light',
  boldText: true,
  fontSize: 'medium',
  customTitleBarEnabled: true,
  headerBarPosition: HeaderBarPosition.Integrated,
};

const BOLD_FONT_WEIGHTS = {
  '--rasoi-font-weight-thin': '200',
  '--rasoi-font-weight-extralight': '300',
  '--rasoi-font-weight-light': '400',
  '--rasoi-font-weight-normal': '500',
  '--rasoi-font-weight-medium': '600',
  '--rasoi-font-weight-semibold': '700',
  '--rasoi-font-weight-bold': '800',
  '--rasoi-font-weight-extrabold': '900',
  '--rasoi-font-weight-black': '900',
} as const;

const NORMAL_FONT_WEIGHTS = {
  '--rasoi-font-weight-thin': '100',
  '--rasoi-font-weight-extralight': '200',
  '--rasoi-font-weight-light': '300',
  '--rasoi-font-weight-normal': '400',
  '--rasoi-font-weight-medium': '500',
  '--rasoi-font-weight-semibold': '600',
  '--rasoi-font-weight-bold': '700',
  '--rasoi-font-weight-extrabold': '800',
  '--rasoi-font-weight-black': '900',
} as const;

const TEXT_SCALE_VALUES: Record<FontSize, string> = {
  small: '1.00',
  medium: '1.06',
  large: '1.12',
};

function normalizeSettings(raw: Partial<AppSettings> | null | undefined): AppSettings {
  const colorMode = raw?.colorMode === 'system' || raw?.colorMode === 'dark' || raw?.colorMode === 'light'
    ? raw.colorMode
    : DEFAULT_SETTINGS.colorMode;
  const fontSize: FontSize = raw?.fontSize === 'small' || raw?.fontSize === 'large' ? raw.fontSize : 'medium';
  const headerBarPosition = raw?.headerBarPosition === HeaderBarPosition.Standalone
    ? HeaderBarPosition.Standalone
    : HeaderBarPosition.Integrated;
  return {
    id: 'primary',
    colorMode,
    boldText: typeof raw?.boldText === 'boolean' ? raw.boldText : DEFAULT_SETTINGS.boldText,
    fontSize,
    customTitleBarEnabled: typeof raw?.customTitleBarEnabled === 'boolean' ? raw.customTitleBarEnabled : DEFAULT_SETTINGS.customTitleBarEnabled,
    headerBarPosition,
  };
}

export function applySettings(settings: AppSettings): void {
  try {
    localStorage.setItem(HEADER_BAR_POSITION_KEY, settings.headerBarPosition ?? HeaderBarPosition.Integrated);
    localStorage.setItem(CUSTOM_TITLE_BAR_KEY, String(settings.customTitleBarEnabled ?? true));
    const fontWeights = settings.boldText === false ? NORMAL_FONT_WEIGHTS : BOLD_FONT_WEIGHTS;
    for (const [key, value] of Object.entries(fontWeights)) {
      document.documentElement.style.setProperty(key, value);
    }
    document.documentElement.style.setProperty('--rasoi-text-scale', TEXT_SCALE_VALUES[settings.fontSize] ?? TEXT_SCALE_VALUES.medium);
    window.dispatchEvent(new Event('rasoi:headerbarposition'));
    window.dispatchEvent(new Event('rasoi:customtitlebar'));
  } catch {
    // optional
  }
}

export async function loadSettings(): Promise<AppSettings> {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    const parsed = raw ? (JSON.parse(raw) as Partial<AppSettings>) : null;
    const settings = normalizeSettings(parsed);
    applySettings(settings);
    return settings;
  } catch {
    applySettings(DEFAULT_SETTINGS);
    return DEFAULT_SETTINGS;
  }
}

export async function saveSettings(patch: Omit<AppSettings, 'id'>): Promise<AppSettings> {
  const next = normalizeSettings({ ...patch, id: 'primary' });
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
  } catch {
    // optional
  }
  applySettings(next);
  return next;
}
