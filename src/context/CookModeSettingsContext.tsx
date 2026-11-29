import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { loadCookModeSettings, saveCookModeSettings, type CookModeSettings } from '../services/cookModeSettings';
import { useTheme } from '../theme/ThemeProvider';

interface CookModeSettingsContextValue {
  settings: CookModeSettings;
  update: (patch: Partial<CookModeSettings>) => void;
}

const CookModeSettingsContext = createContext<CookModeSettingsContextValue | null>(null);
const STORAGE_KEY = 'rasoi:cook-mode-settings';

export function CookModeSettingsProvider({ children }: { children: ReactNode }) {
  const { theme } = useTheme();
  const [settings, setSettings] = useState<CookModeSettings>(() => loadCookModeSettings(theme === 'dark' ? 'dark' : 'light'));

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== STORAGE_KEY) return;
      setSettings(loadCookModeSettings(theme === 'dark' ? 'dark' : 'light'));
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [theme]);

  const update = useCallback((patch: Partial<CookModeSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      saveCookModeSettings(next);
      return next;
    });
  }, []);

  const value = useMemo(() => ({ settings, update }), [settings, update]);
  return <CookModeSettingsContext.Provider value={value}>{children}</CookModeSettingsContext.Provider>;
}

export function useCookModeSettings(): CookModeSettingsContextValue {
  const ctx = useContext(CookModeSettingsContext);
  if (!ctx) throw new Error('useCookModeSettings must be used within CookModeSettingsProvider');
  return ctx;
}
