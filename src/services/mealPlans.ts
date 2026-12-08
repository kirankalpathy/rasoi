import type { MealPlanDay, MealPlanDayInput, MealPlanItem, MealPlanStatus, MealSlot } from '../types/mealPlan';
import { MEAL_SLOT_ORDER, MEAL_SLOTS } from '../types/mealPlan';
import { allRecords, deleteRecord, getRecord, putRecord } from './sqlite';

function uid(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function isDateKey(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function normalizeSlot(value: unknown): MealSlot {
  return typeof value === 'string' && (MEAL_SLOTS as string[]).includes(value) ? (value as MealSlot) : 'dinner';
}

function normalizeMealItem(raw: unknown): MealPlanItem | null {
  if (!raw || typeof raw !== 'object') return null;
  const item = raw as Partial<MealPlanItem & { status?: unknown }>;
  if (typeof item.recipeId !== 'string' || !item.recipeId) return null;
  const status = item.status === 'prepared' || item.status === 'deferred' || item.status === 'planned' ? item.status : 'planned';
  return {
    id: typeof item.id === 'string' && item.id ? item.id : uid(),
    slot: normalizeSlot(item.slot),
    recipeId: item.recipeId,
    status,
  };
}

function normalizeDay(raw: Partial<MealPlanDay> | null | undefined): MealPlanDay | null {
  if (!raw || typeof raw !== 'object') return null;
  const date = isDateKey(raw.date) ? raw.date : isDateKey(raw.id) ? raw.id : null;
  if (!date) return null;
  const meals = Array.isArray(raw.meals)
    ? raw.meals.map(normalizeMealItem).filter((m): m is MealPlanItem => m !== null)
    : [];
  return {
    id: date,
    date,
    meals: sortMeals(meals),
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString(),
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : new Date().toISOString(),
  };
}

function extra(day: MealPlanDay): Record<string, string | number | null> {
  return {
    date: day.date,
    createdAt: day.createdAt,
    updatedAt: day.updatedAt,
  };
}

export function toDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function parseDateKey(key: string): Date {
  const [ys, ms, ds] = key.split('-');
  return new Date(Number(ys), Number(ms) - 1, Number(ds));
}

export function startOfWeek(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  const day = d.getDay(); // 0 Sun
  d.setDate(d.getDate() - day); // Sunday start
  return d;
}

export function addDays(date: Date, days: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

export function isWithinPlanningWindow(dateKey: string, todayKey: string, maxFutureDays = 28): boolean {
  const date = parseDateKey(dateKey);
  const today = parseDateKey(todayKey);
  date.setHours(0, 0, 0, 0);
  today.setHours(0, 0, 0, 0);
  const diffDays = Math.round((date.getTime() - today.getTime()) / 86400000);
  return diffDays >= 0 && diffDays <= maxFutureDays;
}

export async function loadMealPlans(): Promise<MealPlanDay[]> {
  const rows = await allRecords<MealPlanDay>('meal_plans', 'date DESC');
  return rows.map(normalizeDay).filter((d): d is MealPlanDay => d !== null);
}

export async function getMealPlanByDate(date: string): Promise<MealPlanDay | null> {
  if (!isDateKey(date)) return null;
  const raw = await getRecord<MealPlanDay>('meal_plans', date);
  return normalizeDay(raw);
}

export async function upsertMealPlanDay(input: MealPlanDayInput): Promise<MealPlanDay> {
  if (!isDateKey(input.date)) throw new Error('Invalid meal plan date.');
  const existing = await getMealPlanByDate(input.date);
  const now = new Date().toISOString();
  const day: MealPlanDay = {
    id: input.date,
    date: input.date,
    meals: input.meals.map(normalizeMealItem).filter((m): m is MealPlanItem => m !== null),
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
  if (day.meals.length === 0) {
    // keep empty day? better delete to avoid clutter
    await deleteRecord('meal_plans', day.id);
    return day;
  }
  await putRecord('meal_plans', day.id, day, extra(day));
  return day;
}

export function sortMeals(meals: MealPlanItem[]): MealPlanItem[] {
  return [...meals].sort((a, b) => (MEAL_SLOT_ORDER[a.slot] - MEAL_SLOT_ORDER[b.slot]));
}

export async function addMealToDay(date: string, slot: MealSlot, recipeId: string): Promise<MealPlanDay> {
  if (!isDateKey(date)) throw new Error('Invalid meal plan date.');
  const existing = await getMealPlanByDate(date);
  const existingMeals = existing?.meals ?? [];
  if (existingMeals.some((m) => m.slot === slot && m.recipeId === recipeId)) {
    throw new Error('This recipe is already added for this meal slot.');
  }
  const now = new Date().toISOString();
  const next: MealPlanDay = {
    id: date,
    date,
    meals: sortMeals([...existingMeals, { id: uid(), slot, recipeId }]),
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
  await putRecord('meal_plans', next.id, next, extra(next));
  return next;
}

export async function removeMealFromDay(date: string, mealItemId: string): Promise<MealPlanDay | null> {
  const existing = await getMealPlanByDate(date);
  if (!existing) return null;
  const nextMeals = existing.meals.filter((m) => m.id !== mealItemId);
  if (nextMeals.length === 0) {
    await deleteRecord('meal_plans', date);
    return { ...existing, meals: [], updatedAt: new Date().toISOString() };
  }
  const next: MealPlanDay = { ...existing, meals: nextMeals, updatedAt: new Date().toISOString() };
  await putRecord('meal_plans', next.id, next, extra(next));
  return next;
}

export async function updateMealStatusInDay(date: string, mealItemId: string, status: MealPlanStatus): Promise<MealPlanDay | null> {
  const existing = await getMealPlanByDate(date);
  if (!existing) return null;
  const nextMeals = existing.meals.map((m) => (m.id === mealItemId ? { ...m, status } : m));
  const next: MealPlanDay = { ...existing, meals: nextMeals, updatedAt: new Date().toISOString() };
  await putRecord('meal_plans', next.id, next, extra(next));
  return next;
}

export async function removeSlotFromDay(date: string, slot: MealSlot): Promise<MealPlanDay | null> {
  const existing = await getMealPlanByDate(date);
  if (!existing) return null;
  const nextMeals = existing.meals.filter((m) => m.slot !== slot);
  if (nextMeals.length === 0) {
    await deleteRecord('meal_plans', date);
    return { ...existing, meals: [], updatedAt: new Date().toISOString() };
  }
  const next: MealPlanDay = { ...existing, meals: sortMeals(nextMeals), updatedAt: new Date().toISOString() };
  await putRecord('meal_plans', next.id, next, extra(next));
  return next;
}

export async function deleteMealPlanDay(date: string): Promise<void> {
  if (!isDateKey(date)) return;
  await deleteRecord('meal_plans', date);
}

export async function loadPastMealPlans(todayKey: string): Promise<MealPlanDay[]> {
  const plans = await loadMealPlans();
  return plans.filter((p) => p.date < todayKey);
}

export async function deletePastMealPlans(todayKey: string): Promise<number> {
  const past = await loadPastMealPlans(todayKey);
  for (const p of past) {
    await deleteRecord('meal_plans', p.date);
  }
  return past.length;
}
