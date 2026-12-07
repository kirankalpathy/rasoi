import { useEffect, useState } from 'react';
import { Copy, Minus, Square, X } from 'lucide-react';
import { isTauri } from '@tauri-apps/api/core';
import { getCurrentWindow } from '@tauri-apps/api/window';
import { COOK_MODE_EVENT, COOK_MODE_HTML_CLASS } from '../../utils/cookMode';

const TITLEBAR_HEIGHT = 36;
export const RASOI_TITLEBAR_HEIGHT = TITLEBAR_HEIGHT;
export const RASOI_TITLEBAR_SLOT_ID = 'rasoi-titlebar-slot';
const HEADER_BAR_POSITION_KEY = 'rasoi:headerBarPosition';
const CUSTOM_TITLE_BAR_KEY = 'rasoi:customTitleBarEnabled';

function isMacPlatform() {
  if (typeof navigator === 'undefined') return false;
  const nav = navigator as Navigator & { userAgentData?: { platform?: string } };
  const platform = nav.userAgentData?.platform ?? navigator.platform ?? navigator.userAgent;
  return /mac/i.test(platform);
}

function getPlatformInsets() {
  if (isMacPlatform()) return { left: 78, right: 12 };
  return { left: 12, right: 138 };
}

function readHeaderBarPosition(): 'integrated' | 'standalone' {
  try {
    return localStorage.getItem(HEADER_BAR_POSITION_KEY) === 'standalone' ? 'standalone' : 'integrated';
  } catch {
    return 'integrated';
  }
}

function readCustomTitleBarEnabled(): boolean {
  try {
    return localStorage.getItem(CUSTOM_TITLE_BAR_KEY) !== 'false';
  } catch {
    return true;
  }
}

function runWindowAction(action: () => Promise<void>) {
  void action().catch((error) => console.error('Window action failed', error));
}

