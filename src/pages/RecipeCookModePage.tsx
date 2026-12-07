import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { App, Tooltip } from 'antd';
import { useNavigate, useParams } from 'react-router-dom';
import {
  AArrowDown,
  AArrowUp,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Coffee,
  CookingPot,
  ListChecks,
  LogOut,
  Minus,
  Moon,
  PartyPopper,
  Play,
  Plus,
  RotateCcw,
  Star,
  Sun,
  Users,
} from 'lucide-react';
import { getRecipe } from '../services/recipes';
import type { Recipe } from '../types/recipe';
import { MEASURE_OPTIONS } from '../config/recipeConfig';
import { cn } from '../utils/cn';
import MarkdownText from '../components/common/MarkdownText';
import { useTheme } from '../theme/ThemeProvider';
import { useI18n } from '../i18n';
import { setCookModeActive } from '../utils/cookMode';
import { loadCookModeSettings, saveCookModeSettings } from '../services/cookModeSettings';
import { recordRecipeCooked } from '../services/cookHistory';
import { useCookModeSettings } from '../context/CookModeSettingsContext';
import RecipeImagePlaceholder from '../components/common/RecipeImagePlaceholder';
import StatCard from '../components/common/StatCard';
import { scaleQuantity } from '../utils/quantity';

type Phase = 'intro' | 'ingredients' | 'steps' | 'complete';

function requestFullscreen() {
  const el = document.documentElement;
  if (el.requestFullscreen) void el.requestFullscreen().catch(() => {});
}

function exitFullscreen() {
  if (document.fullscreenElement && document.exitFullscreen) {
    void document.exitFullscreen().catch(() => {});
  }
}

