import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { Outlet, useLocation, useNavigate, useNavigationType } from 'react-router-dom';
import UniversalSearch from '../common/UniversalSearch';
import { Button, Tooltip } from 'antd';
import { AArrowDown, AArrowUp, ArrowLeft, Check, Menu, Moon, PanelLeft, PanelLeftClose, Sun, X } from 'lucide-react';
import { isTauri } from '@tauri-apps/api/core';
import { useI18n } from '../../i18n';
import { useToast } from '../common/toast/ToastProvider';
import FoodLabelIndicator from '../common/FoodLabelIndicator';
import { cn } from '../../utils/cn';
import { useTheme } from '../../theme/ThemeProvider';
import { useSettings } from '../../context/SettingsContext';
import { useCookModeSettings } from '../../context/CookModeSettingsContext';
import { HeaderBarPosition } from '../../types';
import Sidebar from './Sidebar';
import Header from './Header';
import { RASOI_TITLEBAR_HEIGHT, RASOI_TITLEBAR_SLOT_ID } from './TitleBar';

const SIDEBAR_KEY = 'rasoi:sidebar';

function readCollapsed(): boolean {
  try { return localStorage.getItem(SIDEBAR_KEY) === 'collapsed'; } catch { return false; }
}

function locationKey(pathname: string, search: string): string {
  return `${pathname}${search || ''}`;
}

