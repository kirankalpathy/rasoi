import { useEffect, useMemo, useState } from 'react';
import { App, Button, Modal, Select, Tag } from 'antd';
import { ChevronDown, ChevronsDownUp, ChevronsUpDown, ChevronLeft, ChevronRight, Plus, Trash2, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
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
  isWithinPlanningWindow,
  loadMealPlans,
  parseDateKey,
  removeMealFromDay,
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
  adhoc: '#8A7B72',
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
  const navigate = useNavigate();
  const { settings: cookSettings } = useCookModeSettings();
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [plans, setPlans] = useState<MealPlanDay[]>([]);
  const [weekStart, setWeekStart] = useState(() => startOfWeek(new Date()));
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
  const toggleExpanded = (key: string) => setExpandedKeys((prev) => ({ ...prev, [key]: !prev[key] }));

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

  const maxPlanKey = useMemo(() => toDateKey(addDays(parseDateKey(todayKey), 21)), [todayKey]);

  const minWeekStart = useMemo(() => startOfWeek(parseDateKey(minPlanKey)), [minPlanKey]);
  const maxWeekStart = useMemo(() => startOfWeek(parseDateKey(maxPlanKey)), [maxPlanKey]);
  const canGoPrev = weekStart.getTime() > minWeekStart.getTime();
  const canGoNext = weekStart.getTime() < maxWeekStart.getTime();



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

  const handleCalendarSelectDate = (date: Date) => {
    const key = toDateKey(date);
    if (key < minPlanKey || key > maxPlanKey) return;
    setWeekStart(startOfWeek(date));
    setVisibleMonth(new Date(date.getFullYear(), date.getMonth(), 1));
  };

  const openAdd = (date: string) => {
    if (!isWithinPlanningWindow(date, todayKey, 21)) {
      message.info('You can plan meals from today up to 3 weeks ahead.');
      return;
    }
    setAddDate(date);
    setAddSlot('dinner');
    setAddRecipeId(null);
    setAddOpen(true);
  };

  const handleAdd = async () => {
    if (!addDate || !addRecipeId) return;
    if (!isWithinPlanningWindow(addDate, todayKey, 21)) {
      message.warning('You can only plan meals from today up to 3 weeks ahead.');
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
      message.success('Meal added to plan.');
    } catch (err) {
      message.error(err instanceof Error ? err.message : 'Could not add meal.');
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = (date: string, mealItemId: string, recipeName: string) => {
    modal.confirm({
      title: 'Remove meal?',
      content: `Remove "${recipeName}" from this day?`,
      okText: 'Remove',
      okButtonProps: { danger: true },
      centered: true,
      onOk: async () => {
        try {
          await removeMealFromDay(date, mealItemId);
          message.success('Meal removed.');
        } catch (err) {
          message.error(err instanceof Error ? err.message : 'Could not remove meal.');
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
          <p className="mb-3 text-xs text-rasoi-ink/55 dark:text-white/45">
            Plan your meals for up to 3 weeks in advance. You can view past plans, but you can&apos;t edit them now.
          </p>
          <div className="mb-3 flex items-center justify-between gap-2">
            <p className="text-sm font-semibold text-rasoi-role-text">
              {visibleMonth.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
            </p>
            <div className="flex items-center gap-1">
              <Button size="small" type="text" onClick={() => { const now = new Date(); setWeekStart(startOfWeek(now)); setVisibleMonth(new Date(now.getFullYear(), now.getMonth(), 1)); }}>This week</Button>
              <Button size="small" type="text" icon={<ChevronLeft size={14} />} onClick={() => setWeekStart((w) => { const next = addDays(w, -7); setVisibleMonth(new Date(addDays(next, 3).getFullYear(), addDays(next, 3).getMonth(), 1)); return next; })} disabled={!canGoPrev} />
              <Button size="small" type="text" icon={<ChevronRight size={14} />} onClick={() => setWeekStart((w) => { const next = addDays(w, 7); setVisibleMonth(new Date(addDays(next, 3).getFullYear(), addDays(next, 3).getMonth(), 1)); return next; })} disabled={!canGoNext} />
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-center text-sm">
              <thead>
                <tr className="text-rasoi-ink/45 dark:text-white/40">
                  <th className="w-10 px-1 py-2 font-medium">Wk</th>
                  {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                    <th key={d} className={`px-1 py-2 font-medium ${d === 'Sun' ? 'text-red-500 dark:text-red-400' : ''}`}>{d}</th>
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
                    const isSelectedWeek = rowKeys.some((k) => weekDays.includes(k));
                    const rowStart = row[0]!;
                    const rowStartKey = rowKeys[0]!;
                    const rowHasAllowed = rowKeys.some((k) => k >= minPlanKey && k <= maxPlanKey);
                    const targetDate = rowKeys.includes(todayKey) ? parseDateKey(todayKey) : (rowStartKey < minPlanKey ? parseDateKey(minPlanKey) : rowStart);
                    return (
                      <tr key={rowKeys[0]}>
                        <td className={`px-1 py-1 ${isSelectedWeek ? 'bg-rasoi-primary/[0.07] dark:bg-rasoi-primary/[0.12] rounded-l-lg' : ''}`}>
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
                          const isSelected = weekDays.includes(key);
                          const outOfRange = key < minPlanKey || key > maxPlanKey;
                          return (
                            <td key={key} className={`px-0.5 py-0.5 ${isSelectedWeek ? 'bg-rasoi-primary/[0.07] dark:bg-rasoi-primary/[0.12]' : ''} ${isSelectedWeek && dayIndex === 6 ? 'rounded-r-lg' : ''}`}>
                              {outOfRange ? (
                                <div className="mx-auto flex h-8 w-full max-w-10 items-center justify-center rounded-lg text-sm text-rasoi-ink/15 dark:text-white/10">
                                  {inMonth ? d.getDate() : ''}
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => handleCalendarSelectDate(d)}
                                  className={[
                                    'relative mx-auto flex h-8 w-full max-w-10 items-center justify-center rounded-lg text-sm transition-colors',
                                    inMonth ? 'text-rasoi-role-text' : 'text-rasoi-ink/25 dark:text-white/20',
                                    isSunday && inMonth ? '!text-red-500 dark:!text-red-400' : '',
                                    isTodayDate ? 'ring-1 ring-rasoi-primary/40 font-semibold' : '',
                                    isSelected ? 'font-semibold' : '',
                                    'hover:bg-rasoi-ink/[0.05] dark:hover:bg-white/[0.06]',
                                  ].join(' ')}
                                  title={key}
                                >
                                  {d.getDate()}
                                  {hasMeals && <span className={`absolute bottom-1 left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full ${isSunday ? 'bg-red-500' : 'bg-rasoi-primary'}`} />}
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
        {false && (
          <div className="rasoi-card p-4">
            <p className="text-sm font-semibold text-rasoi-role-text">Meal slots</p>
            <div className="mt-3 flex flex-col items-start gap-2">
              {MEAL_SLOTS.map((slot) => (
                <SlotPill key={slot} slot={slot} />
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-7">
        {weekDays.map((dateKey) => {
          const day = plansByDate.get(dateKey);
          const meals = day?.meals ?? [];
          const isToday = dateKey === todayKey;
          const canAdd = isWithinPlanningWindow(dateKey, todayKey, 21);
          const isPast = parseDateKey(dateKey) < parseDateKey(todayKey);
          const isSunday = parseDateKey(dateKey).getDay() === 0;
          const dayGroups = MEAL_SLOTS.map((slot) => ({ slot, items: meals.filter((m) => m.slot === slot) })).filter((g) => g.items.length > 0);
          const allExpanded = dayGroups.length > 0 && dayGroups.every((g) => !!expandedKeys[`${dateKey}:${g.slot}`]);

          return (
            <div
              key={dateKey}
              className={`rasoi-card flex h-[340px] flex-col p-4 ${isToday ? 'ring-1 ring-rasoi-primary/40' : ''} ${isPast ? 'opacity-[0.92]' : ''}`}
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
                  {meals.length > 0 && (
                    <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-rasoi-primary/[0.1] px-1.5 text-[10px] font-semibold text-rasoi-primary">
                      {meals.length}
                    </span>
                  )}
                  {dayGroups.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setExpandedKeys((prev) => {
                          const next = { ...prev };
                          for (const g of dayGroups) next[`${dateKey}:${g.slot}`] = !allExpanded;
                          return next;
                        });
                      }}
                      className="inline-flex h-6 w-6 items-center justify-center rounded-md text-rasoi-ink/45 transition-colors hover:bg-rasoi-ink/[0.05] hover:text-rasoi-ink dark:text-white/40 dark:hover:bg-white/[0.06] dark:hover:text-white/75"
                      title={allExpanded ? 'Collapse all slots' : 'Expand all slots'}
                      aria-label={allExpanded ? 'Collapse all slots' : 'Expand all slots'}
                    >
                      {allExpanded ? <ChevronsDownUp size={14} /> : <ChevronsUpDown size={14} />}
                    </button>
                  )}
                </div>
              </div>

              <div className="relative min-h-0 flex-1">
                <div className="flex h-full flex-col gap-2 overflow-y-auto pr-0.5">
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
                      const expanded = !!expandedKeys[expandKey];
                      return (
                        <div key={group.slot} className="space-y-1">
                          <button
                            type="button"
                            onClick={() => toggleExpanded(expandKey)}
                            className="flex w-full items-center gap-2 rounded-lg border px-2.5 py-1.5 text-left"
                            style={{
                              borderColor: `color-mix(in srgb, ${slotColor} 35%, transparent)`,
                              backgroundColor: `color-mix(in srgb, ${slotColor} 12%, transparent)`,
                            }}
                          >
                            <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: slotColor }} />
                            <span className="min-w-0 flex-1 truncate text-xs font-semibold text-rasoi-role-text">{SLOT_LABELS[group.slot]}</span>
                            <span className="text-[10px] text-rasoi-ink/45 dark:text-white/40">{group.items.length}</span>
                            <ChevronDown size={13} className={`shrink-0 text-rasoi-ink/45 transition-transform dark:text-white/40 ${expanded ? '' : '-rotate-90'}`} />
                          </button>
                          {expanded && group.items.map((meal) => {
                            const recipe = recipeById.get(meal.recipeId);
                            const recipeName = recipe?.name ?? 'Recipe not found';
                            const foodLabel = recipe ? dietaryCategoryToFoodLabel(recipe.dietaryCategory) : null;
                            return (
                              <div
                                key={meal.id}
                                className="group ml-2 flex items-center gap-2 rounded-md px-2 py-1.5 hover:bg-rasoi-ink/[0.03] dark:hover:bg-white/[0.04]"
                              >
                                {foodLabel ? <FoodLabelIndicator state={foodLabel} size={13} className="shrink-0" /> : <span className="h-3 w-3 shrink-0 rounded-full border border-rasoi-ink/15 dark:border-white/15" />}
                                {recipe ? (
                                  <button
                                    type="button"
                                    onClick={() => navigate(`/recipes/${recipe.id}`)}
                                    className="min-w-0 flex-1 truncate text-left text-xs font-medium text-rasoi-role-text hover:text-rasoi-primary"
                                    title={recipeName}
                                  >
                                    {recipeName}
                                  </button>
                                ) : (
                                  <p className="min-w-0 flex-1 truncate text-xs font-medium text-rasoi-ink/45 dark:text-white/40" title={recipeName}>
                                    {recipeName}
                                  </p>
                                )}
                                <button
                                  type="button"
                                  onClick={() => handleRemove(dateKey, meal.id, recipeName)}
                                  className="shrink-0 rounded-md p-0.5 text-rasoi-ink/35 opacity-70 transition hover:bg-black/5 hover:text-rasoi-danger-accent group-hover:opacity-100 dark:text-white/35 dark:hover:bg-white/10"
                                  aria-label="Remove meal"
                                  title="Remove meal"
                                >
                                  <Trash2 size={12} />
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      );
                    })
                )}
                </div>
                {meals.length >= 6 && (
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-6 bg-gradient-to-t from-white/90 to-transparent dark:from-[#1a1a1a]/90" />
                )}
              </div>
              {meals.length >= 6 && (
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
            You can plan meals from today up to 3 weeks ahead. Past days are view-only.
          </p>
        </div>
      </Modal>
    </div>
  );
}