export default function TitleBar() {
  const tauri = isTauri();
  const insets = getPlatformInsets();
  const [headerBarPosition, setHeaderBarPosition] = useState<'integrated' | 'standalone'>(readHeaderBarPosition);
  const [customTitleBar, setCustomTitleBar] = useState(readCustomTitleBarEnabled);
  const [isMaximized, setIsMaximized] = useState(false);
  const [cookMode, setCookMode] = useState(() => document.documentElement.classList.contains(COOK_MODE_HTML_CLASS));
  const mac = isMacPlatform();

  useEffect(() => {
    const sync = () => {
      const isCookRoute = /^#\/recipes\/[^/]+\/cook\/?$/.test(window.location.hash);
      if (!isCookRoute && document.documentElement.classList.contains(COOK_MODE_HTML_CLASS)) {
        document.documentElement.classList.remove(COOK_MODE_HTML_CLASS);
      }
      const next = document.documentElement.classList.contains(COOK_MODE_HTML_CLASS);
      setCookMode((prev) => (prev === next ? prev : next));
    };
    sync();
    window.addEventListener('hashchange', sync);
    window.addEventListener(COOK_MODE_EVENT, sync as EventListener);
    return () => {
      window.removeEventListener('hashchange', sync);
      window.removeEventListener(COOK_MODE_EVENT, sync as EventListener);
    };
  }, []);

  useEffect(() => {
    const sync = () => setHeaderBarPosition(readHeaderBarPosition());
    sync();
    window.addEventListener('storage', sync);
    window.addEventListener('rasoi:headerbarposition', sync as EventListener);
    return () => {
      window.removeEventListener('storage', sync);
      window.removeEventListener('rasoi:headerbarposition', sync as EventListener);
    };
  }, []);

  useEffect(() => {
    const sync = () => setCustomTitleBar(readCustomTitleBarEnabled());
    sync();
    window.addEventListener('storage', sync);
    window.addEventListener('rasoi:customtitlebar', sync as EventListener);
    return () => {
      window.removeEventListener('storage', sync);
      window.removeEventListener('rasoi:customtitlebar', sync as EventListener);
    };
  }, []);

  useEffect(() => {
    if (!tauri) return;
    const appWindow = getCurrentWindow();
    const apply = async () => {
      try {
        if (customTitleBar) {
          if (mac) {
            await appWindow.setTitleBarStyle('overlay');
            await appWindow.setDecorations(true);
          } else {
            await appWindow.setDecorations(false);
          }
        } else {
          await appWindow.setDecorations(true);
          if (mac) await appWindow.setTitleBarStyle('visible');
        }
      } catch (error) {
        console.error('Failed to apply title bar style', error);
      }
    };
    void apply();
  }, [tauri, mac, customTitleBar]);

  useEffect(() => {
    if (!tauri || mac || !customTitleBar) return;
    const appWindow = getCurrentWindow();
    let unlisten: (() => void) | undefined;
    const sync = async () => {
      try { setIsMaximized(await appWindow.isMaximized()); } catch { /* ignore */ }
    };
    void sync();
    void appWindow.onResized(() => void sync()).then((fn) => { unlisten = fn; });
    return () => { unlisten?.(); };
  }, [tauri, mac, customTitleBar]);

  useEffect(() => {
    if (!tauri) return;
    const root = document.documentElement;
    if (customTitleBar && !cookMode) {
      root.style.setProperty('--rasoi-titlebar-height', `${TITLEBAR_HEIGHT}px`);
      root.classList.add('has-rasoi-titlebar');
    } else {
      root.style.removeProperty('--rasoi-titlebar-height');
      root.classList.remove('has-rasoi-titlebar');
    }
    return () => {
      root.style.removeProperty('--rasoi-titlebar-height');
      root.classList.remove('has-rasoi-titlebar');
    };
  }, [tauri, customTitleBar, cookMode]);

  useEffect(() => {
    if (!tauri) return;
    void getCurrentWindow().setTitle('Rasoi').catch((error) => {
      console.error('Failed to set window title', error);
    });
  }, [tauri]);

  if (!tauri || !customTitleBar || cookMode) return null;

  const showIntegratedSlot = headerBarPosition === 'integrated';
  const appWindow = getCurrentWindow();

  const windowControls = !mac ? (
    <div data-no-drag data-tauri-drag-region="false" className="absolute right-0 top-0 flex h-full items-stretch">
      <button
        type="button"
        aria-label="Minimize"
        title="Minimize"
        className="inline-flex h-full w-[46px] items-center justify-center text-rasoi-ink/70 transition-colors hover:bg-rasoi-ink/[0.06] hover:text-rasoi-ink dark:text-white/70 dark:hover:bg-white/[0.08] dark:hover:text-white"
        onClick={() => runWindowAction(() => appWindow.minimize())}
      >
        <Minus size={14} />
      </button>
      <button
        type="button"
        aria-label={isMaximized ? 'Restore' : 'Maximize'}
        title={isMaximized ? 'Restore' : 'Maximize'}
        className="inline-flex h-full w-[46px] items-center justify-center text-rasoi-ink/70 transition-colors hover:bg-rasoi-ink/[0.06] hover:text-rasoi-ink dark:text-white/70 dark:hover:bg-white/[0.08] dark:hover:text-white"
        onClick={() => runWindowAction(() => appWindow.toggleMaximize())}
      >
        {isMaximized ? <Copy size={13} /> : <Square size={12} />}
      </button>
      <button
        type="button"
        aria-label="Close"
        className="inline-flex h-full w-[46px] items-center justify-center text-rasoi-ink/70 transition-colors hover:bg-red-500/90 hover:text-white dark:text-white/70"
        onClick={() => runWindowAction(() => appWindow.close())}
      >
        <X size={15} />
      </button>
    </div>
  ) : null;

  return (
    <div
      data-tauri-drag-region="deep"
      className="rasoi-no-print print:hidden fixed inset-x-0 top-0 z-[500] flex h-9 select-none items-center border-b border-rasoi-ink/[0.07] bg-rasoi-shell/95 text-rasoi-ink backdrop-blur-sm dark:border-white/[0.07] dark:bg-rasoi-dark-surface/95 dark:text-rasoi-dark-text"
      style={{ height: TITLEBAR_HEIGHT }}
    >
      {showIntegratedSlot ? (
        <div
          id={RASOI_TITLEBAR_SLOT_ID}
          className="relative flex h-full w-full items-center"
          style={{ paddingLeft: insets.left, paddingRight: insets.right }}
        />
      ) : (
        <div
          className="flex h-full min-w-0 flex-1 items-center justify-center gap-2"
          style={{ paddingLeft: insets.left, paddingRight: insets.right }}
        >
          <img src="/rasoi-icon-color.svg" alt="" aria-hidden="true" className="h-4 w-4 shrink-0 rounded-[3px]" draggable={false} />
          <span className="truncate font-mono text-[0.6875rem] font-medium tracking-wide text-rasoi-ink/70 dark:text-white/70">
            Rasoi
          </span>
        </div>
      )}
      {windowControls}
    </div>
  );
}
