import { useEffect, useMemo, useState } from 'react';
import { App, Button, Modal, Select, Tag, Tooltip } from 'antd';
import { Check, ChevronDown, ChevronsDownUp, ChevronsUpDown, ChevronLeft, ChevronRight, Clock3, Plus, Trash2, Undo2, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '../components/common/toast/ToastProvider';
import PageHeader from '../components/common/PageHeader';
import RecipeImagePlaceholder from '../components/common/RecipeImagePlaceholder';
import FoodLabelIndicator, { dietaryCategoryToFoodLabel } from '../components/common/FoodLabelIndicator';
import RecipeTags from '../components/recipes/RecipeTags';
import { useCookModeSettings } from '../context/CookModeSettingsContext';
import { subscribeDb } from '../services/dbEvents';
import { loadRecipes } from '../services/recipes';
import { matchScore } from '../utils/search';
import type { Recipe } from '../types/recipe';
import type { MealPlanDay, MealSlot } from '../types/mealPlan';
import { MEAL_SLOTS } from '../types/mealPlan';
import {
  addDays,
  addMealToDay,
  deleteMealPlanDay,
  isWithinPlanningWindow,
  loadMealPlans,
  parseDateKey,
  removeMealFromDay,
  removeSlotFromDay,
  updateMealStatusInDay,
  startOfWeek,
  toDateKey,
} from '../services/mealPlans';

const SLOT_LABELS: Record<MealSlot, string> = {
  breakfast: 'Breakfast',
  brunch: 'Brunch',
  lunch: 'Lunch',
  snack: 'Snack',
  dinner: 'Dinner',
  adhoc: 'Ad-hoc',
};

const SLOT_DOT_COLORS: Record<MealSlot, string> = {
  breakfast: 'var(--rasoi-warning-accent)',
  brunch: 'var(--rasoi-accent)',
  lunch: 'var(--rasoi-success-accent)',
  snack: 'var(--rasoi-info-accent)',
  dinner: 'var(--rasoi-primary)',
  adhoc: 'var(--rasoi-role-muted)',
};


function formatDayLabel(dateKey: string): string {
  const d = parseDateKey(dateKey);
  return d.toLocaleDateString(undefined, { weekday: 'short' });
}

function formatDateLabel(dateKey: string): string {
  const d = parseDateKey(dateKey);
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function getWeekNumber(date: Date): number {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
}

function SlotPill({ slot, size = 'sm' }: { slot: MealSlot; size?: 'sm' | 'md' }) {
  const color = SLOT_DOT_COLORS[slot];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-medium text-rasoi-role-text ${size === 'md' ? 'px-3 py-1 text-sm' : 'px-2.5 py-1 text-xs'}`}
      style={{ borderColor: `color-mix(in srgb, ${color} 35%, transparent)`, backgroundColor: `color-mix(in srgb, ${color} 10%, transparent)` }}
    >
      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: color }} />
      {SLOT_LABELS[slot]}
    </span>
  );
}

export default function MealPlannerPage() {
  const { message, modal } = App.useApp();
  const { toast } = useToast();
  const navigate = useNavigate();
  const { settings: cookSettings } = useCookModeSettings();
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [plans, setPlans] = useState<MealPlanDay[]>([]);
  const [plannerView, setPlannerView] = useState<'week' | 'day'>('day');
  const [weekStart, setWeekStart] = useState(() => startOfWeek(new Date()));
  const [selectedDateKey, setSelectedDateKey] = useState(() => toDateKey(new Date()));
  const [visibleMonth, setVisibleMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [addOpen, setAddOpen] = useState(false);
  const [addDate, setAddDate] = useState<string | null>(null);
  const [addSlot, setAddSlot] = useState<MealSlot>('dinner');
  const [addRecipeId, setAddRecipeId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [expandedKeys, setExpandedKeys] = useState<Record<string, boolean>>({});
  const isExpanded = (key: string) => plannerView === 'day' ? (expandedKeys[key] !== false) : !!expandedKeys[key];
  const toggleExpanded = (key: string) => setExpandedKeys((prev) => ({ ...prev, [key]: !(plannerView === 'day' ? (prev[key] !== false) : !!prev[key]) }));

  const todayKey = useMemo(() => toDateKey(new Date()), []);

  useEffect(() => {
    const refresh = async () => {
      try {
        const [r, p] = await Promise.all([loadRecipes(), loadMealPlans()]);
        setRecipes(r);
        setPlans(p);
      } catch {
        // ignore
      }
    };
    void refresh();
    return subscribeDb(() => { void refresh(); });
  }, []);

  const plansByDate = useMemo(() => {
    const map = new Map<string, MealPlanDay>();
    for (const p of plans) map.set(p.date, p);
    return map;
  }, [plans]);

  const minPlanKey = useMemo(() => {
    let min = todayKey;
    for (const p of plans) {
      if (p.date < min) min = p.date;
    }
    return min;
  }, [plans, todayKey]);

  const maxPlanKey = useMemo(() => toDateKey(addDays(parseDateKey(todayKey), 28)), [todayKey]);

  const minWeekStart = useMemo(() => startOfWeek(parseDateKey(minPlanKey)), [minPlanKey]);
  const maxWeekStart = useMemo(() => startOfWeek(parseDateKey(maxPlanKey)), [maxPlanKey]);
  const canGoPrevWeek = weekStart.getTime() > minWeekStart.getTime();
  const canGoNextWeek = weekStart.getTime() < maxWeekStart.getTime();
  const canGoPrevDay = selectedDateKey > minPlanKey;
  const canGoNextDay = selectedDateKey < maxPlanKey;
  const minMonth = useMemo(() => { const d = parseDateKey(minPlanKey); return new Date(d.getFullYear(), d.getMonth(), 1); }, [minPlanKey]);
  const maxMonth = useMemo(() => { const d = parseDateKey(maxPlanKey); return new Date(d.getFullYear(), d.getMonth(), 1); }, [maxPlanKey]);
  const canGoPrevMonth = visibleMonth.getTime() > minMonth.getTime();
  const canGoNextMonth = visibleMonth.getTime() < maxMonth.getTime();

  const getMonthTargetDate = (month: Date, direction: 'prev' | 'next'): Date => {
    const monthStartKey = toDateKey(new Date(month.getFullYear(), month.getMonth(), 1));
    const monthEnd = new Date(month.getFullYear(), month.getMonth() + 1, 0);
    const monthEndKey = toDateKey(monthEnd);
    if (direction === 'prev') {
      const entries = plans
        .map((p) => p.date)
        .filter((d) => d >= monthStartKey && d <= monthEndKey)
        .sort();
      if (entries.length > 0) return parseDateKey(entries[0]!);
    }
    const key = monthStartKey;
    const safeKey = key < minPlanKey ? minPlanKey : key > maxPlanKey ? maxPlanKey : key;
    return parseDateKey(safeKey);
  };



  const recipeById = useMemo(() => {
    const map = new Map<string, Recipe>();
    for (const r of recipes) map.set(r.id, r);
    return map;
  }, [recipes]);

  const weekDays = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const d = addDays(weekStart, i);
      return toDateKey(d);
    });
  }, [weekStart]);

  const displayDays = useMemo(() => {
    return plannerView === 'day' ? [selectedDateKey] : weekDays;
  }, [plannerView, selectedDateKey, weekDays]);

  const handleCalendarSelectDate = (date: Date) => {
    const key = toDateKey(date);
    if (key < minPlanKey || key > maxPlanKey) return;
    setSelectedDateKey(key);
    setWeekStart(startOfWeek(date));
    setVisibleMonth(new Date(date.getFullYear(), date.getMonth(), 1));
  };

  const getDefaultSlot = (date: string): MealSlot => {
    const day = plansByDate.get(date);
    const existingSlots = new Set((day?.meals ?? []).map((m) => m.slot));
    if (!existingSlots.has('breakfast')) return 'breakfast';
    if (!existingSlots.has('lunch')) return 'lunch';
    if (!existingSlots.has('dinner')) return 'dinner';
    return 'adhoc';
  };

  const openAdd = (date: string) => {
    if (!isWithinPlanningWindow(date, todayKey, 28)) {
      message.info('You can plan meals from today up to a month ahead.');
      return;
    }
    setAddDate(date);
    setAddSlot(getDefaultSlot(date));
    setAddRecipeId(null);
    setAddOpen(true);
  };

  const handleAdd = async () => {
    if (!addDate || !addRecipeId) return;
    if (!isWithinPlanningWindow(addDate, todayKey, 28)) {
      message.warning('You can only plan meals from today up to a month ahead.');
      return;
    }
    const day = plansByDate.get(addDate);
    if ((day?.meals ?? []).some((m) => m.slot === addSlot && m.recipeId === addRecipeId)) {
      message.warning('This recipe is already added for this meal slot.');
      return;
    }
    try {
      setSaving(true);
      await addMealToDay(addDate, addSlot, addRecipeId);
      setExpandedKeys((prev) => ({ ...prev, [`${addDate}:${addSlot}`]: true }));
      setAddOpen(false);
      setAddDate(null);
      setAddRecipeId(null);
      toast.success('Meal added to plan.');
    } catch (err) {
      message.error(err instanceof Error ? err.message : 'Could not add meal.');
    } finally {
      setSaving(false);
    }
  };

  const handleStatus = async (date: string, mealItemId: string, recipeName: string, status: 'planned' | 'prepared' | 'deferred') => {
    if (date !== todayKey) return;
    try {
      await updateMealStatusInDay(date, mealItemId, status);
      if (status === 'prepared') {
        toast.success(`${recipeName} was marked as prepared.`);
      } else if (status === 'deferred') {
        toast.warning(`${recipeName} was deferred from the plan.`);
      } else {
        toast.info(`${recipeName} was reset.`);
      }
    } catch (err) {
      message.error(err instanceof Error ? err.message : 'Could not update meal status.');
    }
  };

  const handleRemove = (date: string, mealItemId: string, recipeName: string) => {
    if (!isWithinPlanningWindow(date, todayKey, 28)) {
      message.info('Past or out-of-range plans cannot be edited.');
      return;
    }
    modal.confirm({
      title: 'Remove meal?',
      content: `Do you want to remove ${recipeName} from ${formatDayLabel(date)}, ${formatDateLabel(date)}?`,
      okText: 'Remove',
      okButtonProps: { danger: true },
      centered: true,
      onOk: async () => {
        try {
          await removeMealFromDay(date, mealItemId);
          toast.success('Meal removed.');
        } catch (err) {
          message.error(err instanceof Error ? err.message : 'Could not remove meal.');
        }
      },
    });
  };

  const handleDeleteSlotPlan = (date: string, slot: MealSlot) => {
    if (!isWithinPlanningWindow(date, todayKey, 28)) {
      message.info('Past or out-of-range plans cannot be edited.');
      return;
    }
    modal.confirm({
      title: 'Delete slot plan?',
      content: `Do you want to delete ${SLOT_LABELS[slot]} plan for ${formatDayLabel(date)}, ${formatDateLabel(date)}?`,
      okText: 'Proceed',
      cancelText: 'Cancel',
      okButtonProps: { danger: true },
      centered: true,
      onOk: async () => {
        try {
          await removeSlotFromDay(date, slot);
          toast.success('Slot plan deleted.');
        } catch (err) {
          message.error(err instanceof Error ? err.message : 'Could not delete slot plan.');
        }
      },
    });
  };

  const handleDeleteDayPlan = (date: string) => {
    if (!isWithinPlanningWindow(date, todayKey, 28)) {
      message.info('Past or out-of-range plans cannot be edited.');
      return;
    }
    modal.confirm({
      title: 'Delete meal plan?',
      content: `Do you want to delete meal plan for ${formatDayLabel(date)}, ${formatDateLabel(date)}?`,
      okText: 'Proceed',
      cancelText: 'Cancel',
      okButtonProps: { danger: true },
      centered: true,
      onOk: async () => {
        try {
          await deleteMealPlanDay(date);
          toast.success('Meal plan deleted.');
        } catch (err) {
          message.error(err instanceof Error ? err.message : 'Could not delete meal plan.');
        }
      },
    });
  };

  const recipeOptions = useMemo(() => {
    const day = addDate ? plansByDate.get(addDate) : null;
    const usedForSlot = new Set((day?.meals ?? []).filter((m) => m.slot === addSlot).map((m) => m.recipeId));
    return [...recipes]
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((r) => {
        const foodLabel = dietaryCategoryToFoodLabel(r.dietaryCategory);
        const vegBlocked = !!cookSettings.vegOnly && foodLabel !== 'veg';
        const alreadyAdded = usedForSlot.has(r.id);
        return {
          value: r.id,
          label: r.name,
          disabled: alreadyAdded || vegBlocked,
          recipe: r,
          vegBlocked,
          alreadyAdded,
        };
      });
  }, [recipes, plansByDate, addDate, addSlot, cookSettings.vegOnly]);

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-5 px-2 pb-8 sm:px-4">
      <PageHeader
        title="Meal Planner"
        description="Plan your meals in advance."
        eyebrow="Overview"
      />

      <div className="grid gap-4 lg:grid-cols-1 lg:items-stretch">
        <div className="rasoi-card p-3 sm:p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <p className="min-w-0 flex-1 text-xs text-rasoi-ink/55 dark:text-white/45">
              Plan your meals for up to a month in advance. You can view past plans, but you can&apos;t edit them now.
            </p>
            <div className="inline-flex w-[180px] shrink-0 items-center rounded-full border border-rasoi-ink/10 bg-white/70 p-0.5 dark:border-white/15 dark:bg-white/10" role="group" aria-label="Planner view">
              <button
                type="button"
                onClick={() => {
                  if (plannerView === 'day') return;
                  setPlannerView('day');
                  const key = weekDays.includes(todayKey) ? todayKey : toDateKey(weekStart);
                  const safeKey = key < minPlanKey ? minPlanKey : key > maxPlanKey ? maxPlanKey : key;
                  setSelectedDateKey(safeKey);
                  const d = parseDateKey(safeKey);
                  setVisibleMonth(new Date(d.getFullYear(), d.getMonth(), 1));
                }}
                className={`flex-1 rounded-full px-2.5 py-1 text-center text-xs font-medium transition-all duration-200 ease-out active:scale-[0.97] ${plannerView === 'day' ? 'bg-rasoi-primary text-rasoi-on-primary shadow-sm' : 'text-rasoi-ink/60 hover:text-rasoi-ink dark:text-white/60 dark:hover:text-white'}`}
              >
                Daily
              </button>
              <button
                type="button"
                onClick={() => {
                  if (plannerView === 'week') return;
                  setPlannerView('week');
                  const d = parseDateKey(selectedDateKey);
                  setWeekStart(startOfWeek(d));
                  setVisibleMonth(new Date(d.getFullYear(), d.getMonth(), 1));
                }}
                className={`flex-1 rounded-full px-2.5 py-1 text-center text-xs font-medium transition-all duration-200 ease-out active:scale-[0.97] ${plannerView === 'week' ? 'bg-rasoi-primary text-rasoi-on-primary shadow-sm' : 'text-rasoi-ink/60 hover:text-rasoi-ink dark:text-white/60 dark:hover:text-white'}`}
              >
                Weekly
              </button>
            </div>
          </div>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center rounded-full border border-rasoi-ink/10 bg-white/70 p-0.5 dark:border-white/15 dark:bg-white/10" role="group" aria-label="Month navigation">
              <button
                type="button"
                onClick={() => {
                  const nextMonth = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() - 1, 1);
                  setVisibleMonth(nextMonth);
                  const d = getMonthTargetDate(nextMonth, 'prev');
                  const safeKey = toDateKey(d);
                  setSelectedDateKey(safeKey);
                  setWeekStart(startOfWeek(d));
                }}
                disabled={!canGoPrevMonth}
                className="inline-flex h-7 w-7 items-center justify-center rounded-full text-rasoi-ink/60 transition-all duration-200 ease-out hover:text-rasoi-ink active:scale-[0.97] disabled:opacity-40 dark:text-white/60 dark:hover:text-white"
                aria-label="Previous month"
              >
                <ChevronLeft size={14} />
              </button>
              <span className="min-w-[132px] px-2 text-center text-sm font-semibold text-rasoi-role-text">
                {visibleMonth.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
              </span>
              <button
                type="button"
                onClick={() => {
                  const nextMonth = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() + 1, 1);
                  setVisibleMonth(nextMonth);
                  const d = getMonthTargetDate(nextMonth, 'next');
                  const safeKey = toDateKey(d);
                  setSelectedDateKey(safeKey);
                  setWeekStart(startOfWeek(d));
                }}
                disabled={!canGoNextMonth}
                className="inline-flex h-7 w-7 items-center justify-center rounded-full text-rasoi-ink/60 transition-all duration-200 ease-out hover:text-rasoi-ink active:scale-[0.97] disabled:opacity-40 dark:text-white/60 dark:hover:text-white"
                aria-label="Next month"
              >
                <ChevronRight size={14} />
              </button>
            </div>
            <div className="inline-flex w-[180px] shrink-0 items-center rounded-full border border-rasoi-ink/10 bg-white/70 p-0.5 dark:border-white/15 dark:bg-white/10" role="group" aria-label="Calendar navigation">
              <button
                type="button"
                onClick={() => {
                  if (plannerView === 'day') {
                    const next = addDays(parseDateKey(selectedDateKey), -1);
                    const key = toDateKey(next);
                    if (key < minPlanKey) return;
                    setSelectedDateKey(key);
                    setWeekStart(startOfWeek(next));
                    setVisibleMonth(new Date(next.getFullYear(), next.getMonth(), 1));
                  } else {
                    const next = addDays(weekStart, -7);
                    if (next.getTime() < minWeekStart.getTime()) return;
                    setWeekStart(next);
                    setVisibleMonth(new Date(addDays(next, 3).getFullYear(), addDays(next, 3).getMonth(), 1));
                  }
                }}
                disabled={plannerView === 'day' ? !canGoPrevDay : !canGoPrevWeek}
                className="inline-flex h-7 w-7 items-center justify-center rounded-full text-rasoi-ink/60 transition-all duration-200 ease-out hover:text-rasoi-ink active:scale-[0.97] disabled:opacity-40 dark:text-white/60 dark:hover:text-white"
                aria-label="Previous"
              >
                <ChevronLeft size={14} />
              </button>
              <button
                type="button"
                onClick={() => {
                  const now = new Date();
                  const key = toDateKey(now);
                  const safeKey = key < minPlanKey ? minPlanKey : key > maxPlanKey ? maxPlanKey : key;
                  setSelectedDateKey(safeKey);
                  const d = parseDateKey(safeKey);
                  setWeekStart(startOfWeek(d));
                  setVisibleMonth(new Date(d.getFullYear(), d.getMonth(), 1));
                }}
                className="flex-1 rounded-full px-2.5 py-1 text-center text-xs font-medium whitespace-nowrap text-rasoi-ink/70 transition-all duration-200 ease-out hover:text-rasoi-ink active:scale-[0.97] dark:text-white/70 dark:hover:text-white"
              >
                {plannerView === 'day' ? 'Today' : 'This week'}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (plannerView === 'day') {
                    const next = addDays(parseDateKey(selectedDateKey), 1);
                    const key = toDateKey(next);
                    if (key > maxPlanKey) return;
                    setSelectedDateKey(key);
                    setWeekStart(startOfWeek(next));
                    setVisibleMonth(new Date(next.getFullYear(), next.getMonth(), 1));
                  } else {
                    const next = addDays(weekStart, 7);
                    if (next.getTime() > maxWeekStart.getTime()) return;
                    setWeekStart(next);
                    setVisibleMonth(new Date(addDays(next, 3).getFullYear(), addDays(next, 3).getMonth(), 1));
                  }
                }}
                disabled={plannerView === 'day' ? !canGoNextDay : !canGoNextWeek}
                className="inline-flex h-7 w-7 items-center justify-center rounded-full text-rasoi-ink/60 transition-all duration-200 ease-out hover:text-rasoi-ink active:scale-[0.97] disabled:opacity-40 dark:text-white/60 dark:hover:text-white"
                aria-label="Next"
              >
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-center text-sm">
              <thead>
                <tr className="text-rasoi-ink/45 dark:text-white/40">
                  <th className="w-10 px-1 py-2 font-medium">Wk</th>
                  {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                    <th key={d} className={`px-1 py-2 font-medium ${d === 'Sun' ? 'text-rasoi-error-accent' : ''}`}>{d}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(() => {
                  const first = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth(), 1);
                  const gridStart = addDays(first, -first.getDay());
                  const rows: Date[][] = [];
                  for (let w = 0; w < 6; w++) {
                    const row: Date[] = [];
                    for (let d = 0; d < 7; d++) row.push(addDays(gridStart, w * 7 + d));
                    // include row if it contains any day in visible month
                    if (row.some((d) => d.getMonth() === visibleMonth.getMonth())) rows.push(row);
                  }
                  return rows.map((row) => {
                    const rowWeekNum = getWeekNumber(row[0]!);
                    const rowKeys = row.map((d) => toDateKey(d));
                    const isSelectedWeekRow = plannerView === 'week' && rowKeys.some((k) => weekDays.includes(k));
                    const rowStart = row[0]!;
                    const rowStartKey = rowKeys[0]!;
                    const rowHasAllowed = rowKeys.some((k) => k >= minPlanKey && k <= maxPlanKey);
                    const targetDate = rowKeys.includes(todayKey) ? parseDateKey(todayKey) : (rowStartKey < minPlanKey ? parseDateKey(minPlanKey) : rowStart);
                    return (
                      <tr key={rowKeys[0]}>
                        <td className={`px-1 py-1 ${isSelectedWeekRow ? 'bg-rasoi-primary/[0.07] dark:bg-rasoi-primary/[0.12] rounded-l-lg' : ''}`}>
                          <button
                            type="button"
                            disabled={!rowHasAllowed}
                            onClick={() => handleCalendarSelectDate(targetDate)}
                            className={`mx-auto flex h-7 min-w-7 items-center justify-center rounded-md px-1 text-[10px] font-medium transition-colors ${rowHasAllowed ? 'text-rasoi-ink/45 hover:bg-rasoi-ink/[0.05] hover:text-rasoi-role-text dark:text-white/35 dark:hover:bg-white/[0.06] dark:hover:text-white/70' : 'text-rasoi-ink/20 dark:text-white/15'}`}
                            title={`Week ${rowWeekNum}`}
                          >
                            {rowWeekNum}
                          </button>
                        </td>
                        {row.map((d, dayIndex) => {
                          const key = toDateKey(d);
                          const inMonth = d.getMonth() === visibleMonth.getMonth();
                          const isTodayDate = key === todayKey;
                          const isSunday = d.getDay() === 0;
                          const hasMeals = (plansByDate.get(key)?.meals.length ?? 0) > 0;
                          const isSelected = plannerView === 'week' ? weekDays.includes(key) : key === selectedDateKey;
                          const outOfRange = key < minPlanKey || key > maxPlanKey;
                          return (
                            <td key={key} className={`px-0.5 py-0.5 ${isSelectedWeekRow ? 'bg-rasoi-primary/[0.07] dark:bg-rasoi-primary/[0.12]' : ''} ${isSelectedWeekRow && dayIndex === 6 ? 'rounded-r-lg' : ''}`}>
                              {outOfRange ? (
                                <div className="mx-auto flex h-9 w-9 items-center justify-center rounded-full text-sm text-rasoi-ink/15 dark:text-white/10">
                                  {inMonth ? d.getDate() : ''}
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => handleCalendarSelectDate(d)}
                                  className={[
                                    'relative mx-auto flex h-9 w-9 items-center justify-center rounded-full text-sm transition-colors',
                                    inMonth ? 'text-rasoi-role-text' : 'text-rasoi-ink/25 dark:text-white/20',
                                    isSunday && inMonth ? '!text-red-500 dark:!text-red-400' : '',
                                    isTodayDate ? 'ring-1 ring-rasoi-primary/40 font-semibold' : '',
                                    isSelected && plannerView === 'day' ? 'bg-rasoi-primary/[0.12] font-semibold' : '',
                                    isSelected && plannerView === 'week' ? 'font-semibold' : '',
                                    'hover:bg-rasoi-ink/[0.05] dark:hover:bg-white/[0.06]',
                                  ].join(' ')}
                                  title={key}
                                >
                                  {d.getDate()}
                                  {hasMeals && <span className="absolute bottom-1 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-rasoi-success-accent" />}
                                </button>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  });
                })()}
              </tbody>
            </table>
          </div>

        </div>
      </div>

      <div key={plannerView === 'day' ? `day-${selectedDateKey}` : `week-${toDateKey(weekStart)}`} className={`${plannerView === 'day' ? "grid gap-4" : "grid gap-4 md:grid-cols-2"} rasoi-fade-in`}>
        {displayDays.map((dateKey) => {
          const day = plansByDate.get(dateKey);
          const meals = day?.meals ?? [];
          const isToday = dateKey === todayKey;
          const canAdd = isWithinPlanningWindow(dateKey, todayKey, 28);
          const isPast = parseDateKey(dateKey) < parseDateKey(todayKey);
          const isSunday = parseDateKey(dateKey).getDay() === 0;
          const dayGroups = MEAL_SLOTS.map((slot) => ({ slot, items: meals.filter((m) => m.slot === slot) })).filter((g) => g.items.length > 0);
          const allExpanded = dayGroups.length > 0 && dayGroups.every((g) => !!expandedKeys[`${dateKey}:${g.slot}`]);
          const preparedCount = meals.filter((m) => m.status === 'prepared').length;
          const deferredCount = meals.filter((m) => m.status === 'deferred').length;

          return (
            <div
              key={dateKey}
              className={`rasoi-card flex flex-col p-4 ${plannerView === 'day' ? 'min-h-[240px]' : 'h-[340px]'} ${isToday ? 'ring-1 ring-rasoi-primary/40' : ''} ${isPast ? 'opacity-[0.92]' : ''}`}
            >
              <div className="mb-3 flex items-start justify-between gap-2">
                <div>
                  <p className={`text-[11px] font-semibold uppercase tracking-[0.12em] ${isToday ? 'text-rasoi-primary' : isSunday ? 'text-red-500 dark:text-red-400' : 'text-rasoi-ink/45 dark:text-white/40'}`}>
                    {formatDayLabel(dateKey)}
                  </p>
                  <p className={`mt-0.5 text-sm font-semibold ${isToday ? 'text-rasoi-primary' : 'text-rasoi-role-text'}`}>
                    {formatDateLabel(dateKey)}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  {isToday && <Tag color="green" className="!m-0">Today</Tag>}
                  {preparedCount > 0 && (
                    <Tooltip title="Accepted meals">
                      <span className="inline-flex h-5 items-center gap-1 rounded-full bg-rasoi-success/[0.12] px-1.5 text-[10px] font-semibold text-rasoi-success-accent">
                        <Check size={10} />
                        {preparedCount}
                      </span>
                    </Tooltip>
                  )}
                  {deferredCount > 0 && (
                    <Tooltip title="Deferred meals">
                      <span className="inline-flex h-5 items-center gap-1 rounded-full bg-rasoi-warning/[0.12] px-1.5 text-[10px] font-semibold text-rasoi-warning-accent">
                        <Clock3 size={10} />
                        {deferredCount}
                      </span>
                    </Tooltip>
                  )}
                  {meals.length > 0 && (
                    <Tooltip title="Total meals">
                      <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-rasoi-primary/[0.1] px-1.5 text-[10px] font-semibold text-rasoi-primary">
                        {meals.length}
                      </span>
                    </Tooltip>
                  )}
                  {dayGroups.length > 0 && (
                    <Tooltip title={allExpanded ? 'Collapse all slots' : 'Expand all slots'}>
                      <button
                        type="button"
                        onClick={() => {
                          setExpandedKeys((prev) => {
                            const next = { ...prev };
                            for (const g of dayGroups) next[`${dateKey}:${g.slot}`] = !allExpanded;
                            return next;
                          });
                        }}
                        className="inline-flex h-6 w-6 items-center justify-center rounded-full text-rasoi-ink/45 transition-colors hover:bg-rasoi-ink/[0.05] hover:text-rasoi-ink dark:text-white/40 dark:hover:bg-white/[0.06] dark:hover:text-white/75"
                        aria-label={allExpanded ? 'Collapse all slots' : 'Expand all slots'}
                      >
                        {allExpanded ? <ChevronsDownUp size={14} /> : <ChevronsUpDown size={14} />}
                      </button>
                    </Tooltip>
                  )}
                  {dayGroups.length > 0 && canAdd && (
                    <Tooltip title="Delete day plan">
                      <button
                        type="button"
                        onClick={() => handleDeleteDayPlan(dateKey)}
                        className="inline-flex h-6 w-6 items-center justify-center rounded-full text-rasoi-error-accent transition-colors hover:bg-rasoi-error-accent/10 hover:text-rasoi-error-accent"
                        aria-label="Delete day plan"
                      >
                        <Trash2 size={14} />
                      </button>
                    </Tooltip>
                  )}
                </div>
              </div>

              <div className={plannerView === 'day' ? "relative flex-1" : "relative min-h-0 flex-1"}>
                <div className={plannerView === 'day' ? "flex flex-col gap-2" : "flex h-full flex-col gap-2 overflow-y-auto pr-0.5"}>
                {meals.length === 0 ? (
                  <div className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-rasoi-ink/10 px-2 py-4 text-center text-xs text-rasoi-ink/40 dark:border-white/10 dark:text-white/30">
                    No meals planned
                  </div>
                ) : (
                  MEAL_SLOTS
                    .map((slot) => ({ slot, items: meals.filter((m) => m.slot === slot) }))
                    .filter((g) => g.items.length > 0)
                    .map((group) => {
                      const slotColor = SLOT_DOT_COLORS[group.slot];
                      const expandKey = `${dateKey}:${group.slot}`;
                      const expanded = isExpanded(expandKey);
                      const slotPrepared = group.items.filter((m) => (m as { status?: string }).status === 'prepared').length;
                      const slotDeferred = group.items.filter((m) => (m as { status?: string }).status === 'deferred').length;
                      return (
                        <div key={group.slot} className="space-y-1">
                          <div
                            className="flex w-full items-center gap-1 rounded-lg border px-2.5 py-1.5"
                            style={{
                              borderColor: `color-mix(in srgb, ${slotColor} 35%, transparent)`,
                              backgroundColor: `color-mix(in srgb, ${slotColor} 12%, transparent)`,
                            }}
                          >
                            <button
                              type="button"
                              onClick={() => toggleExpanded(expandKey)}
                              className="flex min-w-0 flex-1 items-center gap-2 text-left"
                            >
                              <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: slotColor }} />
                              <span className="min-w-0 flex-1 truncate text-xs font-semibold text-rasoi-role-text">{SLOT_LABELS[group.slot]}</span>
                              {slotPrepared > 0 && (
                                <Tooltip title="Accepted meals">
                                  <span className="inline-flex items-center gap-0.5 text-[10px] font-medium text-rasoi-success-accent">
                                    <Check size={10} />{slotPrepared}
                                  </span>
                                </Tooltip>
                              )}
                              {slotDeferred > 0 && (
                                <Tooltip title="Deferred meals">
                                  <span className="inline-flex items-center gap-0.5 text-[10px] font-medium text-rasoi-warning-accent">
                                    <Clock3 size={10} />{slotDeferred}
                                  </span>
                                </Tooltip>
                              )}
                              <Tooltip title="Total meals">
                                <span className="text-[10px] text-rasoi-ink/45 dark:text-white/40">{group.items.length}</span>
                              </Tooltip>
                              <ChevronDown size={13} className={`shrink-0 text-rasoi-ink/45 transition-transform dark:text-white/40 ${expanded ? '' : '-rotate-90'}`} />
                            </button>
                            {canAdd && (
                              <Tooltip title="Delete slot plan">
                                <button
                                  type="button"
                                  onClick={() => handleDeleteSlotPlan(dateKey, group.slot)}
                                  className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-rasoi-error-accent transition-colors hover:bg-rasoi-error-accent/10 hover:text-rasoi-error-accent"
                                  aria-label={`Delete ${SLOT_LABELS[group.slot]} plan`}
                                >
                                  <Trash2 size={12} />
                                </button>
                              </Tooltip>
                            )}
                          </div>
                          {expanded && group.items.map((meal) => {
                            const recipe = recipeById.get(meal.recipeId);
                            const recipeName = recipe?.name ?? 'Recipe not found';
                            const foodLabel = recipe ? dietaryCategoryToFoodLabel(recipe.dietaryCategory) : null;
                            const status = (meal as { status?: string }).status ?? 'planned';
                            const isPrepared = status === 'prepared';
                            const isDeferred = status === 'deferred';
                            const isResolved = isPrepared || isDeferred;
                            const nameClass = isPrepared
                              ? 'text-rasoi-success-accent line-through decoration-rasoi-success-accent/60'
                              : isDeferred
                                ? 'text-rasoi-warning-accent line-through decoration-rasoi-warning-accent/60'
                                : 'text-rasoi-role-text hover:text-rasoi-primary';
                            return (
                              <div
                                key={meal.id}
                                className={`group flex items-center gap-2 rounded-md pl-5 pr-2.5 py-1.5 ${isResolved ? 'bg-rasoi-ink/[0.02] dark:bg-white/[0.02]' : 'hover:bg-rasoi-ink/[0.03] dark:hover:bg-white/[0.04]'}`}
                              >
                                <span className={isResolved ? 'inline-flex shrink-0 grayscale opacity-60' : 'inline-flex shrink-0'}>
                                  {foodLabel ? <FoodLabelIndicator state={foodLabel} size={13} className="shrink-0" /> : <span className="h-3 w-3 shrink-0 rounded-full border border-rasoi-ink/15 dark:border-white/15" />}
                                </span>
                                {recipe && !isResolved ? (
                                  <button
                                    type="button"
                                    onClick={() => navigate(`/recipes/${recipe.id}`)}
                                    className={`min-w-0 flex-1 truncate text-left text-xs font-medium transition-colors ${nameClass}`}
                                    title={recipeName}
                                  >
                                    {recipeName}
                                  </button>
                                ) : (
                                  <p className={`min-w-0 flex-1 truncate text-xs font-medium ${isResolved ? nameClass : 'text-rasoi-ink/45 dark:text-white/40'}`} title={recipeName}>
                                    {recipeName}
                                  </p>
                                )}
                                {isPrepared && (
                                  <Tooltip title="Accepted">
                                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-rasoi-success/[0.12] px-1.5 py-0.5 text-[10px] font-medium text-rasoi-success-accent">
                                      <Check size={10} />
                                    </span>
                                  </Tooltip>
                                )}
                                {isDeferred && (
                                  <Tooltip title="Deferred">
                                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-rasoi-warning/[0.12] px-1.5 py-0.5 text-[10px] font-medium text-rasoi-warning-accent">
                                      <Clock3 size={10} />
                                    </span>
                                  </Tooltip>
                                )}
                                {canAdd && isToday && !isResolved && (
                                  <>
                                    <Tooltip title="Accept Meal Preparation">
                                      <button
                                        type="button"
                                        onClick={() => void handleStatus(dateKey, meal.id, recipeName, 'prepared')}
                                        className="shrink-0 rounded-md p-0.5 text-rasoi-success-accent transition hover:bg-rasoi-success/[0.12]"
                                        aria-label="Accept meal"
                                      >
                                        <Check size={12} />
                                      </button>
                                    </Tooltip>
                                    <Tooltip title="Defer Meal Preparation">
                                      <button
                                        type="button"
                                        onClick={() => void handleStatus(dateKey, meal.id, recipeName, 'deferred')}
                                        className="shrink-0 rounded-md p-0.5 text-rasoi-warning-accent transition hover:bg-rasoi-warning/[0.12]"
                                        aria-label="Defer meal"
                                      >
                                        <Clock3 size={12} />
                                      </button>
                                    </Tooltip>
                                  </>
                                )}
                                {canAdd && isToday && isResolved && (
                                  <Tooltip title="Undo">
                                    <button
                                      type="button"
                                      onClick={() => void handleStatus(dateKey, meal.id, recipeName, 'planned')}
                                      className="shrink-0 rounded-md p-0.5 text-rasoi-ink/55 transition hover:bg-rasoi-ink/[0.06] hover:text-rasoi-ink dark:text-white/55 dark:hover:bg-white/[0.08] dark:hover:text-white"
                                      aria-label="Undo meal status"
                                    >
                                      <Undo2 size={12} />
                                    </button>
                                  </Tooltip>
                                )}
                                {canAdd && !isResolved && (
                                  <Tooltip title="Remove meal">
                                    <button
                                      type="button"
                                      onClick={() => handleRemove(dateKey, meal.id, recipeName)}
                                      className="shrink-0 rounded-md p-0.5 text-rasoi-error-accent transition hover:bg-rasoi-error-accent/10 hover:text-rasoi-error-accent dark:text-rasoi-error-accent dark:hover:bg-rasoi-error-accent/10"
                                      aria-label="Remove meal"
                                    >
                                      <Trash2 size={12} />
                                    </button>
                                  </Tooltip>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      );
                    })
                )}
                </div>
                {plannerView !== 'day' && meals.length >= 6 && (
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-6 bg-gradient-to-t from-white/90 to-transparent dark:from-rasoi-surface/90" />
                )}
              </div>
              {plannerView !== 'day' && meals.length >= 6 && (
                <p className="mt-1 text-center text-[10px] text-rasoi-ink/40 dark:text-white/35">Scroll for more</p>
              )}

              <div className="mt-2">
                {canAdd ? (
                  <Button
                    type="dashed"
                    block
                    size="small"
                    icon={<Plus size={13} />}
                    onClick={() => openAdd(dateKey)}
                  >
                    Add meal
                  </Button>
                ) : (
                  <div className="flex items-center justify-center gap-1.5 rounded-lg border border-dashed border-rasoi-ink/10 px-2 py-1.5 text-xs text-rasoi-ink/40 dark:border-white/10 dark:text-white/35">
                    <X size={13} />
                    <span>Edit not allowed</span>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>


      <Modal
        open={addOpen}
        title={addDate ? `Add meal — ${formatDayLabel(addDate)}, ${formatDateLabel(addDate)}` : 'Add meal'}
        onCancel={() => { setAddOpen(false); setAddDate(null); setAddRecipeId(null); }}
        onOk={() => void handleAdd()}
        okText="Add to plan"
        okButtonProps={{ disabled: !addRecipeId, loading: saving }}
        destroyOnClose
      >
        <div className="space-y-4 px-1 py-2">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-rasoi-role-text">Meal slot</label>
            <Select<MealSlot>
              value={addSlot}
              onChange={(slot) => {
                setAddSlot(slot);
                if (addDate && addRecipeId) {
                  const day = plansByDate.get(addDate);
                  if ((day?.meals ?? []).some((m) => m.slot === slot && m.recipeId === addRecipeId)) {
                    setAddRecipeId(null);
                  }
                }
              }}
              className="w-full"
              options={MEAL_SLOTS.map((slot) => ({ value: slot, label: SLOT_LABELS[slot] }))}
              optionRender={(option) => <SlotPill slot={option.value as MealSlot} />}
              labelRender={(option) => <SlotPill slot={option.value as MealSlot} />}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-rasoi-role-text">Recipe</label>
            <Select
              value={addRecipeId ?? undefined}
              onChange={(v) => setAddRecipeId(v)}
              className="w-full"
              placeholder="Search and select a recipe"
              showSearch
              filterOption={(input, option) => {
                const r = (option as { recipe?: Recipe } | undefined)?.recipe;
                if (!r) return false;
                const q = input.trim();
                if (!q) return true;
                const ql = q.toLowerCase();
                return Math.max(
                  matchScore(r.name, q),
                  matchScore(r.cuisine || '', q),
                  r.name.toLowerCase().includes(ql) ? 1 : 0,
                  ...(r.tags || []).map((t) => matchScore(t, q)),
                  ...((r.alsoKnownAs || []).map((a) => matchScore(a, q))),
                ) >= 0.45;
              }}
              options={recipeOptions}
              optionRender={(option) => {
                const data = option.data as { recipe: Recipe; disabled?: boolean; vegBlocked?: boolean; alreadyAdded?: boolean };
                const r = data.recipe;
                const foodLabel = dietaryCategoryToFoodLabel(r.dietaryCategory);
                const disabled = !!data.disabled;
                return (
                  <div className={`flex items-start gap-2.5 py-0.5 ${disabled ? 'opacity-45' : ''}`}>
                    <div className="h-9 w-9 shrink-0 overflow-hidden rounded-lg bg-rasoi-ink/5 dark:bg-white/5">
                      {r.imageDataUrl ? <img draggable={false} src={r.imageDataUrl} alt="" className="h-full w-full object-cover" /> : <RecipeImagePlaceholder iconSize={18} name={r.name} />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex min-w-0 items-start gap-1.5">
                        {foodLabel ? <FoodLabelIndicator state={foodLabel} size={13} className="mt-0.5" /> : null}
                        <p className="truncate text-[13px] font-medium leading-5 text-rasoi-role-text">{r.name}</p>
                        {data.alreadyAdded && <span className="ml-auto shrink-0 text-[10px] text-rasoi-ink/40 dark:text-white/35">Already added</span>}
                        {!data.alreadyAdded && data.vegBlocked && <span className="ml-auto shrink-0 text-[10px] text-rasoi-ink/40 dark:text-white/35">Veg only</span>}
                      </div>
                      <RecipeTags recipe={r} size="sm" className="mt-0.5 flex flex-wrap items-start gap-1" showUserTags={false} />
                    </div>
                  </div>
                );
              }}
              notFoundContent={recipes.length === 0 ? 'No recipes available' : 'No matching recipe'}
              listHeight={320}
            />
          </div>
          <p className="text-xs text-rasoi-ink/50 dark:text-white/40">
            You can plan meals from today up to a month ahead. Past days are view-only.
          </p>
        </div>
      </Modal>
    </div>
  );
}
