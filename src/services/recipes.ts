import { DEFAULT_CUISINES } from '../config/recipeConfig';
import { Course, DietaryCategory, Measure, SkillLevel, type Ingredient, type Recipe, type RecipeInput, type RecipeStep } from '../types/recipe';
import { allRecords, deleteRecord, getRecord, putRecord } from './sqlite';

function uid(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function normalizeIngredient(raw: unknown): Ingredient | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Partial<Ingredient>;
  const ingredient = typeof r.ingredient === 'string' ? r.ingredient : '';
  const quantity = typeof r.quantity === 'number' && Number.isFinite(r.quantity) ? r.quantity : null;
  const measureValues = new Set<string>(Object.values(Measure).map((m) => m.value));
  const rawMeasure = typeof r.measure === 'string' ? r.measure : '';
  const legacyMeasureMap: Record<string, Measure> = { piece: Measure.Piece.value, clove: Measure.Clove.value, pack: Measure.Packet.value, mg: Measure.Gram.value };
  const mappedMeasure = measureValues.has(rawMeasure) ? (rawMeasure as Measure) : (legacyMeasureMap[rawMeasure] ?? '');
  const comments = typeof r.comments === 'string' ? r.comments : '';
  const isMainIngredient = r.isMainIngredient === true;
  if (!ingredient.trim() && quantity === null && !mappedMeasure && !comments.trim()) return null;
  return { ingredient, quantity, measure: mappedMeasure, isMainIngredient, comments };
}

function normalizeIngredients(raw: unknown): Ingredient[] {
  if (!Array.isArray(raw)) return [];
  const items = raw.map(normalizeIngredient).filter((r): r is Ingredient => r !== null);
  let mainCount = 0;
  return items.map((item) => {
    if (!item.isMainIngredient) return item;
    if (mainCount < 3) { mainCount += 1; return item; }
    return { ...item, isMainIngredient: false };
  });
}

function normalizeStep(raw: unknown): RecipeStep | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Partial<RecipeStep>;
  const instruction = typeof r.instruction === 'string' ? r.instruction : '';
  if (!instruction.trim()) return null;
  const level = r.level === 1 ? 1 : 0;
  return { instruction, level };
}

function normalizeSteps(raw: unknown): RecipeStep[] {
  if (!Array.isArray(raw)) return [];
  const parsed = raw.map(normalizeStep).filter((r): r is RecipeStep => r !== null);
  // ensure sub-steps always have a parent step
  let hasParent = false;
  return parsed.map((s) => {
    if (s.level === 0) { hasParent = true; return s; }
    if (!hasParent) return { ...s, level: 0 };
    return s;
  });
}

function normalizeRecipe(raw: Partial<Recipe> | null | undefined): Recipe | null {
  if (!raw || typeof raw !== 'object') return null;
  if (typeof raw.id !== 'string' || !raw.id) return null;
  if (typeof raw.name !== 'string' || !raw.name.trim()) return null;
  const courseValues = new Set<string>(Object.values(Course));
  const skillValues = new Set<string>(Object.values(SkillLevel));
  const dietValues = new Set<string>(Object.values(DietaryCategory));
  const rawCourse = ((raw.course as string) === 'unknown' || (raw.course as string) === 'custom') ? Course.Other : raw.course;
  return {
    id: raw.id,
    name: raw.name.trim(),
    cuisine: typeof raw.cuisine === 'string' ? raw.cuisine : '',
    course: courseValues.has(rawCourse as string) ? (rawCourse as Course) : Course.Other,
    skillLevel: skillValues.has(raw.skillLevel as string) ? (raw.skillLevel as SkillLevel) : SkillLevel.Beginner,
    dietaryCategory: dietValues.has(raw.dietaryCategory as string) ? (raw.dietaryCategory as DietaryCategory) : DietaryCategory.Other,
    imageDataUrl: typeof raw.imageDataUrl === 'string' && raw.imageDataUrl ? raw.imageDataUrl : undefined,
    favourite: raw.favourite === true,
    servings: typeof raw.servings === 'number' && Number.isFinite(raw.servings) && raw.servings >= 1 ? Math.floor(raw.servings) : 1,
    yieldCount: typeof (raw as any).yieldCount === 'number' && Number.isFinite((raw as any).yieldCount) && (raw as any).yieldCount >= 1 ? Math.floor((raw as any).yieldCount) : 1,
    prepTimeMinutes: typeof (raw as any).prepTimeMinutes === 'number' && Number.isFinite((raw as any).prepTimeMinutes) ? Math.min(180, Math.max(0, Math.floor((raw as any).prepTimeMinutes))) : 0,
    cookTimeMinutes: typeof (raw as any).cookTimeMinutes === 'number' && Number.isFinite((raw as any).cookTimeMinutes) ? Math.min(360, Math.max(0, Math.floor((raw as any).cookTimeMinutes))) : 0,
    ingredients: normalizeIngredients((raw as any).ingredients),
    steps: normalizeSteps((raw as any).steps),
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString(),
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : new Date().toISOString(),
  };
}

function recipeExtra(r: Recipe) {
  return {
    name: r.name,
    cuisine: r.cuisine,
    course: r.course,
    skillLevel: r.skillLevel,
    dietaryCategory: r.dietaryCategory,
    favourite: r.favourite ? 1 : 0,
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
  };
}