function formatElapsedMMSS(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function formatElapsedLong(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const parts: string[] = [];
  if (h > 0) parts.push(`${h} hr`);
  if (m > 0 || h > 0) parts.push(`${m} min`);
  parts.push(`${s} sec`);
  return parts.join(' ');
}

// quantity formatting via utils/quantity

export default function RecipeCookModePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { theme: appTheme } = useTheme();
  const initialCookSettings = useMemo(() => loadCookModeSettings(appTheme), [appTheme]);
  const [cookTheme, setCookTheme] = useState<'light' | 'dark'>(initialCookSettings.theme);
  const { modal } = App.useApp();
  const { t } = useI18n();
  const { settings: sharedCookSettings } = useCookModeSettings();
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase>('intro');
  const [checked, setChecked] = useState<Record<number, boolean>>({});
  const [stepIndex, setStepIndex] = useState(0);
  const [animKey, setAnimKey] = useState(0);
  const [stayAwake, setStayAwake] = useState(initialCookSettings.stayAwake);
  const wakeLockRef = useRef<any>(null);
  const baseTextScaleRef = useRef<string | null>(null);
  const [now, setNow] = useState(() => new Date());
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [endedAt, setEndedAt] = useState<number | null>(null);
  const [cookFontScale, setCookFontScale] = useState(initialCookSettings.fontScale);
  const [displayServings, setDisplayServings] = useState<number>(1);
  const [isExiting, setIsExiting] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      if (!id) return;
      try {
        setLoading(true);
        const data = await getRecipe(id);
        if (!alive) return;
        setRecipe(data);
        setError(null);
      } catch (e) {
        if (!alive) return;
        setError(e instanceof Error ? e.message : t('cookMode.loadError', { recipe: recipe?.name ?? id ?? '' }));
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [id]);

  useEffect(() => {
    requestFullscreen();
    setCookModeActive(true);
    return () => {
      exitFullscreen();
      setCookModeActive(false);
    };
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (recipe) setDisplayServings(Math.max(1, recipe.servings || 1));
  }, [recipe?.id, recipe?.servings]);

  useEffect(() => {
    const root = document.documentElement;
    const prevDark = root.classList.contains('dark');
    const prevScheme = root.style.colorScheme;
    const meta = document.querySelector('meta[name="theme-color"]');
    const prevMeta = meta?.getAttribute('content') ?? null;
    root.classList.toggle('dark', cookTheme === 'dark');
    root.style.colorScheme = cookTheme;
    if (meta) meta.setAttribute('content', cookTheme === 'dark' ? '#14100E' : '#FFFFFF');
    return () => {
      root.classList.toggle('dark', prevDark);
      root.style.colorScheme = prevScheme;
      if (meta && prevMeta) meta.setAttribute('content', prevMeta);
    };
  }, [cookTheme]);

  useEffect(() => {
    saveCookModeSettings({ fontScale: cookFontScale, theme: cookTheme, stayAwake, vegOnly: sharedCookSettings.vegOnly });
  }, [cookFontScale, cookTheme, stayAwake, sharedCookSettings.vegOnly]);

  useEffect(() => {
    let cancelled = false;
    const requestWakeLock = async () => {
      try {
        const nav = navigator as any;
        if (!stayAwake || document.visibilityState !== 'visible' || !nav.wakeLock?.request) return;
        if (wakeLockRef.current) return;
        const sentinel = await nav.wakeLock.request('screen');
        if (cancelled) {
          await sentinel.release().catch(() => {});
          return;
        }
        wakeLockRef.current = sentinel;
        sentinel.addEventListener?.('release', () => {
          if (wakeLockRef.current === sentinel) wakeLockRef.current = null;
        });
      } catch {
        // Wake lock unsupported or denied; ignore gracefully.
      }
    };
    const releaseWakeLock = async () => {
      try {
        await wakeLockRef.current?.release?.();
      } catch {
        /* ignore */
      }
      wakeLockRef.current = null;
    };

    if (stayAwake) void requestWakeLock();
    else void releaseWakeLock();

    const onVisibility = () => {
      if (stayAwake && document.visibilityState === 'visible') void requestWakeLock();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVisibility);
      void releaseWakeLock();
    };
  }, [stayAwake]);

  useEffect(() => {
    const root = document.documentElement;
    if (baseTextScaleRef.current == null) {
      baseTextScaleRef.current =
        root.style.getPropertyValue('--rasoi-text-scale') ||
        getComputedStyle(root).getPropertyValue('--rasoi-text-scale') ||
        '1.06';
    }
    const base = parseFloat(baseTextScaleRef.current) || 1.06;
    root.style.setProperty('--rasoi-text-scale', String(base * cookFontScale));
    return () => {
      if (baseTextScaleRef.current != null) {
        root.style.setProperty('--rasoi-text-scale', baseTextScaleRef.current);
      }
    };
  }, [cookFontScale]);

  const ingredients = recipe?.ingredients ?? [];
  const steps = recipe?.steps ?? [];
  const requiredIndices = useMemo(() => ingredients.map((r, i) => (r.isOptional ? -1 : i)).filter((i) => i >= 0), [ingredients]);

  const allChecked = useMemo(
    () => requiredIndices.length === 0 || requiredIndices.every((i) => checked[i]),
    [requiredIndices, checked],
  );
  const mainIndices = useMemo(
    () => ingredients.map((r, i) => (r.isMainIngredient && !r.isOptional ? i : -1)).filter((i) => i >= 0),
    [ingredients],
  );
  const allMainChecked = useMemo(
    () => (mainIndices.length === 0 ? allChecked : mainIndices.every((i) => checked[i])),
    [mainIndices, allChecked, checked],
  );
  const canProceed = allMainChecked;
  const checkedCount = useMemo(() => requiredIndices.filter((i) => checked[i]).length, [requiredIndices, checked]);
  const requiredCount = requiredIndices.length;

  const goPhase = useCallback((next: Phase) => {
    setAnimKey((k) => k + 1);
    setPhase(next);
    if (next === 'complete') {
      setEndedAt((prev) => prev ?? Date.now());
      if (id) recordRecipeCooked(id);
    }
  }, [id]);

  const closeCookMode = useCallback(() => {
    if (isExiting) return;
    setIsExiting(true);
    window.setTimeout(() => {
      setCookModeActive(false);
      exitFullscreen();
      if (id) navigate(`/recipes/${id}`);
      else navigate('/recipes');
    }, 220);
  }, [id, navigate, isExiting]);

  const requestExit = useCallback(() => {
    modal.confirm({
      title: t('cookMode.exitTitle'),
      content: t('cookMode.exitConfirm'),
      okText: t('cookMode.exitOk'),
      cancelText: t('cookMode.exitCancel'),
      centered: true,
      onOk: () => closeCookMode(),
    });
  }, [modal, closeCookMode, t]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        requestExit();
        return;
      }
      if (phase !== 'steps') return;
      if (e.key === 'ArrowRight' || e.key === 'Enter') {
        e.preventDefault();
        setStepIndex((i) => {
          if (i < steps.length - 1) {
            setAnimKey((k) => k + 1);
            return i + 1;
          }
          setAnimKey((k) => k + 1);
          setPhase('complete');
          setEndedAt((prev) => prev ?? Date.now());
          if (id) recordRecipeCooked(id);
          return i;
        });
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setStepIndex((i) => {
          if (i > 0) {
            setAnimKey((k) => k + 1);
            return i - 1;
          }
          setAnimKey((k) => k + 1);
          setPhase(ingredients.length > 0 ? 'ingredients' : 'intro');
          return i;
        });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, steps.length, ingredients.length, requestExit, id]);

  const toggleIngredient = (idx: number) => {
    setChecked((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const nextStep = () => {
    if (stepIndex < steps.length - 1) {
      setAnimKey((k) => k + 1);
      setStepIndex((i) => i + 1);
    } else {
      goPhase('complete');
    }
  };

  const prevStep = () => {
    if (stepIndex > 0) {
      setAnimKey((k) => k + 1);
      setStepIndex((i) => i - 1);
    }
  };

  const progress = steps.length > 0 ? ((stepIndex + 1) / steps.length) * 100 : 0;
  const baseServings = Math.max(1, recipe?.servings || 1);

  const shellClass = 'cook-root h-dvh overflow-hidden bg-[#FFF9F2] text-rasoi-ink dark:bg-[#171210] dark:text-[#F5F1EA]';
  const surfaceClass =
    'rounded-2xl border border-rasoi-ink/10 bg-white/80 dark:border-white/10 dark:bg-white/[0.04]';
  const mutedText = 'text-rasoi-ink/62 dark:text-white/62';
  const subtleText = 'text-rasoi-ink/48 dark:text-white/48';

  if (loading) {
    return (
      <div className={cn(shellClass, 'grid place-items-center px-6', isExiting ? 'cook-exit' : 'cook-enter')}>
        <div className="text-center">
          <CookingPot size={40} className="mx-auto mb-3 text-rasoi-primary/80 dark:text-rasoi-primary-hover/80" />
          <p className={cn('text-base', mutedText)}>{t('cookMode.loading')}</p>
        </div>
        <CookStyles />
      </div>
    );
  }

  if (error || !recipe) {
    return (
      <div className={cn(shellClass, 'grid place-items-center px-6', isExiting ? 'cook-exit' : 'cook-enter')}>
        <div className="max-w-sm text-center">
          <p className="mb-4 text-base text-red-600 dark:text-red-300">{error ?? t('cookMode.notFound', { recipe: recipe?.name ?? id ?? '' })}</p>
          <button onClick={closeCookMode} className="cook-btn-primary px-5 py-2.5">
            {t('cookMode.backToRecipe')}
          </button>
        </div>
        <CookStyles />
      </div>
    );
  }

  return (
    <div className={cn(shellClass, isExiting ? 'cook-exit' : 'cook-enter')}>
      <div className="mx-auto flex h-full max-w-5xl flex-col px-4 py-4 sm:px-6 sm:py-6">
        <header className="sticky top-0 z-30 -mx-4 mb-4 border-b border-rasoi-ink/8 bg-[#FFF9F2]/92 px-4 py-3 backdrop-blur dark:border-white/8 dark:bg-[#171210]/92 sm:-mx-6 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <div className="inline-flex items-center rounded-full border border-rasoi-ink/10 bg-white/70 px-3 py-1.5 text-sm tabular-nums text-rasoi-ink/75 dark:border-white/10 dark:bg-white/[0.04] dark:text-white/75">
                {now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
              </div>
              {startedAt != null && (
                <div
                  className={cn(
                    'inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-medium tabular-nums',
                    endedAt == null
                      ? 'border-red-500/25 bg-red-500/8 text-red-700 dark:text-red-300'
                      : 'border-rasoi-ink/10 bg-white/70 text-rasoi-ink/70 dark:border-white/10 dark:bg-white/[0.04] dark:text-white/70',
                  )}
                >
                  <span className={cn('h-2 w-2 rounded-full', endedAt == null ? 'bg-red-500' : 'bg-rasoi-ink/35 dark:bg-white/35')} />
                  {formatElapsedMMSS((endedAt ?? now.getTime()) - startedAt)}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2">
              <Tooltip title={stayAwake ? t('cookMode.stayAwakeOn') : t('cookMode.stayAwakeOff')}>
                <button
                  onClick={() => setStayAwake((v) => !v)}
                  aria-label={stayAwake ? t('cookMode.disableStayAwake') : t('cookMode.enableStayAwake')}
                  className={cn('cook-icon-btn', stayAwake && 'cook-icon-btn-active')}
                >
                  <Coffee size={18} />
                </button>
              </Tooltip>
              <Tooltip title={cookTheme === 'dark' ? t('cookMode.switchToLight') : t('cookMode.switchToDark')}>
                <button
                  onClick={() => setCookTheme((v) => (v === 'dark' ? 'light' : 'dark'))}
                  aria-label={cookTheme === 'dark' ? t('cookMode.switchToLight') : t('cookMode.switchToDark')}
                  className="cook-icon-btn"
                >
                  {cookTheme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
                </button>
              </Tooltip>
              <Tooltip title={t('cookMode.decreaseFont')}>
                <span className="inline-flex">
                  <button
                    onClick={() => setCookFontScale((v) => Math.max(0.85, +(v - 0.1).toFixed(2)))}
                    aria-label={t('cookMode.decreaseFont')}
                    disabled={cookFontScale <= 0.85}
                    className="cook-icon-btn"
                  >
                    <AArrowDown size={18} />
                  </button>
                </span>
              </Tooltip>
              <Tooltip title={t('cookMode.increaseFont')}>
                <span className="inline-flex">
                  <button
                    onClick={() => setCookFontScale((v) => Math.min(1.4, +(v + 0.1).toFixed(2)))}
                    aria-label={t('cookMode.increaseFont')}
                    disabled={cookFontScale >= 1.4}
                    className="cook-icon-btn"
                  >
                    <AArrowUp size={18} />
                  </button>
                </span>
              </Tooltip>
              <button
                onClick={requestExit}
                className="inline-flex items-center gap-2 rounded-full border border-red-500/25 bg-red-500/10 px-3 py-2 text-sm font-medium text-red-700 transition hover:bg-red-500/15 dark:border-red-400/25 dark:bg-red-400/10 dark:text-red-300 dark:hover:bg-red-400/15"
              >
                <LogOut size={16} /> {t('cookMode.exit')}
              </button>
            </div>
          </div>

          {phase !== 'intro' && (
            <div className="mt-3 min-w-0">
              <p className={cn('truncate text-sm', subtleText)}>{recipe.name}</p>
            </div>
          )}
        </header>

        <main className="flex min-h-0 flex-1 flex-col">
          {phase === 'intro' && (
            <div key={`intro-${animKey}`} className="cook-fade-up flex min-h-0 flex-1 flex-col overflow-y-auto py-4 sm:py-8">
              <div className="mx-auto my-auto w-full max-w-3xl">
                <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-amber-500/20 bg-amber-500/10 px-3 py-1 text-xs font-medium text-amber-700 dark:border-amber-400/20 dark:bg-amber-400/10 dark:text-amber-300 sm:text-sm">
                      <CookingPot size={14} /> {t('cookMode.title')}
                    </div>
                    <h1 className="max-w-4xl text-3xl font-semibold leading-tight tracking-tight sm:text-5xl">
                      <span className="bg-gradient-to-r from-rasoi-primary via-amber-600 to-orange-500 bg-clip-text text-transparent dark:from-rasoi-primary-hover dark:via-amber-300 dark:to-orange-300">{recipe.name}</span>
                    </h1>
                    <p className={cn('mt-4 max-w-lg text-base leading-relaxed sm:text-lg', mutedText)}>
                      {t('cookMode.introDescription')}
                    </p>
                  </div>
                  <div className="shrink-0 self-start">
                    <div className="h-20 w-20 overflow-hidden rounded-2xl ring-2 ring-rasoi-primary/15 ring-offset-2 ring-offset-[#FFF9F2] dark:ring-rasoi-primary-hover/20 dark:ring-offset-[#171210] sm:h-24 sm:w-24">
                      {recipe.imageDataUrl ? (
                        <img draggable={false} src={recipe.imageDataUrl} alt={recipe.name} className="h-full w-full object-cover" />
                      ) : (
                        <RecipeImagePlaceholder iconSize={40} name={recipe.name} />
                      )}
                    </div>
                  </div>
                </div>

                <div className="relative mx-auto mt-8 max-w-2xl">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-xl border border-sky-500/15 bg-sky-500/[0.07] px-4 py-4 pr-14 sm:pr-16 dark:border-sky-400/15 dark:bg-sky-400/[0.08]">
                      <div className="flex items-center gap-2 text-sm font-medium text-sky-900 dark:text-sky-100">
                        <span className="grid h-8 w-8 place-items-center rounded-lg bg-sky-500/15 text-sky-700 dark:text-sky-300"><Users size={16} /></span>
                        <span>Servings</span>
                      </div>
                      <div className="mt-3 flex items-center gap-3">
                        <button type="button" aria-label="Decrease servings" className="cook-mini-btn" disabled={displayServings <= 1} onClick={() => setDisplayServings((s) => Math.max(1, s - 1))}><Minus size={14} /></button>
                        <span key={displayServings} className="min-w-[2rem] text-center text-3xl font-semibold tabular-nums leading-none text-sky-950 cook-count dark:text-sky-50">{displayServings}</span>
                        <button type="button" aria-label="Increase servings" className="cook-mini-btn" onClick={() => setDisplayServings((s) => s + 1)}><Plus size={14} /></button>
                      </div>
                    </div>

                    <StatCard align="right" tint="amber" icon={<ListChecks size={16} />} label="Ingredients" value={String(ingredients.length)} />
                    <StatCard align="left" tint="emerald" icon={<CookingPot size={16} />} label="Steps" value={String(steps.length)} />
                    <StatCard
                      align="right"
                      tint="violet"
                      icon={<Clock size={16} />}
                      label="Ready in"
                      value={(recipe.prepTimeMinutes + recipe.cookTimeMinutes) > 0 ? `${recipe.prepTimeMinutes + recipe.cookTimeMinutes} min` : '—'}
                    />
                  </div>

                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                    <button
                      type="button"
                      aria-label={t('cookMode.getStarted')}
                      onClick={() => {
                        requestFullscreen();
                        setStartedAt(Date.now());
                        setEndedAt(null);
                        goPhase(ingredients.length > 0 ? 'ingredients' : 'steps');
                      }}
                      className="pointer-events-auto group grid h-20 w-20 place-items-center rounded-full border border-rasoi-primary/20 bg-[#FFF9F2] text-rasoi-primary shadow-lg shadow-rasoi-primary/10 transition hover:scale-[1.03] hover:bg-white active:scale-[0.99] dark:border-rasoi-primary-hover/25 dark:bg-[#171210] dark:text-rasoi-primary-hover dark:shadow-black/20 dark:hover:bg-[#1d1714] sm:h-24 sm:w-24"
                    >
                      <span className="grid h-14 w-14 place-items-center rounded-full bg-rasoi-primary/10 transition group-hover:bg-rasoi-primary/15 dark:bg-rasoi-primary-hover/12 dark:group-hover:bg-rasoi-primary-hover/18 sm:h-16 sm:w-16">
                        <Play size={28} fill="currentColor" className="ml-1" />
                      </span>
                    </button>
                  </div>
                </div>

                <p className={cn('mt-5 max-w-xl text-sm leading-relaxed', subtleText)}>{t('cookMode.timerNote')}</p>
              </div>
            </div>
          )}

          {phase === 'ingredients' && (
            <div key={`ingredients-${animKey}`} className="cook-fade-up flex min-h-0 flex-1 flex-col py-1">
              <div className="mx-auto flex min-h-0 w-full max-w-3xl flex-1 flex-col">
                <div className="mb-4 shrink-0">
                  <div className="inline-flex w-fit items-center gap-2 rounded-full border border-amber-500/20 bg-amber-500/10 px-3 py-1 text-xs font-medium text-amber-700 dark:text-amber-300 sm:text-sm">
                    <ListChecks size={14} /> {t('cookMode.ingredientsChecklist')}
                  </div>
                  <h2 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">{t('cookMode.ingredientsPrompt')}</h2>
                  <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-1 text-emerald-700 dark:text-emerald-300">{checkedCount}/{ingredients.length} checked</span>
                    <span className="inline-flex items-center gap-2 rounded-full bg-sky-500/10 px-2.5 py-1 text-sky-700 dark:text-sky-300">
                      <Users size={14} />
                      <button type="button" aria-label="Decrease servings" className="inline-flex h-5 w-5 items-center justify-center rounded-full hover:bg-sky-500/15 disabled:opacity-40" disabled={displayServings <= 1} onClick={() => setDisplayServings((s) => Math.max(1, s - 1))}><Minus size={12} /></button>
                      <span key={displayServings} className="min-w-[1.25rem] text-center font-medium tabular-nums cook-count">{displayServings}</span>
                      <button type="button" aria-label="Increase servings" className="inline-flex h-5 w-5 items-center justify-center rounded-full hover:bg-sky-500/15" onClick={() => setDisplayServings((s) => s + 1)}><Plus size={12} /></button>
                    </span>
                  </div>
                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-rasoi-ink/10 dark:bg-white/10">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-teal-500 to-rasoi-primary transition-[width] duration-300"
                      style={{ width: `${ingredients.length ? (checkedCount / ingredients.length) * 100 : 0}%` }}
                    />
                  </div>
                </div>

                <div className={cn('min-h-0 flex-1 overflow-y-auto p-2 sm:p-3', surfaceClass)}>
                  <label className={cn('mb-2 inline-flex cursor-pointer items-center gap-2 px-2 py-1 text-sm', mutedText)}>
                    <input
                      type="checkbox"
                      className="h-4 w-4 accent-[var(--rasoi-primary)]"
                      checked={ingredients.length > 0 && allChecked}
                      onChange={(e) => {
                        const on = e.target.checked;
                        setChecked((prev) => {
                          const next: Record<number, boolean> = { ...prev };
                          ingredients.forEach((_, i) => {
                            next[i] = on;
                          });
                          return next;
                        });
                      }}
                    />
                    <span>Select all</span>
                  </label>

                  <div className="space-y-2">
                    {ingredients.map((row, idx) => {
                      const measureLabel = MEASURE_OPTIONS.find((m) => m.value === row.measure)?.label ?? row.measure ?? '';
                      const qty = scaleQuantity(row.quantity, displayServings / baseServings);
                      const qtyText = [qty, measureLabel].filter(Boolean).join(' ');
                      const isChecked = !!checked[idx];
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => toggleIngredient(idx)}
                          className={cn(
                            'flex w-full items-start gap-3 rounded-xl border px-3 py-3 text-left transition sm:px-4',
                            isChecked
                              ? 'border-rasoi-success-accent/25 bg-rasoi-success-accent/[0.07] dark:bg-rasoi-success-accent/[0.08]'
                              : 'border-rasoi-ink/8 bg-white/60 hover:border-rasoi-ink/15 hover:bg-white dark:border-white/8 dark:bg-transparent dark:hover:border-white/15 dark:hover:bg-white/[0.02]',
                          )}
                        >
                          <span
                            className={cn(
                              'mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md border transition',
                              isChecked
                                ? 'border-rasoi-success-accent bg-rasoi-success-accent text-white dark:text-[#14100E]'
                                : 'border-rasoi-ink/25 text-transparent dark:border-white/25',
                            )}
                          >
                            <Check size={14} strokeWidth={3} />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                              {row.isMainIngredient ? (
                                <Star size={15} className="shrink-0 fill-amber-400 text-amber-500" aria-label="Star Ingredient" />
                              ) : null}
                              <span className={cn('text-base leading-snug sm:text-lg', isChecked && cn('line-through', subtleText))}>
                                {row.ingredient || t('cookMode.ingredientFallback')}
                              </span>
                              {row.isOptional ? <span className="inline-flex shrink-0 items-center rounded-full border border-emerald-500/20 bg-emerald-500/10 px-1.5 py-0 text-[9px] font-medium uppercase leading-4 tracking-wide text-emerald-700 dark:border-emerald-400/20 dark:bg-emerald-400/10 dark:text-emerald-300">Optional</span> : null}
                            </span>
                            {row.comments ? <span className={cn('mt-1 block text-sm', subtleText)}>{row.comments}</span> : null}
                          </span>
                          {qtyText ? <span className={cn('shrink-0 pt-0.5 text-sm sm:text-base', isChecked ? subtleText : mutedText)}><span key={displayServings} className="inline-block cook-count">{qtyText}</span></span> : null}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="mt-4 flex shrink-0 items-center justify-between gap-3 pb-1">
                  <button
                    onClick={() => goPhase(steps.length > 0 ? 'steps' : 'complete')}
                    className="cook-btn-secondary inline-flex items-center gap-2 px-5 py-3 text-base"
                  >
                    Skip
                    <ChevronRight size={18} />
                  </button>
                  <button
                    onClick={() => goPhase(steps.length > 0 ? 'steps' : 'complete')}
                    disabled={!canProceed}
                    className="cook-btn-primary inline-flex items-center gap-2 px-5 py-3 text-base disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    {allChecked ? t('cookMode.allSet') : t('cookMode.checkAllIngredients', { checked: checkedCount, total: requiredCount })}
                    <ChevronRight size={18} />
                  </button>
                </div>
              </div>
            </div>
          )}

          {phase === 'steps' && (
            <div key={`steps-${animKey}-${stepIndex}`} className="cook-fade-up flex min-h-0 flex-1 flex-col py-1">
              <div className="mx-auto flex min-h-0 w-full max-w-4xl flex-1 flex-col">
                <div className="mb-4 shrink-0">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                    <span className="inline-flex items-center gap-2 rounded-full bg-rasoi-primary/10 px-3 py-1 text-rasoi-primary dark:bg-rasoi-primary-hover/12 dark:text-rasoi-primary-hover">
                      <CookingPot size={14} /> {t('cookMode.stepProgress', { current: stepIndex + 1, total: steps.length })}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => goPhase('ingredients')}
                        className="inline-flex h-7 items-center gap-1.5 rounded-full bg-amber-500/10 px-2.5 py-1 text-amber-700 transition-colors hover:bg-amber-500/15 dark:text-amber-300"
                        aria-label="Go to ingredients"
                        title="Ingredients"
                      >
                        <ListChecks size={14} />
                      </button>
                      <span className="inline-flex h-7 items-center gap-1.5 rounded-full bg-sky-500/10 px-2.5 py-1 text-sky-700 dark:text-sky-300">
                        <Users size={14} /> {displayServings}
                      </span>
                    </div>
                  </div>
                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-rasoi-ink/10 dark:bg-white/10">
                    <div className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-teal-500 to-rasoi-primary transition-[width] duration-300" style={{ width: `${progress}%` }} />
                  </div>
                </div>

                <div className={cn('flex min-h-0 flex-1 flex-col justify-center overflow-y-auto px-4 py-6 sm:px-8 sm:py-10', surfaceClass)}>
                  <div className="max-w-3xl text-xl leading-relaxed text-rasoi-ink dark:text-[#F5F1EA] sm:text-2xl md:text-3xl [&_p]:m-0 [&_p+p]:mt-4 [&_strong]:font-semibold [&_em]:italic">
                    <MarkdownText text={steps[stepIndex]?.instruction || '—'} showSyntax={false} />
                  </div>
                </div>

                <div className="mt-4 flex shrink-0 flex-wrap items-center justify-between gap-3 pb-1">
                  <button
                    onClick={() => {
                      if (stepIndex === 0) {
                        if (ingredients.length > 0) goPhase('ingredients');
                        else goPhase('intro');
                      } else {
                        prevStep();
                      }
                    }}
                    className="cook-btn-secondary inline-flex items-center gap-2 px-4 py-2.5 text-sm sm:text-base"
                  >
                    <ChevronLeft size={18} /> {t('cookMode.previous')}
                  </button>
                  <button onClick={nextStep} className="cook-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-sm sm:text-base">
                    {stepIndex === steps.length - 1 ? t('cookMode.finishCooking') : t('cookMode.nextStep')}
                    {stepIndex === steps.length - 1 ? <PartyPopper size={18} /> : <ChevronRight size={18} />}
                  </button>
                </div>
              </div>
            </div>
          )}

          {phase === 'complete' && (
            <div key={`complete-${animKey}`} className="cook-fade-up flex min-h-0 flex-1 flex-col overflow-y-auto py-4 sm:py-8">
              <div className="mx-auto my-auto w-full max-w-3xl">
                <div className="relative overflow-hidden rounded-2xl border border-amber-500/15 bg-white/85 p-6 shadow-sm dark:border-amber-400/15 dark:bg-white/[0.04] sm:p-8">
                  <ConfettiBurst />
                  <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-amber-400/15 blur-2xl dark:bg-amber-400/10" />
                  <div className="pointer-events-none absolute -bottom-10 -left-10 h-32 w-32 rounded-full bg-rose-400/10 blur-2xl dark:bg-rose-400/10" />
                  <div className="relative">
                    <div className="mb-4 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400/25 via-orange-400/20 to-rose-400/20 text-amber-600 ring-1 ring-amber-500/20 dark:text-amber-300">
                      <PartyPopper size={28} />
                    </div>
                    <p className="text-sm font-medium uppercase tracking-[0.14em] text-rasoi-primary dark:text-rasoi-primary-hover">{t('cookMode.allDone')}</p>
                    <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
                      {startedAt != null ? (
                        <>
                          <span className="bg-gradient-to-r from-rasoi-ink via-rasoi-primary to-amber-600 bg-clip-text text-transparent dark:from-[#FFF8F0] dark:via-rasoi-primary-hover dark:to-amber-300">{t('cookMode.youDidIt')} {t('cookMode.youDidItIn')}</span>
                          <span className="bg-gradient-to-r from-rasoi-primary to-amber-500 bg-clip-text text-transparent dark:from-rasoi-primary-hover dark:to-amber-300">
                            {formatElapsedLong((endedAt ?? now.getTime()) - startedAt)}
                          </span>
                        </>
                      ) : (
                        <span className="bg-gradient-to-r from-rasoi-primary via-amber-600 to-orange-500 bg-clip-text text-transparent dark:from-rasoi-primary-hover dark:via-amber-300 dark:to-orange-300">{t('cookMode.youDidIt')}!</span>
                      )}
                    </h2>
                    <p className={cn('mt-4 max-w-2xl text-base leading-relaxed sm:text-lg', mutedText)}>
                      <span className="font-medium text-rasoi-ink dark:text-[#FFF8F0]">{recipe.name}</span>{' '}
                      {t('cookMode.readyToEnjoy')}
                    </p>

                    <div className="mt-6 flex flex-wrap gap-2 text-sm">
                      <SummaryChip tint="sky" icon={<Users size={14} />} label={`${displayServings} serving${displayServings === 1 ? '' : 's'}`} />
                      <SummaryChip tint="amber" icon={<ListChecks size={14} />} label={`${ingredients.length} ingredient${ingredients.length === 1 ? '' : 's'}`} />
                      <SummaryChip tint="emerald" icon={<CookingPot size={14} />} label={`${steps.length} step${steps.length === 1 ? '' : 's'}`} />
                    </div>

                    <div className="mt-8 flex flex-wrap gap-3">
                      <button onClick={closeCookMode} className="cook-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-base">
                        {t('cookMode.backToRecipeAction')}
                      </button>
                      <button
                        onClick={() => {
                          setChecked({});
                          setStepIndex(0);
                          setStartedAt(null);
                          setEndedAt(null);
                          goPhase('intro');
                        }}
                        className="cook-btn-secondary inline-flex items-center gap-2 px-5 py-2.5 text-base"
                      >
                        <RotateCcw size={16} /> {t('cookMode.cookAgain')}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      <CookStyles />
    </div>
  );
}


function SummaryChip({ icon, label, tint = 'primary' }: { icon: import('react').ReactNode; label: string; tint?: 'primary' | 'sky' | 'amber' | 'emerald' }) {
  const tints = {
    primary: 'border-rasoi-primary/25 bg-rasoi-primary/15 text-rasoi-primary dark:border-rasoi-primary-hover/25 dark:bg-rasoi-primary-hover/15 dark:text-rasoi-primary-hover',
    sky: 'border-sky-500/25 bg-sky-500/15 text-sky-700 dark:border-sky-400/25 dark:bg-sky-400/15 dark:text-sky-300',
    amber: 'border-amber-500/25 bg-amber-500/15 text-amber-700 dark:border-amber-400/25 dark:bg-amber-400/15 dark:text-amber-300',
    emerald: 'border-emerald-500/25 bg-emerald-500/15 text-emerald-700 dark:border-emerald-400/25 dark:bg-emerald-400/15 dark:text-emerald-300',
  } as const;
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-medium', tints[tint])}>
      {icon}
      {label}
    </span>
  );
}

function ConfettiBurst() {
  const pieces = [
    { left: '8%',  x: '-18px', r: '220deg', d: '1.8s', delay: '0s',    c: '#E5A100', w: 8, h: 14 },
    { left: '14%', x: '24px',  r: '280deg', d: '2.0s', delay: '.05s',  c: '#4ADE80', w: 7, h: 12 },
    { left: '20%', x: '-12px', r: '200deg', d: '1.7s', delay: '.1s',   c: '#60A5FA', w: 8, h: 8  },
    { left: '27%', x: '20px',  r: '320deg', d: '2.1s', delay: '.02s',  c: '#F97316', w: 7, h: 13 },
    { left: '33%', x: '-22px', r: '260deg', d: '1.9s', delay: '.12s',  c: '#F472B6', w: 8, h: 10 },
    { left: '39%', x: '16px',  r: '240deg', d: '2.2s', delay: '.08s',  c: '#A78BFA', w: 7, h: 12 },
    { left: '45%', x: '-14px', r: '300deg', d: '1.8s', delay: '.15s',  c: '#34D399', w: 9, h: 9  },
    { left: '50%', x: '18px',  r: '210deg', d: '2.0s', delay: '.03s',  c: '#FBBF24', w: 8, h: 14 },
    { left: '56%', x: '-20px', r: '340deg', d: '1.9s', delay: '.09s',  c: '#FB7185', w: 7, h: 11 },
    { left: '62%', x: '22px',  r: '250deg', d: '2.1s', delay: '.06s',  c: '#38BDF8', w: 8, h: 8  },
    { left: '68%', x: '-16px', r: '290deg', d: '1.7s', delay: '.14s',  c: '#E5A100', w: 7, h: 13 },
    { left: '74%', x: '14px',  r: '230deg', d: '2.0s', delay: '.04s',  c: '#4ADE80', w: 8, h: 10 },
    { left: '80%', x: '-24px', r: '310deg', d: '1.8s', delay: '.11s',  c: '#F97316', w: 7, h: 12 },
    { left: '86%', x: '12px',  r: '260deg', d: '2.2s', delay: '.07s',  c: '#A78BFA', w: 8, h: 9  },
    { left: '92%', x: '-18px', r: '280deg', d: '1.9s', delay: '.13s',  c: '#F472B6', w: 7, h: 14 },
    { left: '11%', x: '10px',  r: '360deg', d: '2.3s', delay: '.18s',  c: '#FBBF24', w: 6, h: 10 },
    { left: '36%', x: '-10px', r: '200deg', d: '2.1s', delay: '.2s',   c: '#60A5FA', w: 6, h: 11 },
    { left: '58%', x: '12px',  r: '330deg', d: '2.0s', delay: '.16s',  c: '#34D399', w: 6, h: 10 },
    { left: '77%', x: '-8px',  r: '270deg', d: '2.2s', delay: '.19s',  c: '#FB7185', w: 6, h: 11 },
    { left: '89%', x: '16px',  r: '240deg', d: '2.1s', delay: '.17s',  c: '#38BDF8', w: 6, h: 9  },
  ];
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 h-56 overflow-hidden" aria-hidden="true">
      {pieces.map((p, i) => (
        <span
          key={i}
          className="cook-confetti absolute top-0 rounded-[2px]"
          style={{
            left: p.left,
            width: p.w,
            height: p.h,
            backgroundColor: p.c,
            ['--confetti-x' as any]: p.x,
            ['--confetti-r' as any]: p.r,
            ['--confetti-d' as any]: p.d,
            ['--confetti-delay' as any]: p.delay,
          }}
        />
      ))}
    </div>
  );
}

function CookStyles() {
  return (
    <style>{`
      .cook-root {
        font-family: Inter, ui-sans-serif, system-ui, sans-serif;
        background-image:
          radial-gradient(circle at 12% 10%, rgba(var(--rasoi-primary-rgb), 0.08), transparent 24%),
          radial-gradient(circle at 88% 12%, rgba(251, 191, 36, 0.10), transparent 22%),
          radial-gradient(circle at 50% 100%, rgba(251, 146, 60, 0.07), transparent 30%);
      }
      .dark .cook-root {
        background-image:
          radial-gradient(circle at 12% 10%, rgba(var(--rasoi-primary-rgb), 0.10), transparent 24%),
          radial-gradient(circle at 88% 12%, rgba(251, 191, 36, 0.08), transparent 22%),
          radial-gradient(circle at 50% 100%, rgba(251, 146, 60, 0.06), transparent 30%);
      }
      .cook-fade-up { animation: cookFadeUp .28s ease-out both; }
      .cook-icon-btn {
        display: inline-flex;
        height: 2.5rem;
        width: 2.5rem;
        align-items: center;
        justify-content: center;
        border-radius: 9999px;
        border: 1px solid rgba(28, 42, 33, 0.12);
        background: rgba(255, 255, 255, 0.72);
        color: rgba(28, 42, 33, 0.8);
        transition: background-color .15s ease, border-color .15s ease, color .15s ease;
      }
      .cook-icon-btn:hover:not(:disabled) { background: rgba(255, 255, 255, 0.95); }
      .cook-icon-btn:disabled { opacity: 0.4; cursor: not-allowed; }
      .cook-icon-btn-active {
        border-color: rgba(var(--rasoi-primary-rgb), 0.28);
        background: rgba(var(--rasoi-primary-rgb), 0.1);
        color: var(--rasoi-primary);
      }
      .dark .cook-icon-btn {
        border-color: rgba(255, 255, 255, 0.12);
        background: rgba(255, 255, 255, 0.04);
        color: rgba(245, 241, 234, 0.82);
      }
      .dark .cook-icon-btn:hover:not(:disabled) { background: rgba(255, 255, 255, 0.08); }
      .dark .cook-icon-btn-active {
        border-color: rgba(var(--rasoi-primary-rgb), 0.3);
        background: rgba(var(--rasoi-primary-rgb), 0.14);
        color: var(--rasoi-primary-hover);
      }
      .cook-btn-primary {
        border-radius: 9999px;
        border: 1px solid rgba(var(--rasoi-primary-rgb), 0.3);
        background: var(--rasoi-primary);
        color: var(--rasoi-on-primary);
        font-weight: 600;
        transition: filter .15s ease, transform .15s ease, opacity .15s ease;
      }
      .cook-btn-primary:hover:not(:disabled) { filter: brightness(1.03); }
      .cook-btn-primary:active:not(:disabled) { transform: translateY(1px); }
      .cook-btn-secondary {
        border-radius: 9999px;
        border: 1px solid rgba(28, 42, 33, 0.14);
        background: rgba(255, 255, 255, 0.72);
        color: rgba(28, 42, 33, 0.88);
        font-weight: 500;
        transition: background-color .15s ease, border-color .15s ease;
      }
      .cook-btn-secondary:hover:not(:disabled) { background: rgba(255, 255, 255, 0.95); border-color: rgba(28, 42, 33, 0.2); }
      .dark .cook-btn-secondary {
        border-color: rgba(255, 255, 255, 0.14);
        background: rgba(255, 255, 255, 0.04);
        color: rgba(245, 241, 234, 0.9);
      }
      .dark .cook-btn-secondary:hover:not(:disabled) { background: rgba(255, 255, 255, 0.08); border-color: rgba(255, 255, 255, 0.2); }
      .cook-mini-btn {
        display: inline-flex;
        height: 1.75rem;
        width: 1.75rem;
        align-items: center;
        justify-content: center;
        border-radius: 9999px;
        border: 1px solid rgba(28, 42, 33, 0.14);
        background: rgba(255, 255, 255, 0.7);
        color: rgba(28, 42, 33, 0.8);
        transition: background-color .15s ease;
      }
      .cook-mini-btn:hover:not(:disabled) { background: rgba(255, 255, 255, 1); }
      .cook-mini-btn:disabled { opacity: 0.4; cursor: not-allowed; }
      .dark .cook-mini-btn {
        border-color: rgba(255, 255, 255, 0.14);
        background: rgba(255, 255, 255, 0.04);
        color: rgba(245, 241, 234, 0.85);
      }
      .dark .cook-mini-btn:hover:not(:disabled) { background: rgba(255, 255, 255, 0.1); }
      @keyframes cookFadeUp { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
      @keyframes cookCount { from { opacity: 0.45; transform: translateY(-2px); } to { opacity: 1; transform: translateY(0); } }
      .cook-count { animation: cookCount .18s ease-out; }
      @keyframes cookEnter { from { opacity: 0; transform: translateY(10px) scale(0.995); } to { opacity: 1; transform: translateY(0) scale(1); } }
      @keyframes cookExit { from { opacity: 1; transform: translateY(0) scale(1); } to { opacity: 0; transform: translateY(6px) scale(0.995); } }
      .cook-enter { animation: cookEnter .24s ease-out both; }
      .cook-exit { animation: cookExit .22s ease-in both; pointer-events: none; }
      @keyframes cookConfettiFall {
        0% { opacity: 0; transform: translate3d(0, -20px, 0) rotate(0deg) scale(0.8); }
        10% { opacity: 1; }
        100% { opacity: 0; transform: translate3d(var(--confetti-x), 180px, 0) rotate(var(--confetti-r)); }
      }
      .cook-confetti { animation: cookConfettiFall var(--confetti-d) ease-out var(--confetti-delay) both; }
    `}</style>
  );
}
