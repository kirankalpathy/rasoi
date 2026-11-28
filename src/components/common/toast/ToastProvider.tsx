import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import { AlertCircle, CheckCircle2, Info, XCircle } from 'lucide-react';
import { palette } from '../../../theme/palette';
import { cn } from '../../../utils/cn';

type ToastType = 'success' | 'error' | 'warning' | 'info' | 'neutral';

interface ToastAction {
  label: string;
  icon?: ReactNode;
  onClick: () => void;
}

interface ToastOptions {
  action?: ToastAction;
  durationMs?: number;
  icon?: ReactNode;
}

interface ToastItem {
  id: number;
  type: ToastType;
  text: ReactNode;
  action?: ToastAction;
  icon?: ReactNode;
}

interface ToastApi {
  success: (text: ReactNode, options?: ToastOptions) => void;
  error: (text: ReactNode, options?: ToastOptions) => void;
  warning: (text: ReactNode, options?: ToastOptions) => void;
  info: (text: ReactNode, options?: ToastOptions) => void;
  neutral: (text: ReactNode, options?: ToastOptions) => void;
}

interface ToastContextValue {
  toast: ToastApi;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const MAX_TOASTS = 3;
const DURATION_MS = 3500;
const ACTION_DURATION_MS = 5000;

const STYLES: Record<ToastType, { bg: string; Icon: typeof CheckCircle2 }> = {
  success: { bg: palette.semanticLight.success, Icon: CheckCircle2 },
  error: { bg: palette.semanticLight.error, Icon: XCircle },
  warning: { bg: palette.semanticLight.warning, Icon: AlertCircle },
  info: { bg: palette.semanticLight.info, Icon: Info },
  neutral: { bg: '#3A3A3C', Icon: Info },
};

function ToastViewport({ items, onRemove }: { items: ToastItem[]; onRemove: (id: number) => void }) {
  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-6 z-[2000] flex flex-col items-center gap-2 px-4"
      aria-live="polite"
      aria-atomic="false"
    >
      {items.map((item) => {
        const { bg, Icon } = STYLES[item.type];
        const isNeutral = item.type === 'neutral';
        return (
          <div
            key={item.id}
            role="status"
            className={cn(
              'pointer-events-auto flex w-[min(420px,calc(100vw-32px))] min-w-[min(140px,calc(100vw-32px))] max-w-[min(420px,calc(100vw-32px))] items-center gap-2 rounded-[14px] px-3 py-2.5 shadow-rasoi-toast animate-fade-in',
              isNeutral
                ? 'border border-rasoi-ink/10 bg-white text-rasoi-ink dark:border-white/10 dark:bg-[var(--rasoi-dark-elevated,#243329)] dark:text-white'
                : 'text-white',
            )}
            style={{ backgroundColor: isNeutral ? undefined : bg, fontFamily: '"Inter Variable", Inter, system-ui, sans-serif' }}
          >
            {item.icon ?? <Icon size={18} className={cn('shrink-0', isNeutral && 'text-rasoi-ink/60 dark:text-white/70')} aria-hidden="true" />}
            <span className="max-h-[96px] min-w-0 flex-1 overflow-y-auto text-[0.8125rem] font-semibold leading-[1.35]">{item.text}</span>
            {item.action && (
              <button
                type="button"
                className={cn(
                  'ml-2 inline-flex shrink-0 items-center gap-1.5 rounded-md border px-2.5 py-1 text-[0.75rem] font-semibold transition-colors',
                  isNeutral
                    ? 'border-rasoi-ink/15 text-rasoi-ink hover:bg-rasoi-ink/[0.05] dark:border-white/20 dark:text-white dark:hover:bg-white/10'
                    : 'border-white/35 text-white hover:bg-white/15',
                )}
                onClick={() => {
                  item.action?.onClick();
                  onRemove(item.id);
                }}
              >
                {item.action.icon}
                {item.action.label}
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const idRef = useRef(0);
  const timersRef = useRef(new Map<number, number>());

  const remove = useCallback((id: number) => {
    const timer = timersRef.current.get(id);
    if (timer !== undefined) window.clearTimeout(timer);
    timersRef.current.delete(id);
    setItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const push = useCallback(
    (type: ToastType, text: ReactNode, options?: ToastOptions) => {
      const id = ++idRef.current;
      setItems((prev) => [...prev.slice(-(MAX_TOASTS - 1)), { id, type, text, action: options?.action, icon: options?.icon }]);
      const duration = options?.durationMs ?? (options?.action ? ACTION_DURATION_MS : DURATION_MS);
      const timer = window.setTimeout(() => remove(id), duration);
      timersRef.current.set(id, timer);
    },
    [remove],
  );

  const toast = useMemo<ToastApi>(
    () => ({
      success: (text, options) => push('success', text, options),
      error: (text, options) => push('error', text, options),
      warning: (text, options) => push('warning', text, options),
      info: (text, options) => push('info', text, options),
      neutral: (text, options) => push('neutral', text, options),
    }),
    [push],
  );

  const value = useMemo(() => ({ toast }), [toast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <ToastViewport items={items} onRemove={remove} />
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used inside ToastProvider.');
  return context;
}
