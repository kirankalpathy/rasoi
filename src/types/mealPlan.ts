export type MealSlot = 'breakfast' | 'brunch' | 'lunch' | 'snack' | 'dinner' | 'adhoc';

export const MEAL_SLOT_ORDER = {
  breakfast: 1,
  brunch: 2,
  lunch: 3,
  snack: 4,
  dinner: 5,
  adhoc: 6,
} as const satisfies Record<MealSlot, number>;

export const MEAL_SLOTS: MealSlot[] = ['breakfast', 'brunch', 'lunch', 'snack', 'dinner', 'adhoc'];

export type MealPlanStatus = 'planned' | 'prepared' | 'deferred';

export interface MealPlanItem {
  id: string;
  slot: MealSlot;
  recipeId: string;
  status?: MealPlanStatus;
}

export interface MealPlanDay {
  id: string; // YYYY-MM-DD
  date: string; // YYYY-MM-DD
  meals: MealPlanItem[];
  createdAt: string;
  updatedAt: string;
}

export interface MealPlanDayInput {
  date: string;
  meals: MealPlanItem[];
}
