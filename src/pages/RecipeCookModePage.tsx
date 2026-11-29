import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { App } from 'antd';
import { useNavigate, useParams } from 'react-router-dom';
import { Check, ChefHat, ChevronLeft, ChevronRight, Coffee, CookingPot, ListChecks, LogOut, Moon, PartyPopper, Play, Sun } from 'lucide-react';
import { getRecipe } from '../services/recipes';
import type { Recipe } from '../types/recipe';
import { MEASURE_OPTIONS } from '../config/recipeConfig';
import { cn } from '../utils/cn';
import MarkdownText from '../components/common/MarkdownText';
import { useTheme } from '../theme/ThemeProvider';
import { useSettings } from '../context/SettingsContext';
import { useI18n } from '../i18n';
import { setCookModeActive } from '../utils/cookMode';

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

export default function RecipeCookModePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { theme } = useTheme();
  const { updateSettings } = useSettings();
  const { modal } = App.useApp();
  const { t } = useI18n();
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase>('intro');
  const [checked, setChecked] = useState<Record<number, boolean>>({});
  const [stepIndex, setStepIndex] = useState(0);
  const [animKey, setAnimKey] = useState(0);
  const [stayAwake, setStayAwake] = useState(true);
  const wakeLockRef = useRef<any>(null);
  const [now, setNow] = useState(() => new Date());
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [endedAt, setEndedAt] = useState<number | null>(null);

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
        setError(e instanceof Error ? e.message : t('cookMode.loadError'));
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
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
    const t = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(t);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const requestWakeLock = async () => {
      try {
        const nav = navigator as any;
        if (!stayAwake || document.visibilityState !== 'visible' || !nav.wakeLock?.request) return;
        if (wakeLockRef.current) return;
        const sentinel = await nav.wakeLock.request('screen');
        if (cancelled) { await sentinel.release().catch(() => {}); return; }
        wakeLockRef.current = sentinel;
        sentinel.addEventListener?.('release', () => { if (wakeLockRef.current === sentinel) wakeLockRef.current = null; });
      } catch {
        // Wake lock unsupported or denied; ignore gracefully.
      }
    };
    const releaseWakeLock = async () => {
      try { await wakeLockRef.current?.release?.(); } catch { /* ignore */ }
      wakeLockRef.current = null;
    };

    if (stayAwake) void requestWakeLock();
    else void releaseWakeLock();

    const onVisibility = () => { if (stayAwake && document.visibilityState === 'visible') void requestWakeLock(); };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVisibility);
      void releaseWakeLock();
    };
  }, [stayAwake]);

  const ingredients = recipe?.ingredients ?? [];
  const steps = recipe?.steps ?? [];

  const allChecked = useMemo(
    () => ingredients.length === 0 || ingredients.every((_, i) => checked[i]),
    [ingredients, checked],
  );

  const goPhase = useCallback((next: Phase) => {
    setAnimKey((k) => k + 1);
    setPhase(next);
    if (next === 'complete') setEndedAt((prev) => prev ?? Date.now());
  }, []);

  const closeCookMode = useCallback(() => {
    setCookModeActive(false);
    exitFullscreen();
    if (id) navigate(`/recipes/${id}`);
    else navigate('/recipes');
  }, [id, navigate]);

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
      if (e.key === 'Escape') { e.preventDefault(); requestExit(); return; }
      if (phase !== 'steps') return;
      if (e.key === 'ArrowRight' || e.key === 'Enter') {
        e.preventDefault();
        setStepIndex((i) => {
          if (i < steps.length - 1) { setAnimKey((k) => k + 1); return i + 1; }
          setAnimKey((k) => k + 1);
          setPhase('complete');
          setEndedAt((prev) => prev ?? Date.now());
          return i;
        });
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setStepIndex((i) => {
          if (i > 0) { setAnimKey((k) => k + 1); return i - 1; }
          setAnimKey((k) => k + 1);
          setPhase(ingredients.length > 0 ? 'ingredients' : 'intro');
          return i;
        });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, steps.length, ingredients.length, requestExit]);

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

  if (loading) {
    return (
      <div className="cook-root grid min-h-screen place-items-center bg-[#f6f3eb] text-rasoi-ink dark:bg-[#0f1712] dark:text-white">
        <div className="cook-fade-up text-center">
          <CookingPot size={56} className="mx-auto mb-4 animate-pulse text-emerald-600 dark:text-emerald-400" />
          <p className="text-lg text-rasoi-ink/60 dark:text-white/70">{t('cookMode.loading')}</p>
        </div>
        <CookStyles />
      </div>
    );
  }

  if (error || !recipe) {
    return (
      <div className="cook-root grid min-h-screen place-items-center bg-[#f6f3eb] p-6 text-rasoi-ink dark:bg-[#0f1712] dark:text-white">
        <div className="text-center">
          <p className="mb-4 text-lg text-red-600 dark:text-red-300">{error ?? t('cookMode.notFound')}</p>
          <button onClick={closeCookMode} className="cook-btn-primary px-6 py-3">{t('cookMode.backToRecipe')}</button>
        </div>
        <CookStyles />
      </div>
    );
  }

  return (
    <div className="cook-root relative min-h-screen overflow-x-hidden bg-[#f6f3eb] text-rasoi-ink dark:bg-[#0f1712] dark:text-white">
      <div className="pointer-events-none fixed inset-0 cook-bg" />
      <div className="pointer-events-none fixed -left-32 -top-32 h-96 w-96 rounded-full bg-emerald-500/10 blur-3xl dark:bg-emerald-500/10" />
      <div className="pointer-events-none fixed -bottom-32 -right-32 h-[28rem] w-[28rem] rounded-full bg-amber-400/10 blur-3xl dark:bg-amber-400/10" />

      {(phase === 'ingredients' || phase === 'steps') && (
        <div className="fixed left-1/2 top-4 z-50 max-w-[calc(100%-20rem)] -translate-x-1/2 text-center sm:top-6 sm:max-w-[calc(100%-28rem)]">
          <p className="truncate text-base font-semibold sm:text-lg">
            <span className="bg-gradient-to-r from-emerald-700 via-rasoi-ink to-amber-700 bg-clip-text text-transparent dark:from-white dark:via-emerald-100 dark:to-amber-100">{recipe.name}</span>
          </p>
        </div>
      )}

      <div className="fixed left-4 top-4 z-50 flex items-center gap-2 sm:left-6 sm:top-6">
        <div className="inline-flex items-center rounded-full border border-rasoi-ink/10 bg-white/70 px-3 py-2 text-sm font-medium tabular-nums text-rasoi-ink backdrop-blur-md dark:border-white/15 dark:bg-white/10 dark:text-white">
          {now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
        </div>
        {startedAt != null && (
          <div className={cn(
            'inline-flex items-center gap-2 rounded-full border bg-red-500/10 px-3 py-2 text-sm font-semibold tabular-nums text-red-600 backdrop-blur-md dark:text-red-400',
            endedAt == null ? 'cook-recording border-red-500/40' : 'border-red-500/20',
          )}>
            <span className="relative flex h-2.5 w-2.5">
              {endedAt == null && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-75" />}
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-red-500" />
            </span>
            {formatElapsedMMSS((endedAt ?? now.getTime()) - startedAt)}
          </div>
        )}
      </div>

      <div className="fixed right-4 top-4 z-50 sm:right-6 sm:top-6">
        <button
          onClick={requestExit}
          className="inline-flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/15 px-4 py-2 text-sm font-medium text-amber-700 backdrop-blur-md transition hover:bg-amber-500/25 dark:border-amber-400/30 dark:bg-amber-400/15 dark:text-amber-200 dark:hover:bg-amber-400/25"
        >
          <LogOut size={16} /> {t('cookMode.exit')}
        </button>
      </div>

      <div className="fixed bottom-4 left-4 z-50 flex items-center gap-2 sm:bottom-6 sm:left-6">
        <button
          onClick={() => setStayAwake((v) => !v)}
          title={stayAwake ? t('cookMode.stayAwakeOn') : t('cookMode.stayAwakeOff')}
          aria-label={stayAwake ? t('cookMode.disableStayAwake') : t('cookMode.enableStayAwake')}
          className={cn(
            'inline-flex h-10 w-10 items-center justify-center rounded-full border backdrop-blur-md transition',
            stayAwake
              ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/20 dark:border-emerald-400/30 dark:bg-emerald-400/15 dark:text-emerald-200 dark:hover:bg-emerald-400/20'
              : 'border-rasoi-ink/10 bg-white/70 text-rasoi-ink/70 hover:bg-white dark:border-white/15 dark:bg-white/10 dark:text-white/70 dark:hover:bg-white/20',
          )}
        >
          <Coffee size={18} />
        </button>
        <button
          onClick={() => void updateSettings({ colorMode: theme === 'dark' ? 'light' : 'dark' })}
          title={theme === 'dark' ? t('cookMode.switchToLight') : t('cookMode.switchToDark')}
          aria-label={theme === 'dark' ? t('cookMode.switchToLight') : t('cookMode.switchToDark')}
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-rasoi-ink/10 bg-white/70 text-rasoi-ink backdrop-blur-md transition hover:bg-white dark:border-white/15 dark:bg-white/10 dark:text-white dark:hover:bg-white/20"
        >
          {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
        </button>
      </div>

      <main className="relative z-10 mx-auto flex h-screen max-w-6xl flex-col overflow-hidden px-4 py-20 sm:px-8 sm:py-24">
        {phase === 'intro' && (
          <div key={`intro-${animKey}`} className="cook-fade-up flex min-h-0 flex-1 flex-col items-center justify-center overflow-hidden px-6 pt-4 pb-10 text-center sm:px-10">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-emerald-600/20 bg-emerald-600/10 px-4 py-1.5 text-sm font-medium text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-400/10 dark:text-emerald-200">
              <ChefHat size={16} /> {t('cookMode.badge')}
            </div>

            <div className="cook-float mb-5 overflow-hidden rounded-[2rem] border border-rasoi-ink/10 shadow-2xl shadow-rasoi-ink/10 dark:border-white/10 dark:shadow-black/30">
              {recipe.imageDataUrl ? (
                <img src={recipe.imageDataUrl} alt={recipe.name} className="h-[min(14rem,28vh)] w-[min(14rem,28vh)] object-cover sm:h-[min(18rem,34vh)] sm:w-[min(18rem,34vh)]" />
              ) : (
                <div className="grid h-[min(14rem,28vh)] w-[min(14rem,28vh)] place-items-center bg-rasoi-ink/5 dark:bg-white/5 sm:h-[min(18rem,34vh)] sm:w-[min(18rem,34vh)]">
                  <ChefHat size={72} className="text-rasoi-ink/15 dark:text-white/20" />
                </div>
              )}
            </div>

            <p className="mb-2 text-xs font-medium uppercase tracking-[0.25em] text-emerald-700/70 dark:text-emerald-300/80 sm:text-sm">{t('cookMode.letsCook')}</p>
            <h1 className="max-w-4xl text-3xl font-bold leading-tight sm:text-5xl md:text-6xl">
              <span className="bg-gradient-to-r from-emerald-700 via-rasoi-ink to-amber-700 bg-clip-text text-transparent dark:from-white dark:via-emerald-100 dark:to-amber-100">{recipe.name}</span>
            </h1>
            <p className="mt-3 max-w-2xl text-sm text-rasoi-ink/60 dark:text-white/60 sm:text-lg">
              {t('cookMode.introDescription')}
            </p>

            <button
              onClick={() => { requestFullscreen(); setStartedAt(Date.now()); setEndedAt(null); goPhase(ingredients.length > 0 ? 'ingredients' : 'steps'); }}
              className="cook-btn-primary cook-pulse mt-6 inline-flex items-center gap-3 px-8 py-4 text-lg"
            >
              <Play size={20} fill="currentColor" /> {t('cookMode.getStarted')}
            </button>
          </div>
        )}

        {phase === 'ingredients' && (
          <div key={`ingredients-${animKey}`} className="cook-fade-up flex min-h-0 flex-1 flex-col">
            <div className="mb-6 shrink-0 text-center">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-amber-600/20 bg-amber-500/10 px-4 py-1.5 text-sm font-medium text-amber-700 dark:border-amber-400/30 dark:bg-amber-400/10 dark:text-amber-200">
                <ListChecks size={16} /> {t('cookMode.ingredientsChecklist')}
              </div>
              <h2 className="text-2xl font-bold sm:text-3xl md:text-4xl">{t('cookMode.ingredientsPrompt')}</h2>
              <p className="mt-3 text-rasoi-ink/60 dark:text-white/60">{t('cookMode.ingredientsHint')}</p>
            </div>

            <div className="mx-auto min-h-0 w-full max-w-3xl flex-1 overflow-y-auto pr-1">
              <div className="space-y-3 pb-2">
                {ingredients.map((row, idx) => {
                  const measureLabel = MEASURE_OPTIONS.find((m) => m.value === row.measure)?.label ?? row.measure ?? '';
                  const qty = row.quantity === null ? '' : Number.isInteger(row.quantity) ? String(row.quantity) : String(row.quantity);
                  const qtyText = [qty, measureLabel].filter(Boolean).join(' ');
                  const isChecked = !!checked[idx];
                  return (
                    <button
                      key={idx}
                      onClick={() => toggleIngredient(idx)}
                      className={cn(
                        'cook-item flex w-full items-center gap-4 rounded-2xl border px-4 py-4 text-left transition sm:px-5',
                        isChecked
                          ? 'border-emerald-500/30 bg-emerald-500/10 text-rasoi-ink/55 dark:border-emerald-400/30 dark:bg-emerald-400/10 dark:text-white/60'
                          : 'border-rasoi-ink/10 bg-white/70 hover:border-rasoi-ink/20 hover:bg-white dark:border-white/10 dark:bg-white/[0.04] dark:hover:border-white/20 dark:hover:bg-white/[0.07]',
                      )}
                      style={{ animationDelay: `${idx * 40}ms` }}
                    >
                      <span className={cn(
                        'grid h-7 w-7 shrink-0 place-items-center rounded-full border transition',
                        isChecked ? 'border-emerald-500 bg-emerald-500 text-white dark:border-emerald-400 dark:bg-emerald-400 dark:text-[#0f1712]' : 'border-rasoi-ink/25 text-transparent dark:border-white/30',
                      )}>
                        <Check size={16} strokeWidth={3} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-2">
                          <span className={cn('text-lg font-medium sm:text-xl', isChecked && 'line-through decoration-emerald-500/50 dark:decoration-emerald-300/60')}>
                            {row.ingredient || t('cookMode.ingredientFallback')}
                          </span>
                          {row.isMainIngredient ? (
                            <span className="inline-flex items-center rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-200">{t('cookMode.mainTag')}</span>
                          ) : null}
                        </span>
                        {row.comments ? <span className="block text-sm text-rasoi-ink/45 dark:text-white/45">{row.comments}</span> : null}
                      </span>
                      {qtyText ? <span className={cn('shrink-0 text-sm sm:text-base', isChecked ? 'text-rasoi-ink/40 dark:text-white/40' : 'text-emerald-700/80 dark:text-emerald-200/80')}>{qtyText}</span> : null}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-6 flex shrink-0 justify-center pb-2">
              <button
                onClick={() => goPhase(steps.length > 0 ? 'steps' : 'complete')}
                disabled={!allChecked}
                className={cn('cook-btn-primary inline-flex items-center gap-3 px-8 py-4 text-lg', allChecked && 'cook-pulse', !allChecked && 'cursor-not-allowed opacity-40')}
              >
                {allChecked ? t('cookMode.allSet') : t('cookMode.checkAllIngredients', { checked: ingredients.filter((_, i) => checked[i]).length, total: ingredients.length })}
                <ChevronRight size={20} />
              </button>
            </div>
          </div>
        )}

        {phase === 'steps' && (
          <div key={`steps-${animKey}-${stepIndex}`} className="cook-fade-up flex flex-1 flex-col">
            <div className="mb-6">
              <div className="mb-3 flex items-center justify-between text-sm text-rasoi-ink/60 dark:text-white/60">
                <span className="inline-flex items-center gap-2"><CookingPot size={16} className="text-emerald-600 dark:text-emerald-300" /> {t('cookMode.stepProgress', { current: stepIndex + 1, total: steps.length })}</span>
                <span>{Math.round(progress)}%</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-rasoi-ink/10 dark:bg-white/10">
                <div className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-amber-400 transition-all duration-500 dark:from-emerald-400 dark:to-amber-300" style={{ width: `${progress}%` }} />
              </div>
            </div>

            <div className="flex min-h-0 flex-1 flex-col items-center justify-center overflow-y-auto px-1 text-center">
              <div className="mb-6 grid h-20 w-20 shrink-0 place-items-center rounded-full border border-emerald-500/25 bg-emerald-500/10 text-3xl font-bold text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-400/10 dark:text-emerald-200 sm:h-24 sm:w-24 sm:text-4xl">
                {stepIndex + 1}
              </div>
              <div className="cook-step-markdown max-w-4xl text-2xl font-medium leading-relaxed text-rasoi-ink dark:text-white sm:text-3xl md:text-4xl lg:text-5xl [&_p]:m-0 [&_strong]:font-bold [&_em]:italic">
                <MarkdownText text={steps[stepIndex]?.instruction || '—'} showSyntax={false} />
              </div>
            </div>

            <div className="mt-6 flex shrink-0 items-center justify-between gap-4 pb-2">
              <button
                onClick={() => {
                  if (stepIndex === 0) {
                    if (ingredients.length > 0) { goPhase('ingredients'); }
                    else { goPhase('intro'); }
                  } else {
                    prevStep();
                  }
                }}
                className="cook-btn-secondary inline-flex items-center gap-2 px-5 py-3"
              >
                <ChevronLeft size={18} /> {stepIndex === 0 ? t('cookMode.ingredients') : t('cookMode.previous')}
              </button>
              <button onClick={nextStep} className="cook-btn-primary cook-pulse inline-flex items-center gap-2 px-7 py-3 text-base sm:text-lg">
                {stepIndex === steps.length - 1 ? t('cookMode.finishCooking') : t('cookMode.nextStep')}
                {stepIndex === steps.length - 1 ? <PartyPopper size={18} /> : <ChevronRight size={18} />}
              </button>
            </div>
          </div>
        )}

        {phase === 'complete' && (
          <div key={`complete-${animKey}`} className="cook-fade-up min-h-0 flex-1 overflow-y-auto [overflow-x:clip] px-8 sm:px-12">
            <div className="flex min-h-full flex-col items-center justify-center py-6 text-center">
            <div className="cook-pop mb-6 grid h-24 w-24 place-items-center rounded-full bg-emerald-500/15 text-emerald-600 dark:bg-emerald-400/20 dark:text-emerald-300">
              <PartyPopper size={52} />
            </div>
            <p className="mb-3 text-sm font-medium uppercase tracking-[0.25em] text-emerald-700/70 dark:text-emerald-300/80">{t('cookMode.allDone')}</p>
            <h2 className="text-4xl font-bold sm:text-5xl md:text-6xl">
              {startedAt != null ? (
                <>{t('cookMode.youDidIt')} {t('cookMode.youDidItIn')}<span className="text-red-500 dark:text-red-400">{formatElapsedLong((endedAt ?? now.getTime()) - startedAt)}</span></>
              ) : <>{t('cookMode.youDidIt')}!</>}
            </h2>
            <p className="mt-5 max-w-3xl text-3xl font-bold leading-tight sm:text-4xl md:text-5xl">
              <span className="bg-gradient-to-r from-emerald-700 via-rasoi-ink to-amber-700 bg-clip-text text-transparent dark:from-white dark:via-emerald-100 dark:to-amber-100">{recipe.name}</span>
            </p>
            <p className="mt-4 max-w-2xl text-lg text-rasoi-ink/60 dark:text-white/65">
              {t('cookMode.readyToEnjoy')}
            </p>
            <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
              <button onClick={closeCookMode} className="cook-btn-primary inline-flex items-center gap-2 px-7 py-3 text-lg">
                {t('cookMode.backToRecipeAction')}
              </button>
              <button
                onClick={() => { setChecked({}); setStepIndex(0); setStartedAt(null); setEndedAt(null); goPhase('intro'); }}
                className="cook-btn-secondary inline-flex items-center gap-2 px-7 py-3 text-lg"
              >
                {t('cookMode.cookAgain')}
              </button>
            </div>
            </div>
          </div>
        )}
      </main>

      <CookStyles />
    </div>
  );
}

function CookStyles() {
  return (
    <style>{`
      .cook-root { font-family: Inter, ui-sans-serif, system-ui, sans-serif; }
      .cook-bg {
        background-image:
          radial-gradient(circle at 20% 20%, rgba(16,185,129,0.10), transparent 30%),
          radial-gradient(circle at 80% 10%, rgba(251,191,36,0.10), transparent 25%),
          radial-gradient(circle at 50% 80%, rgba(16,185,129,0.06), transparent 35%);
      }
      .dark .cook-bg {
        background-image:
          radial-gradient(circle at 20% 20%, rgba(16,185,129,0.08), transparent 30%),
          radial-gradient(circle at 80% 10%, rgba(251,191,36,0.08), transparent 25%),
          radial-gradient(circle at 50% 80%, rgba(16,185,129,0.06), transparent 35%);
      }
      .cook-fade-up { animation: cookFadeUp .55s cubic-bezier(.22,1,.36,1) both; }
      .cook-float { animation: cookFloat 6s ease-in-out infinite; }
      .cook-pop { animation: cookPop .6s cubic-bezier(.22,1,.36,1) both; }
      .cook-item { animation: cookItemIn .4s cubic-bezier(.22,1,.36,1) both; }
      .cook-btn-primary {
        border-radius: 9999px;
        background: linear-gradient(135deg, #34d399, #10b981);
        color: #052014;
        font-weight: 700;
        box-shadow: 0 10px 30px -10px rgba(16,185,129,.7);
        transition: transform .2s ease, box-shadow .2s ease, filter .2s ease;
      }
      .cook-btn-primary:hover:not(:disabled) { transform: translateY(-2px) scale(1.01); filter: brightness(1.03); box-shadow: 0 14px 34px -10px rgba(16,185,129,.8); }
      .cook-btn-primary:active:not(:disabled) { transform: translateY(0) scale(.99); }
      .cook-pulse { animation: cookPulse 1.8s ease-in-out infinite; }
      .cook-btn-secondary {
        border-radius: 9999px;
        border: 1px solid rgba(28,42,33,.15);
        background: rgba(255,255,255,.6);
        color: #1c2a21;
        font-weight: 600;
        backdrop-filter: blur(8px);
        transition: background .2s ease, border-color .2s ease, transform .2s ease;
      }
      .cook-btn-secondary:hover:not(:disabled) { background: rgba(255,255,255,.85); border-color: rgba(28,42,33,.25); transform: translateY(-1px); }
      .dark .cook-btn-secondary {
        border-color: rgba(255,255,255,.18);
        background: rgba(255,255,255,.06);
        color: white;
      }
      .dark .cook-btn-secondary:hover:not(:disabled) { background: rgba(255,255,255,.12); border-color: rgba(255,255,255,.28); }
      .cook-step-markdown { color: inherit; }
      .cook-step-markdown p, .cook-step-markdown li, .cook-step-markdown span { color: inherit !important; }
      .cook-recording { animation: cookRecording 1.6s ease-in-out infinite; }
      @keyframes cookRecording {
        0%, 100% { box-shadow: 0 0 0 0 rgba(239,68,68,0.25); border-color: rgba(239,68,68,0.35); }
        50% { box-shadow: 0 0 0 4px rgba(239,68,68,0.12); border-color: rgba(239,68,68,0.65); }
      }
      @keyframes cookPulse {
        0%, 100% { box-shadow: 0 10px 30px -10px rgba(16,185,129,.7), 0 0 0 0 rgba(16,185,129,0.35); }
        50% { box-shadow: 0 14px 34px -10px rgba(16,185,129,.85), 0 0 0 8px rgba(16,185,129,0.10); }
      }
      @keyframes cookFadeUp { from { opacity: 0; transform: translateY(20px) scale(.985); } to { opacity: 1; transform: translateY(0) scale(1); } }
      @keyframes cookFloat { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-8px); } }
      @keyframes cookPop { 0% { opacity: 0; transform: scale(.7); } 70% { transform: scale(1.04); } 100% { opacity: 1; transform: scale(1); } }
      @keyframes cookItemIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
    `}</style>
  );
}
