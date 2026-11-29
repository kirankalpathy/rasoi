import { useCallback, useEffect, useState } from 'react';

const KEY = 'rasoi:pageSize';
const EVENT = 'rasoi:pageSize-change';
const PAGE_SIZE_VALUES = [5, 10, 15, 20, 30, 50] as const;
export const PAGE_SIZE_OPTIONS = PAGE_SIZE_VALUES.map((n) => ({ value: String(n), label: String(n) }));

function clampSize(n: number): number {
  if (!Number.isFinite(n) || n < 1) return 10;
  return Math.min(96, Math.floor(n));
}

function read(): number {
  try {
    const raw = localStorage.getItem(KEY);
    const n = raw ? Number.parseInt(raw, 10) : 10;
    return clampSize(n);
  } catch {
    return 10;
  }
}

export function usePageSize(): [number, (size: number) => void] {
  const [size, setSizeState] = useState<number>(read);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => { if (e.key === KEY) setSizeState(read()); };
    const onCustom = () => setSizeState(read());
    window.addEventListener('storage', onStorage);
    window.addEventListener(EVENT, onCustom);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener(EVENT, onCustom);
    };
  }, []);

  const setSize = useCallback((next: number) => {
    const clamped = clampSize(next);
    try { localStorage.setItem(KEY, String(clamped)); } catch { /* ignore */ }
    setSizeState(clamped);
    window.dispatchEvent(new Event(EVENT));
  }, []);

  return [size, setSize];
}