export async function loadRecipes(): Promise<Recipe[]> {
  const rows = await allRecords<Recipe>('recipes', 'updatedAt DESC');
  return rows.map((r) => normalizeRecipe(r)).filter((r): r is Recipe => r !== null);
}

export async function getRecipe(id: string): Promise<Recipe | null> {
  const raw = await getRecord<Recipe>('recipes', id);
  return normalizeRecipe(raw);
}

function sanitizeIngredients(ingredients: Ingredient[] | undefined): Ingredient[] {
  const filtered = (ingredients ?? []).filter((r) =>
    r.ingredient.trim() || r.quantity !== null || r.measure || r.comments.trim()
  );
  let mainCount = 0;
  return filtered.map((item) => {
    if (!item.isMainIngredient) return item;
    if (mainCount < 3) { mainCount += 1; return item; }
    return { ...item, isMainIngredient: false };
  });
}

function sanitizeSteps(steps: RecipeStep[] | undefined): RecipeStep[] {
  const filtered = (steps ?? []).filter((s) => s.instruction.trim()).map((s) => ({ instruction: s.instruction, level: s.level === 1 ? 1 : 0 as 0 | 1 }));
  let hasParent = false;
  return filtered.map((s) => {
    if (s.level === 0) { hasParent = true; return s; }
    if (!hasParent) return { ...s, level: 0 as 0 | 1 };
    return s;
  });
}

export async function createRecipe(input: RecipeInput): Promise<Recipe> {
  const now = new Date().toISOString();
  const recipe: Recipe = { ...input, ingredients: sanitizeIngredients(input.ingredients), steps: sanitizeSteps(input.steps), id: uid(), createdAt: now, updatedAt: now };
  await putRecord('recipes', recipe.id, recipe, recipeExtra(recipe));
  // ensure cuisine exists
  if (recipe.cuisine.trim()) await addCuisine(recipe.cuisine);
  return recipe;
}

export async function updateRecipe(id: string, input: RecipeInput): Promise<Recipe | null> {
  const existing = await getRecipe(id);
  if (!existing) return null;
  const updated: Recipe = { ...existing, ...input, ingredients: sanitizeIngredients(input.ingredients), steps: sanitizeSteps(input.steps), id: existing.id, createdAt: existing.createdAt, updatedAt: new Date().toISOString() };
  await putRecord('recipes', updated.id, updated, recipeExtra(updated));
  if (updated.cuisine.trim()) await addCuisine(updated.cuisine);
  return updated;
}

export async function deleteRecipe(id: string): Promise<void> {
  await deleteRecord('recipes', id);
}

export async function restoreRecipe(recipe: Recipe): Promise<void> {
  await putRecord('recipes', recipe.id, recipe, recipeExtra(recipe));
}

export async function toggleFavourite(id: string): Promise<Recipe | null> {
  const existing = await getRecipe(id);
  if (!existing) return null;
  const updated: Recipe = { ...existing, favourite: !existing.favourite, updatedAt: new Date().toISOString() };
  await putRecord('recipes', updated.id, updated, recipeExtra(updated));
  return updated;
}

export async function loadCuisines(): Promise<string[]> {
  const rows = await allRecords<{ id: string; name: string }>('cuisines', 'name ASC');
  const custom = rows.map((r) => r.name).filter((n) => typeof n === 'string' && n.trim());
  const all = [...DEFAULT_CUISINES, ...custom];
  return Array.from(new Set(all.map((c) => c.trim()).filter(Boolean))).sort((a, b) => a.localeCompare(b));
}

export async function addCuisine(name: string): Promise<string[]> {
  const trimmed = name.trim();
  if (!trimmed) return loadCuisines();
  const existsInDefaults = DEFAULT_CUISINES.some((c) => c.toLowerCase() === trimmed.toLowerCase());
  if (!existsInDefaults) {
    const existing = await allRecords<{ id: string; name: string }>('cuisines', 'name ASC');
    const found = existing.some((c) => c.name.toLowerCase() === trimmed.toLowerCase());
    if (!found) {
      const now = new Date().toISOString();
      const rec = { id: uid(), name: trimmed, createdAt: now, updatedAt: now };
      await putRecord('cuisines', rec.id, rec, { name: rec.name, createdAt: rec.createdAt, updatedAt: rec.updatedAt });
    }
  }
  return loadCuisines();
}

export async function deleteCuisineAndReassign(name: string): Promise<string[]> {
  const trimmed = name.trim();
  if (!trimmed) return loadCuisines();
  if (DEFAULT_CUISINES.some((c) => c.toLowerCase() === trimmed.toLowerCase())) {
    return loadCuisines();
  }

  const recipes = await loadRecipes();
  const toUpdate = recipes.filter((r) => r.cuisine.trim().toLowerCase() === trimmed.toLowerCase());
  for (const r of toUpdate) {
    const updated: Recipe = { ...r, cuisine: 'Other', updatedAt: new Date().toISOString() };
    await putRecord('recipes', updated.id, updated, recipeExtra(updated));
  }

  const cuisineRows = await allRecords<{ id: string; name: string }>('cuisines', 'name ASC');
  const target = cuisineRows.find((c) => c.name.trim().toLowerCase() === trimmed.toLowerCase());
  if (target) {
    await deleteRecord('cuisines', target.id);
  }

  return loadCuisines();
}
