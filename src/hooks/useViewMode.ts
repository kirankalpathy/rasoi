import { useCallback, useEffect, useState } from 'react';

export type ViewMode = 'grid' | 'list';
const KEY = 'rasoi:viewMode';
const EVENT = 'rasoi:viewMode-change';

function read(): ViewMode {
  try {
    const v = localStorage.getItem(KEY);
    return v === 'list' ? 'list' : 'grid';
  } catch {
    return 'grid';
  }
}

export function useViewMode(): [ViewMode, (mode: ViewMode) => void] {
  const [mode, setModeState] = useState<ViewMode>(read);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => { if (e.key === KEY) setModeState(read()); };
    const onCustom = () => setModeState(read());
    window.addEventListener('storage', onStorage);
    window.addEventListener(EVENT, onCustom);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener(EVENT, onCustom);
    };
  }, []);

  const setMode = useCallback((next: ViewMode) => {
    try { localStorage.setItem(KEY, next); } catch { /* ignore */ }
    setModeState(next);
    window.dispatchEvent(new Event(EVENT));
  }, []);

  return [mode, setMode];
}