export default function Layout() {
  const [collapsed, setCollapsed] = useState(readCollapsed);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const navigationType = useNavigationType();
  const { t } = useI18n();
  const { toast } = useToast();
  const { theme } = useTheme();
  const { settings, updateSettings } = useSettings();
  const { settings: cookSettings, update: updateCookSettings } = useCookModeSettings();
  const historyRef = useRef<string[]>([]);
  const skipPushRef = useRef(false);
  const [canGoBack, setCanGoBack] = useState(false);

  const loc = locationKey(location.pathname, location.search);

  useEffect(() => {
    if (skipPushRef.current) {
      skipPushRef.current = false;
      setCanGoBack(historyRef.current.length > 1);
      return;
    }
    if (navigationType === 'POP') {
      const stack = historyRef.current;
      const idx = stack.lastIndexOf(loc);
      if (idx >= 0 && idx < stack.length - 1) {
        historyRef.current = stack.slice(0, idx + 1);
      } else if (stack[stack.length - 1] !== loc) {
        historyRef.current.push(loc);
      }
    } else if (historyRef.current[historyRef.current.length - 1] !== loc) {
      historyRef.current.push(loc);
    }
    setCanGoBack(historyRef.current.length > 1);
  }, [loc, navigationType]);

  useEffect(() => { setMobileOpen(false); }, [location.pathname]);

  useEffect(() => {
    try { localStorage.setItem(SIDEBAR_KEY, collapsed ? 'collapsed' : 'expanded'); } catch { /* optional */ }
    document.documentElement.classList.toggle('rasoi-sidebar-collapsed', collapsed);
  }, [collapsed]);

  useEffect(() => {
    if (!mobileOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previous; };
  }, [mobileOpen]);

  const handleBack = () => {
    if (historyRef.current.length > 1) {
      historyRef.current.pop();
      const prev = historyRef.current[historyRef.current.length - 1];
      if (prev) {
        skipPushRef.current = true;
        navigate(prev);
        setCanGoBack(historyRef.current.length > 1);
      }
      return;
    }
    if (window.history.length > 1) navigate(-1);
  };

  const isTauriApp = isTauri();
  const hasTitleBar = isTauriApp && (settings.customTitleBarEnabled ?? true);
  const titleBarOffset = hasTitleBar ? RASOI_TITLEBAR_HEIGHT : 0;
  const isIntegratedHeader = hasTitleBar && (settings.headerBarPosition ?? HeaderBarPosition.Integrated) === HeaderBarPosition.Integrated;

  const handleToggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    void updateSettings({ colorMode: next });
  };

  const [titleBarSlot, setTitleBarSlot] = useState<HTMLElement | null>(null);
  useEffect(() => {
    if (!isIntegratedHeader) {
      setTitleBarSlot(null);
      return;
    }
    const update = () => setTitleBarSlot(document.getElementById(RASOI_TITLEBAR_SLOT_ID));
    update();
    const raf = requestAnimationFrame(update);
    return () => cancelAnimationFrame(raf);
  });

  const titleBarControls = isIntegratedHeader && titleBarSlot ? createPortal(
    <div data-tauri-drag-region="deep" className="grid h-full w-full grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-1">
      <div className="flex min-w-0 items-center justify-start gap-1 overflow-hidden">
        <Tooltip title={t(mobileOpen ? 'nav.close' : 'nav.open')}>
          <Button
            type="text"
            size="small"
            className="lg:hidden !h-7 !w-7 !min-w-0"
            aria-label={t(mobileOpen ? 'nav.close' : 'nav.open')}
            icon={mobileOpen ? <X size={16} /> : <Menu size={16} />}
            onClick={() => setMobileOpen((open) => !open)}
          />
        </Tooltip>
        <Tooltip title={t(collapsed ? 'nav.expand' : 'nav.collapse')}>
          <Button
            type="text"
            size="small"
            className="hidden !h-7 !w-7 !min-w-0 lg:inline-flex"
            aria-label={t(collapsed ? 'nav.expand' : 'nav.collapse')}
            icon={collapsed ? <PanelLeft size={16} /> : <PanelLeftClose size={16} />}
            onClick={() => setCollapsed((value) => !value)}
          />
        </Tooltip>
        <Tooltip title={t('common.back')}>
          <Button
            type="text"
            size="small"
            aria-label={t('common.back')}
            icon={<ArrowLeft size={16} />}
            onClick={handleBack}
            disabled={!canGoBack}
            className={cn('!h-7 !w-7 !min-w-0', !canGoBack && 'opacity-40')}
          />
        </Tooltip>
      </div>

      <div className="flex min-w-0 items-center justify-center gap-2 px-2">
        <UniversalSearch className="max-w-[44rem]" />
      </div>

      <div className="flex min-w-0 items-center justify-end gap-1">
        <div className="inline-flex shrink-0 items-center rounded-full border border-rasoi-ink/10 bg-white/70 p-0.5 dark:border-white/15 dark:bg-white/10" role="group" aria-label={t('cookMode.vegOnly')}>
          <button
            type="button"
            onClick={() => { if (!cookSettings.vegOnly) { updateCookSettings({ vegOnly: true }); toast.neutral(t('vegOnly.toast.enabled'), { icon: <FoodLabelIndicator state="veg" size={18} /> }); } }}
            className={cn('inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium transition-all duration-200 ease-out active:scale-[0.97]', cookSettings.vegOnly ? 'bg-rasoi-success-accent text-white shadow-sm' : 'text-rasoi-ink/60 hover:text-rasoi-ink dark:text-white/60 dark:hover:text-white')}
          >
            <span className="inline-flex items-center gap-1"><FoodLabelIndicator state="veg" size={12} />{t('cookMode.vegOnly')}</span>
          </button>
          <button
            type="button"
            onClick={() => { if (cookSettings.vegOnly) { updateCookSettings({ vegOnly: false }); toast.neutral(t('vegOnly.toast.disabled'), { icon: <Check size={18} className="text-emerald-500" /> }); } }}
            className={cn('rounded-full px-2 py-0.5 text-[11px] font-medium transition-all duration-200 ease-out active:scale-[0.97]', !cookSettings.vegOnly ? 'bg-rasoi-primary text-rasoi-on-primary shadow-sm' : 'text-rasoi-ink/60 hover:text-rasoi-ink dark:text-white/60 dark:hover:text-white')}
          >
            {t('cookMode.allIngredients')}
          </button>
        </div>
        <Tooltip title="Decrease font size">
          <Button
            type="text"
            size="small"
            aria-label="Decrease font size"
            icon={<AArrowDown size={16} />}
            disabled={(settings.fontSize ?? 'medium') === 'small'}
            onClick={() => {
              const order = ['small', 'medium', 'large'] as const;
              const current = settings.fontSize ?? 'medium';
              const idx = order.indexOf(current);
              if (idx > 0) void updateSettings({ fontSize: order[idx - 1]! });
            }}
            className="!h-7 !w-7 !min-w-0 shrink-0"
          />
        </Tooltip>
        <Tooltip title="Increase font size">
          <Button
            type="text"
            size="small"
            aria-label="Increase font size"
            icon={<AArrowUp size={16} />}
            disabled={(settings.fontSize ?? 'medium') === 'large'}
            onClick={() => {
              const order = ['small', 'medium', 'large'] as const;
              const current = settings.fontSize ?? 'medium';
              const idx = order.indexOf(current);
              if (idx < order.length - 1) void updateSettings({ fontSize: order[idx + 1]! });
            }}
            className="!h-7 !w-7 !min-w-0 shrink-0"
          />
        </Tooltip>
        <Tooltip title={t(theme === 'dark' ? 'theme.toLight' : 'theme.toDark')}>
          <Button
            type="text"
            size="small"
            aria-label={t(theme === 'dark' ? 'theme.toLight' : 'theme.toDark')}
            icon={theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
            onClick={handleToggleTheme}
            className="!h-7 !w-7 !min-w-0 shrink-0"
          />
        </Tooltip>
      </div>
    </div>,
    titleBarSlot,
  ) : null;

  return (
    <div
      className={cn(
        'bg-rasoi-paper text-rasoi-ink dark:bg-rasoi-night dark:text-rasoi-dark-text',
        isTauriApp ? 'h-screen overflow-hidden' : 'min-h-screen',
      )}
      style={hasTitleBar ? ({ ['--rasoi-titlebar-height' as string]: `${titleBarOffset}px` } as CSSProperties) : undefined}
    >
      <div className="print:hidden">{titleBarControls}</div>
      <div className="print:hidden"><Sidebar
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        onToggleCollapse={() => setCollapsed((value) => !value)}
        onCloseMobile={() => setMobileOpen(false)}
        topOffset={titleBarOffset}
        showCollapseButton={!isIntegratedHeader}
      /></div>

      {mobileOpen && (
        <button
          type="button"
          aria-label={t('nav.close')}
          className="rasoi-fade-in fixed inset-x-0 bottom-0 z-40 bg-rasoi-ink/45 backdrop-blur-[2px] lg:hidden print:hidden"
          style={{ top: titleBarOffset }}
          onClick={() => setMobileOpen(false)}
        />
      )}

      <div
        className={cn(
          'flex flex-col transition-[padding] duration-200',
          isTauriApp ? 'h-full overflow-hidden' : 'min-h-screen',
          collapsed ? 'lg:pl-[68px]' : 'lg:pl-[252px]',
        )}
      >
        <div className="relative flex min-h-0 flex-1 flex-col">
          {!isIntegratedHeader && (
            <div className="absolute inset-x-0 z-[200] print:hidden" style={{ top: titleBarOffset }}>
              <Header
                onOpenSidebar={() => setMobileOpen(true)}
                onBack={handleBack}
                canGoBack={canGoBack}
              />
            </div>
          )}

          <div className="flex-1 overflow-y-auto">
            <main
              className={cn(
                'mx-auto w-full max-w-[1440px] px-4 pb-6 sm:px-6 sm:pb-6 lg:px-8 lg:pb-8',
                hasTitleBar && isIntegratedHeader
                  ? 'pt-[calc(var(--rasoi-titlebar-height)+1.5rem)] lg:pt-[calc(var(--rasoi-titlebar-height)+2rem)]'
                  : hasTitleBar
                    ? 'pt-[calc(var(--rasoi-titlebar-height)+4.75rem)] lg:pt-[calc(var(--rasoi-titlebar-height)+5rem)]'
                    : 'pt-[4.75rem] lg:pt-[5rem]',
              )}
            >
              <div key={location.pathname} className="rasoi-fade-in">
                <Outlet />
              </div>
            </main>
          </div>
        </div>
      </div>
    </div>
  );
}
