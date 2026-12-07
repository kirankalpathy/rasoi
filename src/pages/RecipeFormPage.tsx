import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Button, Checkbox, Form, Input, InputNumber, Modal, Select, Tag, Tooltip, Upload } from 'antd';
import { AlertTriangle, ArrowDown, ArrowUp, ChefHat, ChevronsRight, ClipboardList, Clock, IndentDecrease, IndentIncrease, Link2, Plus, ShoppingBasket, Star, Trash2, Undo2, Upload as UploadIcon, UtensilsCrossed, X } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import PageHeader from '../components/common/PageHeader';
import { COURSE_OPTIONS, CUSTOM_CUISINE_COLOR, CUSTOM_CUISINE_ICON, DEFAULT_CUISINE_OPTIONS, DEFAULT_CUISINES, DIETARY_CATEGORY_OPTIONS, MEASURE_OPTIONS, SKILL_LEVEL_OPTIONS } from '../config/recipeConfig';
import { useI18n } from '../i18n';
import { addCuisine, createRecipe, deleteCuisineAndReassign, getRecipe, loadCuisines, loadRecipes, updateRecipe } from '../services/recipes';
import { Course, DietaryCategory, SkillLevel, type Ingredient, type Recipe, type RecipeInput, type RecipeStep, type ServedWithItem } from '../types/recipe';
import { useToast } from '../components/common/toast/ToastProvider';
import { useUnsavedChangesPrompt } from '../hooks/useUnsavedChangesPrompt';
import MarkdownEditor from '../components/common/MarkdownEditor';
import { getTagColorProps } from '../utils/color';
import { formatQuantity, hasQuantityValue, normalizeQuantityInput } from '../utils/quantity';

interface FormValues {
  name: string;
  cuisine?: string;
  course: Course;
  skillLevel: SkillLevel;
  tags?: string[];
  alsoKnownAs?: string[];
  dietaryCategory: DietaryCategory;
}

function toDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

type IngredientRow = Ingredient & { id: string };

function rowId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function emptyIngredientRow(): IngredientRow {
  return { id: rowId(), ingredient: '', quantity: null, measure: '', isMainIngredient: false, comments: '' };
}

function hasIngredientContent(row: Ingredient): boolean {
  return !!row.ingredient.trim() || hasQuantityValue(row.quantity) || !!row.measure || !!row.comments.trim();
}

function ensureTrailingEmptyRow(rows: IngredientRow[], min = 1): IngredientRow[] {
  const next = [...rows];
  const last = next[next.length - 1];
  if (!last || hasIngredientContent(last)) next.push(emptyIngredientRow());
  while (next.length < min) next.push(emptyIngredientRow());
  return next;
}

type StepRow = RecipeStep & { id: string };

function emptyStepRow(): StepRow {
  return { id: rowId(), instruction: '', level: 0 };
}

function hasStepContent(row: RecipeStep): boolean {
  return !!row.instruction.trim();
}

function ensureTrailingEmptyStepRow(rows: StepRow[], min = 1): StepRow[] {
  const next = [...rows];
  const last = next[next.length - 1];
  if (!last || hasStepContent(last)) next.push(emptyStepRow());
  while (next.length < min) next.push(emptyStepRow());
  return next;
}

function normalizeStepLevels(rows: StepRow[]): StepRow[] {
  let hasParent = false;
  return rows.map((r) => {
    if (r.level === 0) { hasParent = true; return r; }
    if (!hasParent) return { ...r, level: 0 as 0 | 1 };
    return r;
  });
}

function getStepBlockIndices(rows: StepRow[], index: number): number[] {
  const row = rows[index];
  if (!row) return [];
  if (row.level === 1) return [index];
  const indices = [index];
  for (let i = index + 1; i < rows.length; i++) {
    const next = rows[i];
    if (!next || next.level === 0) break;
    indices.push(i);
  }
  return indices;
}

export default function RecipeFormPage() {
  const { id } = useParams<{ id: string }>();
  const isEdit = !!id;
  const { t } = useI18n();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [form] = Form.useForm<FormValues>();
  const watchedTags = Form.useWatch('tags', form) ?? [];
  const watchedAlsoKnownAs = Form.useWatch('alsoKnownAs', form) ?? [];
  const watchedName = Form.useWatch('name', form) ?? '';
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [cuisines, setCuisines] = useState<string[]>([]);
  const [recentCuisines, setRecentCuisines] = useState<string[]>([]);
  const [cuisineSearch, setCuisineSearch] = useState('');
  const [imageDataUrl, setImageDataUrl] = useState<string | undefined>(undefined);
  const [servings, setServings] = useState<number>(1);
  const [prepTimeMinutes, setPrepTimeMinutes] = useState<number>(0);
  const [cookTimeMinutes, setCookTimeMinutes] = useState<number>(0);
  const [servedWith, setServedWith] = useState<ServedWithItem[]>([]);
  const [tagSuggestions, setTagSuggestions] = useState<string[]>([]);
  const [alsoKnownAsSuggestions, setAlsoKnownAsSuggestions] = useState<string[]>([]);
  const [allRecipes, setAllRecipes] = useState<Recipe[]>([]);
  const [ingredients, setIngredients] = useState<IngredientRow[]>(() => ensureTrailingEmptyRow([]));
  const [selectedIngredientIds, setSelectedIngredientIds] = useState<string[]>([]);
  const ingredientsHistoryRef = useRef<IngredientRow[][]>([]);
  const [canUndoIngredients, setCanUndoIngredients] = useState(false);
  const [steps, setSteps] = useState<StepRow[]>(() => ensureTrailingEmptyStepRow([]));
  const hydratedRef = useRef(false);
  const initialSnapshotRef = useRef('');
  const [formTick, setFormTick] = useState(0);
  const currentSnapshot = useMemo(() => {
    const vals = form.getFieldsValue();
    return JSON.stringify({
      vals,
      imageDataUrl: imageDataUrl ?? '',
      servings, prepTimeMinutes, cookTimeMinutes,
      ingredients: ingredients.filter(hasIngredientContent).map(({ id, ...r }) => r),
      steps: steps.filter(hasStepContent).map(({ id, ...r }) => r),
      servedWith,
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form, formTick, imageDataUrl, servings, prepTimeMinutes, cookTimeMinutes, ingredients, steps, servedWith]);
  const isDirty = hydratedRef.current && initialSnapshotRef.current !== '' && initialSnapshotRef.current !== '__saved__' && currentSnapshot !== initialSnapshotRef.current;
  useUnsavedChangesPrompt(isDirty);
  const [selectedStepIds, setSelectedStepIds] = useState<string[]>([]);
  const stepsHistoryRef = useRef<StepRow[][]>([]);
  const [canUndoSteps, setCanUndoSteps] = useState(false);
  const pendingCuisineAddRef = useRef<string | null>(null);
  const protectedCuisineRef = useRef<string | null>(null);

  useEffect(() => {
    const init = async () => {
      try {
        const [allCuisines, recipes] = await Promise.all([loadCuisines(), loadRecipes()]);
        setCuisines(allCuisines);
        const seen = new Set<string>();
        const allRecipesData = await loadRecipes();
        setAllRecipes(allRecipesData);
        const recent: string[] = [];
        for (const r of recipes) {
          const c = r.cuisine?.trim();
          if (!c) continue;
          const key = c.toLowerCase();
          if (seen.has(key)) continue;
          seen.add(key);
          recent.push(c);
          if (recent.length >= 3) break;
        }
        setRecentCuisines(recent);

        if (isEdit && id) {
          const existing = await getRecipe(id);
          setRecipe(existing);
          if (existing) {
            setImageDataUrl(existing.imageDataUrl);
            setServings(existing.servings ?? 1);
            setPrepTimeMinutes(existing.prepTimeMinutes ?? 0);
            setCookTimeMinutes(existing.cookTimeMinutes ?? 0);
            setServedWith(existing.servedWith ?? []);
            setIngredients(ensureTrailingEmptyRow((existing.ingredients ?? []).map((r) => ({ ...r, id: rowId(), quantity: r.quantity === null || r.quantity === undefined || r.quantity === '' ? null : formatQuantity(r.quantity) }))));
            setSelectedIngredientIds([]);
            ingredientsHistoryRef.current = [];
            setCanUndoIngredients(false);
            setSteps(ensureTrailingEmptyStepRow((existing.steps ?? []).map((r) => ({ ...r, id: rowId() }))));
            setSelectedStepIds([]);
            stepsHistoryRef.current = [];
            setCanUndoSteps(false);
            form.setFieldsValue({
              name: existing.name,
              cuisine: existing.cuisine || undefined,
              course: existing.course,
              skillLevel: existing.skillLevel,
              tags: existing.tags ?? [],
              alsoKnownAs: existing.alsoKnownAs ?? [],
              dietaryCategory: existing.dietaryCategory,
            });
          }
        } else {
          setServings(1);
          setPrepTimeMinutes(0);
          setCookTimeMinutes(0);
          setServedWith([]);
          setIngredients(ensureTrailingEmptyRow([]));
          setSelectedIngredientIds([]);
          ingredientsHistoryRef.current = [];
          setCanUndoIngredients(false);
          setSteps(ensureTrailingEmptyStepRow([]));
          setSelectedStepIds([]);
          stepsHistoryRef.current = [];
          setCanUndoSteps(false);
          form.setFieldsValue({
            name: '',
            cuisine: 'Other',
            course: Course.Other,
            skillLevel: SkillLevel.Beginner,
            tags: [],
            alsoKnownAs: [],
            dietaryCategory: DietaryCategory.Other,
          });
        }
      } catch (e) {
        console.error('Failed to load recipe form', e);
      } finally {
        setLoading(false);
      }
    };
    void init();
  }, [id, isEdit, form]);

  const refreshCuisines = async () => {
    const [allCuisines, recipes] = await Promise.all([loadCuisines(), loadRecipes()]);
    setCuisines(allCuisines);
    const seen = new Set<string>();
    const recent: string[] = [];
    const tagSeen = new Set<string>();
    const tags: string[] = [];
    const akaSeen = new Set<string>();
    const aka: string[] = [];
    for (const r of recipes) {
      const c = r.cuisine?.trim();
      if (c) {
        const key = c.toLowerCase();
        if (!seen.has(key)) { seen.add(key); if (recent.length < 3) recent.push(c); }
      }
      for (const t of r.tags ?? []) {
        const tag = t.trim();
        if (!tag) continue;
        const k = tag.toLowerCase();
        if (tagSeen.has(k)) continue;
        tagSeen.add(k);
        tags.push(tag);
      }
      for (const n of r.alsoKnownAs ?? []) {
        const name = n.trim();
        if (!name) continue;
        const k = name.toLowerCase();
        if (akaSeen.has(k)) continue;
        akaSeen.add(k);
        aka.push(name);
      }
    }
    setRecentCuisines(recent);
    setTagSuggestions(tags.sort((a, b) => a.localeCompare(b)));
    setAlsoKnownAsSuggestions(aka.sort((a, b) => a.localeCompare(b)));
  };

  const handleDeleteCuisine = async (name: string) => {
    await deleteCuisineAndReassign(name);
    const current = form.getFieldValue('cuisine');
    if (typeof current === 'string' && current.trim().toLowerCase() === name.trim().toLowerCase()) {
      form.setFieldValue('cuisine', 'Other');
    }
    await refreshCuisines();
  };

  const cuisineOptions = useMemo(() => {
    const q = cuisineSearch.trim().toLowerCase();
    const matches = (c: string) => !q || c.toLowerCase().includes(q);
    const recentSet = new Set(recentCuisines.map((c) => c.toLowerCase()));
    const recent = recentCuisines.filter((c) => matches(c));
    const available = cuisines
      .filter((c) => !recentSet.has(c.toLowerCase()))
      .filter(matches)
      .sort((a, b) => {
        const aOther = a.toLowerCase() === 'other';
        const bOther = b.toLowerCase() === 'other';
        if (aOther && !bOther) return 1;
        if (!aOther && bOther) return -1;
        return a.localeCompare(b);
      });

    const hasAnyMatch = recent.length > 0 || available.length > 0;
    const showAdd = q.length > 0 && !cuisines.some((c) => c.toLowerCase() === q);

    const renderCuisineLabel = (c: string) => {
      const meta = DEFAULT_CUISINE_OPTIONS.find((d) => d.name.toLowerCase() === c.toLowerCase());
      const Icon = meta?.icon ?? CUSTOM_CUISINE_ICON;
      const color = meta?.color ?? CUSTOM_CUISINE_COLOR;
      const isCustom = !DEFAULT_CUISINES.some((d) => d.toLowerCase() === c.toLowerCase());
      return (
        <span className="flex w-full items-center justify-between gap-2">
          <span className="inline-flex min-w-0 items-center gap-2">
            <Icon size={14} style={{ color }} className="shrink-0" />
            <span className="min-w-0 truncate">{c}</span>
          </span>
          {isCustom && (
            <button
              type="button"
              className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded text-red-500 hover:bg-red-500/10"
              aria-label={`Delete ${c}`}
              onMouseDown={(e) => { e.preventDefault(); e.stopPropagation(); }}
              onClick={(e) => { e.preventDefault(); e.stopPropagation(); void handleDeleteCuisine(c); }}
            >
              <X size={12} />
            </button>
          )}
        </span>
      );
    };

    const renderCuisineDisplay = (c: string) => {
      const meta = DEFAULT_CUISINE_OPTIONS.find((d) => d.name.toLowerCase() === c.toLowerCase());
      const Icon = meta?.icon ?? CUSTOM_CUISINE_ICON;
      const color = meta?.color ?? CUSTOM_CUISINE_COLOR;
      return (
        <span className="inline-flex items-center gap-2">
          <Icon size={14} style={{ color }} className="shrink-0" />
          <span className="truncate">{c}</span>
        </span>
      );
    };

    const groups: Array<{ label: ReactNode; options: Array<{ value: string; label: ReactNode; displayLabel?: ReactNode }> }> = [];
    if (recent.length > 0) {
      groups.push({ label: 'Recently Used', options: recent.map((c) => ({ value: c, label: renderCuisineLabel(c), displayLabel: renderCuisineDisplay(c) })) });
    }
    if (available.length > 0) {
      groups.push({ label: 'Available Cuisines', options: available.map((c) => ({ value: c, label: renderCuisineLabel(c), displayLabel: renderCuisineDisplay(c) })) });
    }

    if (showAdd) {
      const addOption = {
        value: `__add__:${cuisineSearch.trim()}`,
        displayLabel: cuisineSearch.trim(),
        label: (
          <span className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-rasoi-primary px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-rasoi-primary/90 dark:bg-rasoi-accent dark:text-rasoi-ink dark:hover:bg-rasoi-accent/90">
            <Plus size={14} />
            <span>{cuisineSearch.trim()}</span>
          </span>
        ),
      };
      if (hasAnyMatch) {
        groups.push({ label: ' ', options: [addOption] });
      } else {
        return [{ label: ' ', options: [addOption] }];
      }
    }
    return groups;
  }, [cuisines, recentCuisines, cuisineSearch, handleDeleteCuisine]);

  const onCuisineChange = async (value: string) => {
    if (value.startsWith('__add__:')) {
      const name = value.slice('__add__:'.length).trim();
      if (!name) return;
      pendingCuisineAddRef.current = name.toLowerCase();
      protectedCuisineRef.current = name;
      setCuisines((prev) => (prev.some((c) => c.toLowerCase() === name.toLowerCase()) ? prev : [...prev, name]));
      form.setFieldsValue({ cuisine: name });
      setCuisineSearch('');
      try {
        const next = await addCuisine(name);
        setCuisines(next);
        form.setFieldsValue({ cuisine: name });
      } finally {
        window.setTimeout(() => { pendingCuisineAddRef.current = null; }, 500);
      }
      return;
    }
    if (pendingCuisineAddRef.current) return;
    if (protectedCuisineRef.current && value !== protectedCuisineRef.current) {
      if (value === 'Other' || !value) {
        form.setFieldsValue({ cuisine: protectedCuisineRef.current });
        return;
      }
      protectedCuisineRef.current = null;
    } else if (protectedCuisineRef.current && value === protectedCuisineRef.current) {
      protectedCuisineRef.current = null;
    }
    form.setFieldsValue({ cuisine: value });
    setCuisineSearch('');
  };

  const pushIngredientsHistory = (snapshot: IngredientRow[]) => {
    ingredientsHistoryRef.current = [...ingredientsHistoryRef.current.slice(-49), snapshot.map((r) => ({ ...r }))];
    setCanUndoIngredients(true);
  };

  const undoIngredients = () => {
    const prevHistory = ingredientsHistoryRef.current;
    if (prevHistory.length === 0) return;
    const previous = prevHistory[prevHistory.length - 1];
    if (!previous) return;
    ingredientsHistoryRef.current = prevHistory.slice(0, -1);
    setCanUndoIngredients(ingredientsHistoryRef.current.length > 0);
    setIngredients(ensureTrailingEmptyRow(previous.map((r) => ({ ...r, id: r.id || rowId() }))));
    setSelectedIngredientIds([]);
  };

  const updateIngredient = (index: number, patch: Partial<Ingredient>) => {
    setIngredients((prev) => {
      const next = prev.map((row, i) => (i === index ? { ...row, ...patch } : row));
      return ensureTrailingEmptyRow(next);
    });
  };

  const allIngredientIds = ingredients.map((r) => r.id);
  const selectedSet = new Set(selectedIngredientIds);
  const allSelected = ingredients.length > 0 && selectedIngredientIds.length === ingredients.length;
  const someSelected = selectedIngredientIds.length > 0 && !allSelected;

  const toggleSelectAllIngredients = (checked: boolean) => {
    setSelectedIngredientIds(checked ? allIngredientIds : []);
  };

  const toggleSelectIngredient = (id: string, checked: boolean) => {
    setSelectedIngredientIds((prev) => (checked ? (prev.includes(id) ? prev : [...prev, id]) : prev.filter((x) => x !== id)));
  };

  const moveSelectedIngredients = (direction: -1 | 1) => {
    if (selectedIngredientIds.length === 0) return;
    setIngredients((prev) => {
      const selected = new Set(selectedIngredientIds);
      const indices = prev.reduce<number[]>((acc, r, i) => {
        if (selected.has(r.id)) acc.push(i);
        return acc;
      }, []);
      if (indices.length === 0) return prev;
      const first = indices[0];
      const lastIdx = indices[indices.length - 1];
      if (first === undefined || lastIdx === undefined) return prev;
      const next = [...prev];
      if (direction === -1) {
        if (first === 0) return prev;
        for (const i of indices) {
          const a = next[i - 1];
          const b = next[i];
          if (a && b) {
            next[i - 1] = b;
            next[i] = a;
          }
        }
      } else {
        if (lastIdx === next.length - 1) return prev;
        for (let k = indices.length - 1; k >= 0; k--) {
          const i = indices[k];
          if (i === undefined) continue;
          const a = next[i];
          const b = next[i + 1];
          if (a && b) {
            next[i] = b;
            next[i + 1] = a;
          }
        }
      }
      return next;
    });
  };

  const deleteSelectedIngredients = () => {
    if (selectedIngredientIds.length === 0) return;
    setIngredients((prev) => {
      pushIngredientsHistory(prev);
      const selected = new Set(selectedIngredientIds);
      const remaining = prev.filter((r) => !selected.has(r.id));
      return ensureTrailingEmptyRow(remaining, 1);
    });
    setSelectedIngredientIds([]);
  };

  const pushStepsHistory = (snapshot: StepRow[]) => {
    stepsHistoryRef.current = [...stepsHistoryRef.current.slice(-49), snapshot.map((r) => ({ ...r }))];
    setCanUndoSteps(true);
  };

  const undoSteps = () => {
    const prevHistory = stepsHistoryRef.current;
    if (prevHistory.length === 0) return;
    const previous = prevHistory[prevHistory.length - 1];
    if (!previous) return;
    stepsHistoryRef.current = prevHistory.slice(0, -1);
    setCanUndoSteps(stepsHistoryRef.current.length > 0);
    setSteps(ensureTrailingEmptyStepRow(normalizeStepLevels(previous.map((r) => ({ ...r, id: r.id || rowId() })))));
    setSelectedStepIds([]);
  };

  const updateStep = (index: number, patch: Partial<RecipeStep>) => {
    setSteps((prev) => {
      const next = prev.map((row, i) => (i === index ? { ...row, ...patch } : row));
      return ensureTrailingEmptyStepRow(normalizeStepLevels(next));
    });
  };

  const allStepIds = steps.map((r) => r.id);
  const selectedStepSet = new Set(selectedStepIds);
  const allStepsSelected = steps.length > 0 && selectedStepIds.length === steps.length;
  const someStepsSelected = selectedStepIds.length > 0 && !allStepsSelected;
  const selectedStepRows = steps.filter((r) => selectedStepSet.has(r.id));
  const hasSelectedSteps = selectedStepRows.some((r) => r.level === 0);
  const hasSelectedSubsteps = selectedStepRows.some((r) => r.level === 1);
  const canIndentSelection = selectedStepRows.length > 0 && hasSelectedSteps && !hasSelectedSubsteps;
  const canOutdentSelection = selectedStepRows.length > 0 && hasSelectedSubsteps && !hasSelectedSteps;

  const toggleSelectAllSteps = (checked: boolean) => {
    setSelectedStepIds(checked ? allStepIds : []);
  };

  const toggleSelectStep = (id: string, checked: boolean) => {
    setSelectedStepIds((prev) => (checked ? (prev.includes(id) ? prev : [...prev, id]) : prev.filter((x) => x !== id)));
  };

  const indentStepById = (id: string) => {
    setSteps((prev) => {
      const next = prev.map((r) => ({ ...r }));
      const i = next.findIndex((r) => r.id === id);
      const row = next[i];
      if (i <= 0 || !row || row.level === 1) return prev;
      next[i] = { ...row, level: 1 };
      return ensureTrailingEmptyStepRow(normalizeStepLevels(next));
    });
  };

  const outdentStepById = (id: string) => {
    setSteps((prev) => {
      const next = prev.map((r) => (r.id === id && r.level === 1 ? { ...r, level: 0 as 0 | 1 } : { ...r }));
      const changed = next.some((r, i) => r.level !== prev[i]?.level);
      return changed ? ensureTrailingEmptyStepRow(normalizeStepLevels(next)) : prev;
    });
  };

  const indentSelectedSteps = () => {
    if (!canIndentSelection) return;
    setSteps((prev) => {
      const selected = new Set(selectedStepIds);
      const next = prev.map((r) => ({ ...r }));
      let changed = false;
      for (let i = 0; i < next.length; i++) {
        const row = next[i];
        if (!row || !selected.has(row.id) || row.level === 1) continue;
        if (i === 0) continue;
        next[i] = { ...row, level: 1 };
        changed = true;
      }
      return changed ? ensureTrailingEmptyStepRow(normalizeStepLevels(next)) : prev;
    });
  };

  const outdentSelectedSteps = () => {
    if (!canOutdentSelection) return;
    setSteps((prev) => {
      const selected = new Set(selectedStepIds);
      const next = prev.map((r) => (selected.has(r.id) && r.level === 1 ? { ...r, level: 0 as 0 | 1 } : { ...r }));
      const changed = next.some((r, i) => r.level !== prev[i]?.level);
      return changed ? ensureTrailingEmptyStepRow(normalizeStepLevels(next)) : prev;
    });
  };

  const expandSelectedStepIdsWithChildren = (rows: StepRow[], ids: Set<string>) => {
    const out = new Set<string>();
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      if (!row || !ids.has(row.id)) continue;
      out.add(row.id);
      if (row.level === 0) {
        for (let j = i + 1; j < rows.length; j++) {
          const child = rows[j];
          if (!child || child.level === 0) break;
          out.add(child.id);
        }
      }
    }
    return out;
  };

  const moveSelectedSteps = (direction: -1 | 1, ids?: string[]) => {
    const targetIds = ids ?? selectedStepIds;
    if (targetIds.length === 0) return;
    setSteps((prev) => {
      const selected = expandSelectedStepIdsWithChildren(prev, new Set(targetIds));
      const indices = prev.reduce<number[]>((acc, r, i) => { if (selected.has(r.id)) acc.push(i); return acc; }, []);
      if (indices.length === 0) return prev;

      // Build movable blocks: parent blocks as a whole, substeps individually (but only within same parent)
      const blocks: number[][] = [];
      for (let i = 0; i < indices.length; i++) {
        const idx = indices[i]!;
        const row = prev[idx];
        if (!row) continue;
        if (row.level === 0) {
          const block = getStepBlockIndices(prev, idx);
          if (block.every((b) => selected.has(prev[b]!.id))) {
            blocks.push(block);
            while (i + 1 < indices.length && block.includes(indices[i + 1]!)) i++;
          } else {
            blocks.push([idx]);
          }
        } else {
          blocks.push([idx]);
        }
      }

      const next = [...prev];
      if (direction === -1) {
        for (const block of blocks) {
          const first = block[0]!;
          if (first === 0) continue;
          const prevRow = next[first - 1];
          const movingRow = next[first];
          if (!movingRow) continue;
          // substep cannot move above its parent
          if (movingRow.level === 1 && prevRow && prevRow.level === 0) continue;
          // don't move a level0 block into middle of another block in invalid way
          const slice = block.map((i) => next[i]!);
          next.splice(first - 1 + block.length, 0, ...slice);
          // remove original positions (shifted by insert? easier rebuild)
        }
      }

      // Simpler, reliable move: rebuild by swapping blocks
      const arr = [...prev];
      const blockIds = blocks.map((b) => b.map((i) => arr[i]!.id));
      const idToRow = new Map(arr.map((r) => [r.id, r]));
      const orderedIds = arr.map((r) => r.id);

      if (direction === -1) {
        for (const ids of blockIds) {
          const firstIdx = orderedIds.indexOf(ids[0]!);
          if (firstIdx <= 0) continue;
          const movingRow = idToRow.get(ids[0]!);
          const prevId = orderedIds[firstIdx - 1]!;
          const prevRow = idToRow.get(prevId);
          if (movingRow?.level === 1 && prevRow?.level === 0) continue;
          // if prev is a substep of a different block and we're moving a level0 block, move above that whole parent block? simpler: swap with previous element/block
          // find block that contains prevId
          let swapBlock = blockIds.find((b) => b.includes(prevId));
          if (!swapBlock) swapBlock = [prevId];
          if (ids.some((id) => swapBlock!.includes(id))) continue;
          // prevent moving substep outside its parent: prevRow must not be level0 unless movingRow is level0? handled
          const swapStart = orderedIds.indexOf(swapBlock[0]!);
          const movingStart = orderedIds.indexOf(ids[0]!);
          if (swapStart < 0 || movingStart < 0) continue;
          // remove moving
          for (const id of [...ids].reverse()) {
            const k = orderedIds.indexOf(id);
            if (k >= 0) orderedIds.splice(k, 1);
          }
          const insertAt = orderedIds.indexOf(swapBlock[0]!);
          orderedIds.splice(insertAt, 0, ...ids);
        }
      } else {
        for (let bi = blockIds.length - 1; bi >= 0; bi--) {
          const ids = blockIds[bi]!;
          const lastId = ids[ids.length - 1]!;
          const lastIdx = orderedIds.indexOf(lastId);
          if (lastIdx < 0 || lastIdx >= orderedIds.length - 1) continue;
          const nextId = orderedIds[lastIdx + 1]!;
          const movingFirst = idToRow.get(ids[0]!);
          const nextRow = idToRow.get(nextId);
          // substep cannot move below its parent block into next parent? allow within parent; if next is level0, cannot move substep past end of parent
          if (movingFirst?.level === 1 && nextRow?.level === 0) continue;
          let swapBlock = blockIds.find((b) => b.includes(nextId));
          if (!swapBlock) swapBlock = [nextId];
          if (ids.some((id) => swapBlock!.includes(id))) continue;
          // remove moving
          for (const id of [...ids].reverse()) {
            const k = orderedIds.indexOf(id);
            if (k >= 0) orderedIds.splice(k, 1);
          }
          const swapLast = swapBlock[swapBlock.length - 1]!;
          const insertAfter = orderedIds.indexOf(swapLast);
          orderedIds.splice(insertAfter + 1, 0, ...ids);
        }
      }

      const rebuilt = orderedIds.map((id) => idToRow.get(id)!).filter(Boolean);
      return ensureTrailingEmptyStepRow(normalizeStepLevels(rebuilt));
    });
  };

  const deleteStepById = (id: string) => {
    setSteps((prev) => {
      pushStepsHistory(prev);
      const selected = expandSelectedStepIdsWithChildren(prev, new Set([id]));
      const remaining = prev.filter((r) => !selected.has(r.id));
      return ensureTrailingEmptyStepRow(normalizeStepLevels(remaining), 1);
    });
    setSelectedStepIds((prev) => prev.filter((x) => x !== id));
  };

  const deleteSelectedSteps = () => {
    if (selectedStepIds.length === 0) return;
    setSteps((prev) => {
      pushStepsHistory(prev);
      const selected = expandSelectedStepIdsWithChildren(prev, new Set(selectedStepIds));
      const remaining = prev.filter((r) => !selected.has(r.id));
      return ensureTrailingEmptyStepRow(normalizeStepLevels(remaining), 1);
    });
    setSelectedStepIds([]);
  };

  const handleSave = async () => {
    try {
      const values = await form.validateFields();
      const invalidIngredient = ingredients.find((r) => !r.ingredient.trim() && (hasQuantityValue(r.quantity) || !!r.measure || !!r.comments.trim()));
      if (invalidIngredient) {
        toast.error(t('recipes.ingredientNameRequired'));
        return;
      }
      const validIngredients = ingredients.filter(hasIngredientContent);
      const validSteps = steps.filter(hasStepContent);
      if (validIngredients.length < 1) {
        toast.error(t('recipes.ingredientRequired'));
        return;
      }
      if (validSteps.length < 1) {
        toast.error(t('recipes.instructionRequired'));
        return;
      }

      const saveRecipe = async () => {
        setSaving(true);
        try {
          const input: RecipeInput = {
            name: values.name.trim(),
            cuisine: values.cuisine?.trim() ?? '',
            course: values.course,
            skillLevel: values.skillLevel,
            tags: (values.tags ?? []).map((t) => String(t).trim().slice(0, 15)).filter(Boolean).slice(0, 3),
            alsoKnownAs: (values.alsoKnownAs ?? []).map((t) => String(t).trim().slice(0, 40)).filter(Boolean).slice(0, 5),
            dietaryCategory: values.dietaryCategory,
            imageDataUrl,
            favourite: recipe?.favourite ?? false,
            servings: Math.max(1, Math.floor(servings || 1)),
            prepTimeMinutes: Math.min(180, Math.max(0, Math.floor(prepTimeMinutes || 0))),
            cookTimeMinutes: Math.min(360, Math.max(0, Math.floor(cookTimeMinutes || 0))),
            ingredients: ingredients.filter(hasIngredientContent).map(({ id: _id, ...rest }) => ({ ...rest, quantity: normalizeQuantityInput(rest.quantity) })),
            steps: steps.filter(hasStepContent).map(({ id: _id, ...rest }) => rest),
            servedWith: servedWith.filter((x) => x.name.trim()).map((x) => (x.recipeId ? { recipeId: x.recipeId, name: x.name.trim() } : { name: x.name.trim() })),
          };
          const saved = isEdit && recipe ? await updateRecipe(recipe.id, input) : await createRecipe(input);
          if (saved) {
            toast.success(t('recipes.saved', { recipe: saved.name }));
            initialSnapshotRef.current = '__saved__';
            hydratedRef.current = false;
            navigate(`/recipes/${saved.id}`);
          }
        } finally {
          setSaving(false);
        }
      };

      if (prepTimeMinutes + cookTimeMinutes < 1) {
        Modal.confirm({
          title: t('recipes.noTimeTitle'),
          icon: <AlertTriangle size={20} className="text-amber-500" />,
          content: t('recipes.noTimeContent'),
          okText: t('common.proceed'),
          cancelText: t('common.cancel'),
          onOk: () => { void saveRecipe(); },
        });
        return;
      }

      await saveRecipe();
    } catch {
      // form validation errors are shown inline by AntD
    }
  };

  if (loading) return <div className="p-6 text-sm text-rasoi-ink/60 dark:text-white/60">Loading...</div>;
  if (isEdit && !recipe) return <div className="p-6 text-sm text-rasoi-ink/60 dark:text-white/60">Recipe not found.</div>;

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow={t('nav.group.library')}
        title={isEdit ? (watchedName.trim() ? `Edit "${watchedName.trim()}"` : t('recipes.edit')) : t('recipes.add')}
        description={isEdit ? 'Update your recipe details.' : 'Add a new recipe to your collection.'}
      />

      <div className="rasoi-card p-4 sm:p-5">
        <Form<FormValues> form={form} layout="vertical" requiredMark onValuesChange={() => setFormTick((t) => t + 1)} className="[&_.ant-form-item]:!mb-1.5 [&_.ant-form-item-label]:!pb-0 [&_.ant-form-item-label>label]:!text-[13px]">
          <div className="space-y-3">
            <section className="rounded-xl border border-rasoi-ink/10 p-4 dark:border-white/10">
              <div className="mb-3"><span className="inline-flex items-center gap-2 text-sm font-semibold text-rasoi-role-text"><ClipboardList size={16} className="text-sky-600 dark:text-sky-400" />Overview</span></div>
              <div className="space-y-0">

            <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_220px] md:items-stretch">
              <div className="min-w-0">
<Form.Item name="name" label={t('recipes.form.name')} rules={[{ required: true, message: t('recipes.form.validation.name') }]}>
              <Input placeholder={t('recipes.form.name.placeholder')} />
            </Form.Item>

            <div className="grid grid-cols-1 gap-x-3 gap-y-1 sm:grid-cols-2 [&_.ant-form-item]:min-w-0">
              <Form.Item name="dietaryCategory" label={t('recipes.form.dietaryCategory')} rules={[{ required: true, message: t('recipes.form.validation.dietaryCategory') }]}>
                <Select
                  showSearch
                  placeholder={t('recipes.form.dietaryCategory.placeholder')}
                  optionLabelProp="label"
                  getPopupContainer={(trigger) => trigger.parentElement ?? document.body}
                  filterOption={(input, option) => {
                    const opt = DIETARY_CATEGORY_OPTIONS.find((o) => o.value === option?.value);
                    return (opt?.label ?? '').toLowerCase().includes(input.toLowerCase());
                  }}
                  options={DIETARY_CATEGORY_OPTIONS.map((opt) => {
                    const Icon = opt.icon;
                    return {
                      value: opt.value,
                      label: <Tag {...getTagColorProps(opt.color)} className="!m-0 !inline-flex !items-center !gap-1 !rounded-full !px-2 !py-0.5 !text-[0.6875rem]"><Icon size={12} /><span>{opt.label}</span></Tag>,
                    };
                  })}
                  optionRender={(option) => {
                    const opt = DIETARY_CATEGORY_OPTIONS.find((o) => o.value === option.value);
                    if (!opt) return option.label;
                    const Icon = opt.icon;
                    return <Tag {...getTagColorProps(opt.color)} className="!m-0 !inline-flex !items-center !gap-1 !rounded-full !px-2 !py-0.5 !text-[0.6875rem]"><Icon size={12} /><span>{opt.label}</span></Tag>;
                  }}
                />
              </Form.Item>

              <Form.Item name="course" label={t('recipes.form.course')} rules={[{ required: true, message: t('recipes.form.validation.course') }]}>
                <Select
                  showSearch
                  placeholder={t('recipes.form.course.placeholder')}
                  optionLabelProp="label"
                  getPopupContainer={(trigger) => trigger.parentElement ?? document.body}
                  filterOption={(input, option) => {
                    const opt = COURSE_OPTIONS.find((o) => o.value === option?.value);
                    return (opt?.label ?? '').toLowerCase().includes(input.toLowerCase());
                  }}
                  options={COURSE_OPTIONS.map((opt) => {
                    const Icon = opt.icon;
                    return {
                      value: opt.value,
                      label: <Tag {...getTagColorProps(opt.color)} className="!m-0 !inline-flex !items-center !gap-1 !rounded-full !px-2 !py-0.5 !text-[0.6875rem]"><Icon size={12} /><span>{opt.label}</span></Tag>,
                    };
                  })}
                  optionRender={(option) => {
                    const opt = COURSE_OPTIONS.find((o) => o.value === option.value);
                    if (!opt) return option.label;
                    const Icon = opt.icon;
                    return <Tag {...getTagColorProps(opt.color)} className="!m-0 !inline-flex !items-center !gap-1 !rounded-full !px-2 !py-0.5 !text-[0.6875rem]"><Icon size={12} /><span>{opt.label}</span></Tag>;
                  }}
                />
              </Form.Item>

              <Form.Item name="cuisine" label={t('recipes.form.cuisine')} rules={[{ required: true, message: t('recipes.form.validation.cuisine') }]}>
                <Select
                  showSearch
                  placeholder={t('recipes.form.cuisine.placeholder')}
                  options={cuisineOptions}
                  optionLabelProp="displayLabel"
                  onSearch={setCuisineSearch}
                  onChange={(v) => void onCuisineChange(v)}
                  onOpenChange={(open) => { if (!open) setCuisineSearch(''); }}
                  onInputKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      const q = cuisineSearch.trim();
                      if (q && !cuisines.some((c) => c.toLowerCase() === q.toLowerCase())) {
                        e.preventDefault();
                        e.stopPropagation();
                        pendingCuisineAddRef.current = q.toLowerCase();
                        void onCuisineChange(`__add__:${q}`);
                      }
                    }
                  }}
                  filterOption={() => true}
                  getPopupContainer={(trigger) => trigger.parentElement ?? document.body}
                />
              </Form.Item>

              <Form.Item name="skillLevel" label={t('recipes.form.skillLevel')} rules={[{ required: true, message: t('recipes.form.validation.skillLevel') }]}>
                <Select
                  showSearch
                  placeholder={t('recipes.form.skillLevel.placeholder')}
                  optionLabelProp="label"
                  getPopupContainer={(trigger) => trigger.parentElement ?? document.body}
                  filterOption={(input, option) => {
                    const opt = SKILL_LEVEL_OPTIONS.find((o) => o.value === option?.value);
                    return (opt?.label ?? '').toLowerCase().includes(input.toLowerCase());
                  }}
                  options={SKILL_LEVEL_OPTIONS.map((opt) => {
                    const Icon = opt.icon;
                    return {
                      value: opt.value,
                      label: <Tag {...getTagColorProps(opt.color)} className="!m-0 !inline-flex !items-center !gap-1 !rounded-full !px-2 !py-0.5 !text-[0.6875rem]"><Icon size={12} /><span>{opt.label}</span></Tag>,
                      title: opt.description,
                    };
                  })}
                  optionRender={(option) => {
                    const opt = SKILL_LEVEL_OPTIONS.find((o) => o.value === option.value);
                    if (!opt) return option.label;
                    const Icon = opt.icon;
                    return (
                      <div className="flex w-full flex-col items-start gap-1 py-0.5">
                        <Tag {...getTagColorProps(opt.color)} className="!m-0 !inline-flex !items-center !gap-1 !rounded-full !px-2 !py-0.5 !text-[0.6875rem]"><Icon size={12} /><span>{opt.label}</span></Tag>
                        <div className="whitespace-normal break-words text-[0.625rem] leading-4 text-rasoi-ink/55 dark:text-white/50">{opt.description}</div>
                      </div>
                    );
                  }}
                />
              </Form.Item>

              <Form.Item name="tags" label="Tags" className="!mb-0 sm:col-span-2">
                <Select
                  mode="tags"
                  allowClear
                  showSearch={(watchedTags?.length ?? 0) < 3}
                  placeholder={(watchedTags?.length ?? 0) >= 3 ? 'Maximum 3 tags selected' : 'Add up to 3 tags'}
                  maxCount={3}
                  getPopupContainer={(trigger) => trigger.parentElement ?? document.body}
                  classNames={{ popup: { root: 'border border-rasoi-ink/10 dark:border-white/10 rounded-lg shadow-rasoi' } }}
                  menuItemSelectedIcon={null}
                  options={tagSuggestions.map((t) => ({ value: t, label: t }))}
                  filterOption={(input, option) => String(option?.value ?? '').toLowerCase().includes(input.toLowerCase())}
                  optionRender={(option) => {
                    const val = String(option.value ?? '');
                    const selected = (form.getFieldValue('tags') ?? []).some((t: string) => t.toLowerCase() === val.toLowerCase());
                    return (
                      <span className="inline-flex w-full items-center gap-2">
                        <Checkbox checked={selected} tabIndex={-1} />
                        <Tag {...getTagColorProps('#4A90D9')} className="!m-0 !inline-flex !items-center !gap-1 !rounded-full !px-2 !py-0.5 !text-[0.6875rem]"><span className="font-semibold">#</span><span>{val}</span></Tag>
                      </span>
                    );
                  }}
                  tagRender={(props) => {
                    const { value, closable, onClose } = props;
                    const tag = String(value ?? '').trim().slice(0, 15);
                    if (!tag) return <></>;
                    return (
                      <Tag
                        {...getTagColorProps('#4A90D9')}
                        closable={closable}
                        onClose={onClose}
                        className="!m-0.5 !inline-flex !items-center !gap-1 !rounded-full !px-2 !py-0.5 !text-[0.6875rem]"
                      >
                        <span className="font-semibold">#</span>
                        <span>{tag}</span>
                      </Tag>
                    );
                  }}
                  onChange={(vals: string[]) => {
                    const current = (form.getFieldValue('tags') ?? []) as string[];
                    const normalized = vals
                      .map((v) => String(v).trim().slice(0, 15).trim())
                      .filter(Boolean);
                    const next: string[] = [];
                    const seen = new Set<string>();
                    // keep existing tags in their original form if still present
                    for (const t of current) {
                      const k = t.toLowerCase();
                      if (normalized.some((n) => n.toLowerCase() === k) && !seen.has(k)) {
                        seen.add(k);
                        next.push(t);
                      }
                    }
                    // add genuinely new tags
                    for (const n of normalized) {
                      const k = n.toLowerCase();
                      if (!seen.has(k) && next.length < 3) {
                        seen.add(k);
                        next.push(n);
                      }
                    }
                    form.setFieldValue('tags', next);
                  }}
                />
              </Form.Item>

              <Form.Item name="alsoKnownAs" label="Also known as" className="!mb-0 sm:col-span-2">
                <Select
                  mode="tags"
                  allowClear
                  showSearch={(watchedAlsoKnownAs?.length ?? 0) < 5}
                  placeholder={(watchedAlsoKnownAs?.length ?? 0) >= 5 ? 'Maximum 5 names selected' : 'Add alternative names'}
                  maxCount={5}
                  getPopupContainer={(trigger) => trigger.parentElement ?? document.body}
                  classNames={{ popup: { root: 'border border-rasoi-ink/10 dark:border-white/10 rounded-lg shadow-rasoi' } }}
                  menuItemSelectedIcon={null}
                  options={alsoKnownAsSuggestions.map((t) => ({ value: t, label: t }))}
                  filterOption={(input, option) => String(option?.value ?? '').toLowerCase().includes(input.toLowerCase())}
                  optionRender={(option) => {
                    const val = String(option.value ?? '');
                    const selected = (form.getFieldValue('alsoKnownAs') ?? []).some((t: string) => t.toLowerCase() === val.toLowerCase());
                    return (
                      <span className="inline-flex w-full items-center gap-2">
                        <Checkbox checked={selected} tabIndex={-1} />
                        <Tag {...getTagColorProps('default')} className="!m-0 !inline-flex !items-center !gap-1 !rounded-full !px-2 !py-0.5 !text-[0.6875rem]"><span>{val}</span></Tag>
                      </span>
                    );
                  }}
                  tagRender={(props) => {
                    const { value, closable, onClose } = props;
                    const tag = String(value ?? '').trim().slice(0, 40);
                    if (!tag) return <></>;
                    return (
                      <Tag
                        {...getTagColorProps('default')}
                        closable={closable}
                        onClose={onClose}
                        className="!m-0.5 !inline-flex !items-center !gap-1 !rounded-full !px-2 !py-0.5 !text-[0.6875rem]"
                      >
                        <span>{tag}</span>
                      </Tag>
                    );
                  }}
                  onChange={(vals: string[]) => {
                    const current = (form.getFieldValue('alsoKnownAs') ?? []) as string[];
                    const normalized = vals
                      .map((v) => String(v).trim().slice(0, 40).trim())
                      .filter(Boolean);
                    const next: string[] = [];
                    const seen = new Set<string>();
                    for (const t of current) {
                      const k = t.toLowerCase();
                      if (normalized.some((n) => n.toLowerCase() === k) && !seen.has(k)) {
                        seen.add(k);
                        next.push(t);
                      }
                    }
                    for (const n of normalized) {
                      const k = n.toLowerCase();
                      if (!seen.has(k) && next.length < 5) {
                        seen.add(k);
                        next.push(n);
                      }
                    }
                    form.setFieldValue('alsoKnownAs', next);
                  }}
                />
              </Form.Item>
            </div>
              </div>
            <div className="md:flex md:h-full md:flex-col md:justify-center">
              <Upload
                accept=".png,.jpg,.jpeg,.webp,.svg,image/png,image/jpeg,image/webp,image/svg+xml"
                showUploadList={false}
                className="block w-full [&_.ant-upload]:!block [&_.ant-upload]:!w-full [&_.ant-upload-select]:!block [&_.ant-upload-select]:!w-full"
                beforeUpload={async (file) => {
                  const allowed = ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'];
                  const name = file.name.toLowerCase();
                  const extOk = ['.png', '.jpg', '.jpeg', '.webp', '.svg'].some((ext) => name.endsWith(ext));
                  if (!allowed.includes(file.type) && !extOk) {
                    toast.error(t('recipes.imageUnsupported'));
                    return Upload.LIST_IGNORE;
                  }
                  if (file.size > 1024 * 1024) {
                    toast.error(t('recipes.imageTooLarge'));
                    return Upload.LIST_IGNORE;
                  }
                  try {
                    const dataUrl = await toDataUrl(file);
                    setImageDataUrl(dataUrl);
                  } catch {
                    toast.error(t('recipes.imageError'));
                  }
                  return Upload.LIST_IGNORE;
                }}
              >
                <div className={imageDataUrl
                  ? 'group relative flex h-28 w-full md:h-full md:min-h-[220px] cursor-pointer items-center justify-center overflow-hidden rounded-xl border border-rasoi-ink/10 bg-rasoi-ink/[0.04] dark:border-white/10 dark:bg-white/[0.04]'
                  : 'group relative flex h-28 w-full md:h-full md:min-h-[220px] cursor-pointer items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-rasoi-ink/15 bg-rasoi-ink/[0.02] transition-colors hover:border-rasoi-primary/40 hover:bg-rasoi-primary/[0.03] dark:border-white/15 dark:bg-white/[0.02] dark:hover:border-rasoi-accent/40 dark:hover:bg-rasoi-accent/[0.04]'
                }>
                  {imageDataUrl ? (
                    <img draggable={false} src={imageDataUrl} alt="" className="absolute inset-0 h-full w-full object-cover" />
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center text-rasoi-ink/10 dark:text-white/10">
                      <UtensilsCrossed size={64} />
                    </div>
                  )}
                  <div className={imageDataUrl ? 'absolute inset-0 flex items-center justify-center bg-black/0 transition-colors group-hover:bg-black/20' : 'relative z-10 flex items-center justify-center'}>
                    <Button
                      icon={<UploadIcon size={14} />}
                      className={imageDataUrl ? 'opacity-0 shadow-sm transition-opacity group-hover:opacity-100' : ''}
                    >
                      {imageDataUrl ? t('recipes.form.image.change', { defaultValue: 'Change Image' }) : t('recipes.form.image.upload')}
                    </Button>
                  </div>
                  {imageDataUrl && (
                    <button
                      type="button"
                      className="absolute right-2 top-2 z-20 inline-flex h-8 w-8 items-center justify-center rounded-lg bg-black/45 text-white transition-colors hover:bg-black/60"
                      aria-label={t('recipes.form.image.remove')}
                      onClick={(e) => { e.stopPropagation(); setImageDataUrl(undefined); }}
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>
              </Upload>
            </div>
            </div>
              </div>
            </section>
            <section className="rounded-xl border border-rasoi-ink/10 p-4 dark:border-white/10">
              <div className="mb-3"><span className="inline-flex items-center gap-2 text-sm font-semibold text-rasoi-role-text"><Clock size={16} className="text-violet-600 dark:text-violet-400" />Servings &amp; Time</span></div>
              <div className="space-y-0">

              <div className="grid grid-cols-1 gap-x-3 gap-y-1 md:grid-cols-2 xl:grid-cols-4 [&_.ant-form-item]:!min-w-0 [&_.ant-form-item-control]:!min-w-0 [&_.ant-form-item-control-input]:!min-w-0 [&_.ant-form-item-control-input-content]:!min-w-0">
                <Form.Item label="Servings" className="!mb-0">
                  <InputNumber
                    min={1}
                    precision={0}
                    value={servings}
                    onChange={(v) => setServings(typeof v === 'number' ? v : 1)}
                    className="!w-full"
                    addonAfter="people"
                  />
                </Form.Item>
                <Form.Item label="Prep Time" className="!mb-0">
                  <InputNumber
                    min={0}
                    max={180}
                    precision={0}
                    value={prepTimeMinutes}
                    onChange={(v) => {
                      const n = typeof v === 'number' ? v : 0;
                      setPrepTimeMinutes(n > 180 || n < 0 ? 0 : n);
                    }}
                    className="!w-full"
                    addonAfter="min"
                  />
                </Form.Item>
                <Form.Item label="Cooking Time" className="!mb-0">
                  <InputNumber
                    min={0}
                    max={360}
                    precision={0}
                    value={cookTimeMinutes}
                    onChange={(v) => {
                      const n = typeof v === 'number' ? v : 0;
                      setCookTimeMinutes(n > 360 || n < 0 ? 0 : n);
                    }}
                    className="!w-full"
                    addonAfter="min"
                  />
                </Form.Item>
                <Form.Item label="Ready In" className="!mb-0">
                  <InputNumber
                    disabled
                    readOnly
                    controls={false}
                    value={prepTimeMinutes + cookTimeMinutes}
                    className="!w-full [&_.ant-input-number-input]:!text-sky-600 [&_.ant-input-number-input]:!font-medium dark:[&_.ant-input-number-input]:!text-sky-400 [&_.ant-input-number-group-addon]:!text-sky-600 dark:[&_.ant-input-number-group-addon]:!text-sky-400"
                    addonAfter="min"
                  />
                </Form.Item>
              </div>
              </div>
            </section>
            <section className="rounded-xl border border-rasoi-ink/10 p-4 dark:border-white/10">
              <div className="mb-3"><span className="inline-flex items-center gap-2 text-sm font-semibold text-rasoi-role-text"><ShoppingBasket size={16} className="text-rasoi-primary dark:text-rasoi-primary-hover" />Ingredients</span></div>
              <div className="space-y-0">

              <div className="-mt-1 flex items-center justify-end gap-1">
                  <Tooltip title="Undo delete">
                    <Button
                      type="text"
                      size="small"
                      aria-label="Undo ingredient delete"
                      icon={<Undo2 size={16} />}
                      disabled={!canUndoIngredients}
                      onClick={undoIngredients}
                    />
                  </Tooltip>
                  <Tooltip title="Move up">
                    <Button
                      type="text"
                      size="small"
                      aria-label="Move selected ingredients up"
                      icon={<ArrowUp size={16} />}
                      disabled={selectedIngredientIds.length === 0}
                      onClick={() => moveSelectedIngredients(-1)}
                    />
                  </Tooltip>
                  <Tooltip title="Move down">
                    <Button
                      type="text"
                      size="small"
                      aria-label="Move selected ingredients down"
                      icon={<ArrowDown size={16} />}
                      disabled={selectedIngredientIds.length === 0}
                      onClick={() => moveSelectedIngredients(1)}
                    />
                  </Tooltip>
                  <Tooltip title="Delete">
                    <Button
                      type="text"
                      size="small"
                      aria-label="Delete selected ingredients"
                      icon={<Trash2 size={16} />}
                      disabled={selectedIngredientIds.length === 0}
                      className="!text-red-500 hover:!bg-red-500/10 hover:!text-red-500 disabled:!text-rasoi-ink/25 dark:disabled:!text-white/25"
                      onClick={deleteSelectedIngredients}
                    />
                  </Tooltip>
              </div>
              <div className="mt-1 overflow-x-auto">
                <div className="max-h-[292px] overflow-y-auto">
                  <table className="w-full min-w-[720px] text-sm">
                    <thead className="sticky top-0 z-10 bg-rasoi-paper dark:bg-rasoi-role-surface">
                      <tr className="text-left text-xs font-semibold uppercase tracking-[0.03em] text-rasoi-ink/55 dark:text-white/55">
                        <th className="w-9 px-1.5 py-1.5">
                          <Checkbox
                            checked={allSelected}
                            indeterminate={someSelected}
                            onChange={(e) => toggleSelectAllIngredients(e.target.checked)}
                            aria-label="Select all ingredients"
                            tabIndex={-1}
                          />
                        </th>
                        <th className="w-8 px-1.5 py-1.5">#</th>
                        <th className="px-1.5 py-1.5">Ingredient</th>
                        <th className="w-16 px-1.5 py-1.5 text-center">Optional</th>
                        <th className="w-16 px-1.5 py-1.5">Qty</th>
                        <th className="w-28 px-1.5 py-1.5">Measure</th>
                        <th className="px-1.5 py-1.5">Comments</th>
                      </tr>
                    </thead>
                    <tbody>
                      {ingredients.map((row, idx) => (
                        <tr key={row.id} className={`border-t border-rasoi-ink/8 dark:border-white/8 ${idx % 2 === 1 ? 'bg-rasoi-ink/[0.02] dark:bg-white/[0.02]' : ''}`}>
                          <td className="px-1.5 py-0.5">
                            <Checkbox
                              checked={selectedSet.has(row.id)}
                              onChange={(e) => toggleSelectIngredient(row.id, e.target.checked)}
                              aria-label={`Select ingredient ${idx + 1}`}
                              tabIndex={-1}
                            />
                          </td>
                          <td className="px-1.5 py-0.5 text-xs text-rasoi-ink/45 dark:text-white/45">{idx + 1}</td>
                          <td className="px-1.5 py-1">
                            <div className="flex items-center gap-1">
                              <Tooltip title={row.isMainIngredient ? 'Star Ingredient' : 'Mark as Star Ingredient'}>
                                <button
                                  type="button"
                                  tabIndex={-1}
                                  aria-label={row.isMainIngredient ? `Remove Star Ingredient from ingredient ${idx + 1}` : `Mark ingredient ${idx + 1} as Star Ingredient`}
                                  className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md transition hover:bg-amber-400/10"
                                  onClick={() => {
                                    const checked = !row.isMainIngredient;
                                    if (checked) {
                                      const mainCount = ingredients.filter((r) => r.isMainIngredient).length;
                                      if (mainCount >= 3) {
                                        toast.error(t('recipes.mainIngredientLimit'));
                                        return;
                                      }
                                    }
                                    updateIngredient(idx, { isMainIngredient: checked });
                                  }}
                                >
                                  <Star size={16} className={row.isMainIngredient ? 'fill-amber-400 text-amber-500' : 'text-rasoi-ink/30 dark:text-white/30'} />
                                </button>
                              </Tooltip>
                              <Input
                                size="small"
                                value={row.ingredient}
                                onChange={(e) => updateIngredient(idx, { ingredient: e.target.value })}
                              />
                            </div>
                          </td>
                          <td className="px-1.5 py-1 text-center">
                            <Tooltip title="Optional ingredient">
                              <Checkbox
                                checked={row.isOptional === true}
                                onChange={(e) => updateIngredient(idx, { isOptional: e.target.checked })}
                                aria-label={`Mark ingredient ${idx + 1} as optional`}
                                tabIndex={-1}
                              />
                            </Tooltip>
                          </td>
                          <td className="px-1.5 py-1">
                            <Input
                              size="small"
                              value={row.quantity === null || row.quantity === undefined ? '' : String(row.quantity)}
                              className="!w-full"
                              inputMode="decimal"
                              onChange={(e) => {
                                const raw = e.target.value;
                                updateIngredient(idx, { quantity: raw === '' ? null : raw });
                              }}
                              onBlur={(e) => {
                                const formatted = formatQuantity(e.target.value);
                                updateIngredient(idx, { quantity: formatted === '' ? null : formatted });
                              }}
                            />
                          </td>
                          <td className="px-1.5 py-1">
                            <Select
                              size="small"
                              value={row.measure || undefined}
                              allowClear
                              showSearch
                              className="w-full"
                              placeholder={undefined}
                              optionLabelProp="label"
                              options={MEASURE_OPTIONS.map((m) => ({ value: m.value, label: m.label, description: m.description }))}
                              filterOption={(input, option) => {
                                const label = String(option?.label ?? '').toLowerCase();
                                const desc = String((option as any)?.description ?? '').toLowerCase();
                                const q = input.toLowerCase();
                                return label.includes(q) || desc.includes(q);
                              }}
                              optionRender={(option) => (
                                <div className="flex flex-col leading-tight">
                                  <span>{option.data.label}</span>
                                  <span className="text-[0.6875rem] text-rasoi-ink/45 dark:text-white/45">{(option.data as any).description}</span>
                                </div>
                              )}
                              onChange={(v) => updateIngredient(idx, { measure: (v as Ingredient['measure']) ?? '' })}
                              onKeyDown={(e) => {
                                if (e.key === 'Tab' && !e.shiftKey) {
                                  e.preventDefault();
                                  document.getElementById(`ingredient-comments-${row.id}`)?.focus();
                                }
                              }}
                            />
                          </td>
                          <td className="px-1.5 py-1">
                            <Input
                              id={`ingredient-comments-${row.id}`}
                              size="small"
                              value={row.comments}
                              onChange={(e) => updateIngredient(idx, { comments: e.target.value })}
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
              </div>
            </section>
            <section className="rounded-xl border border-rasoi-ink/10 p-4 dark:border-white/10">
              <div className="mb-3"><span className="inline-flex items-center gap-2 text-sm font-semibold text-rasoi-role-text"><ChefHat size={16} className="text-amber-600 dark:text-amber-400" />Method</span></div>
              <div className="space-y-0">

              <div className="-mt-1 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 px-0.5">
                  <Checkbox
                    checked={allStepsSelected}
                    indeterminate={someStepsSelected}
                    onChange={(e) => toggleSelectAllSteps(e.target.checked)}
                    aria-label="Select all steps"
                  />
                  <span className="text-xs text-rasoi-ink/50 dark:text-white/50">Select all</span>
                </div>
                <div className="flex items-center gap-1">
                  <Tooltip title="Undo delete">
                    <Button type="text" size="small" aria-label="Undo step delete" icon={<Undo2 size={16} />} disabled={!canUndoSteps} onClick={undoSteps} />
                  </Tooltip>
                  <Tooltip title="Convert to sub-step">
                    <Button type="text" size="small" aria-label="Convert selected steps to sub-steps" icon={<IndentIncrease size={16} />} disabled={!canIndentSelection} onClick={indentSelectedSteps} />
                  </Tooltip>
                  <Tooltip title="Convert to step">
                    <Button type="text" size="small" aria-label="Convert selected sub-steps to steps" icon={<IndentDecrease size={16} />} disabled={!canOutdentSelection} onClick={outdentSelectedSteps} />
                  </Tooltip>
                  <Tooltip title="Move up">
                    <Button type="text" size="small" aria-label="Move selected steps up" icon={<ArrowUp size={16} />} disabled={selectedStepIds.length === 0} onClick={() => moveSelectedSteps(-1)} />
                  </Tooltip>
                  <Tooltip title="Move down">
                    <Button type="text" size="small" aria-label="Move selected steps down" icon={<ArrowDown size={16} />} disabled={selectedStepIds.length === 0} onClick={() => moveSelectedSteps(1)} />
                  </Tooltip>
                  <Tooltip title="Delete">
                    <Button type="text" size="small" aria-label="Delete selected steps" icon={<Trash2 size={16} />} disabled={selectedStepIds.length === 0} className="!text-red-500 hover:!bg-red-500/10 hover:!text-red-500 disabled:!text-rasoi-ink/25 dark:disabled:!text-white/25" onClick={deleteSelectedSteps} />
                  </Tooltip>
                </div>
              </div>
              <div className="mt-1 space-y-1">
                <div className="max-h-[420px] space-y-1 overflow-y-auto pr-3">
                  {(() => {
                    let stepNum = 0;
                    let subNum = 0;
                    return steps.map((row, idx) => {
                      if (row.level === 0) { stepNum += 1; subNum = 0; }
                      else { subNum += 1; }
                      const displayNum = row.level === 0 ? String(stepNum) : `${stepNum}.${subNum}`;
                      const canIndent = row.level === 0 && idx > 0;
                      const canOutdent = row.level === 1;
                      return (
                        <div key={row.id} className="py-1">
                          <div className="flex items-center gap-1.5">
                            <Checkbox
                              checked={selectedStepSet.has(row.id)}
                              onChange={(e) => toggleSelectStep(row.id, e.target.checked)}
                              aria-label={`Select step ${displayNum}`}
                            />
                            <span className="inline-flex min-w-0 items-center gap-1 text-sm font-medium text-rasoi-role-text">
                              {row.level === 1 ? (
                                <>
                                  <span className="text-rasoi-ink/55 dark:text-white/55">Step {stepNum}</span>
                                  <ChevronsRight size={14} className="text-rasoi-ink/45 dark:text-white/45" aria-hidden="true" />
                                </>
                              ) : null}
                              <span>Step {displayNum}</span>
                            </span>
                            <div className="ml-auto flex items-center">
                              <Tooltip title={canOutdent ? 'Convert to step' : 'Convert to sub-step'}>
                                <Button
                                  type="text"
                                  size="small"
                                  className="!h-7 !w-7 !min-w-0 !p-0"
                                  aria-label={canOutdent ? `Convert sub-step ${displayNum} to step` : `Convert step ${displayNum} to sub-step`}
                                  icon={canOutdent ? <IndentDecrease size={15} /> : <IndentIncrease size={15} />}
                                  disabled={!canIndent && !canOutdent}
                                  onClick={() => (canOutdent ? outdentStepById(row.id) : indentStepById(row.id))}
                                />
                              </Tooltip>
                              {idx > 0 ? (
                                <Tooltip title="Move up">
                                  <Button
                                    type="text"
                                    size="small"
                                    className="!h-7 !w-7 !min-w-0 !p-0"
                                    aria-label={`Move step ${displayNum} up`}
                                    icon={<ArrowUp size={15} />}
                                    onClick={() => moveSelectedSteps(-1, [row.id])}
                                  />
                                </Tooltip>
                              ) : null}
                              {idx < steps.length - 1 ? (
                                <Tooltip title="Move down">
                                  <Button
                                    type="text"
                                    size="small"
                                    className="!h-7 !w-7 !min-w-0 !p-0"
                                    aria-label={`Move step ${displayNum} down`}
                                    icon={<ArrowDown size={15} />}
                                    onClick={() => moveSelectedSteps(1, [row.id])}
                                  />
                                </Tooltip>
                              ) : null}
                              <Tooltip title="Delete">
                                <Button
                                  type="text"
                                  size="small"
                                  className="!h-7 !w-7 !min-w-0 !p-0 !text-red-500 hover:!bg-red-500/10 hover:!text-red-500"
                                  aria-label={`Delete step ${displayNum}`}
                                  icon={<Trash2 size={15} />}
                                  onClick={() => deleteStepById(row.id)}
                                />
                              </Tooltip>
                            </div>
                          </div>
                          <div className="mt-1">
                            <MarkdownEditor
                              value={row.instruction}
                              ariaLabel={`Step ${displayNum} instruction`}
                              onChange={(v) => updateStep(idx, { instruction: v })}
                              minRows={2}
                            />
                          </div>
                        </div>
                      );
                    });
                  })()}
                </div>
              </div>
              </div>
            </section>
            <section className="rounded-xl border border-rasoi-ink/10 p-4 dark:border-white/10">
              <div className="mb-3"><span className="inline-flex items-center gap-2 text-sm font-semibold text-rasoi-role-text"><Link2 size={16} className="text-sky-600 dark:text-sky-400" />Served With</span></div>
              <p className="mb-3 text-xs text-rasoi-ink/50 dark:text-white/45">Add dishes this recipe is served with. Select existing recipes or type a name and press Enter.</p>
              <Select
                mode="tags"
                className="w-full"
                placeholder="Select or type dishes..."
                value={servedWith.map((x) => x.recipeId ? `__id__:${x.recipeId}` : `__name__:${x.name}`)}
                onChange={(vals) => {
                  const next: ServedWithItem[] = [];
                  const seen = new Set<string>();
                  for (const v of vals as string[]) {
                    if (typeof v !== 'string') continue;
                    if (v.startsWith('__id__:')) {
                      const rid = v.slice('__id__:'.length);
                      const r = allRecipes.find((ar) => ar.id === rid);
                      if (!r) continue;
                      const key = `id:${rid}`;
                      if (seen.has(key)) continue;
                      seen.add(key);
                      next.push({ recipeId: rid, name: r.name });
                    } else {
                      const name = (v.startsWith('__name__:') ? v.slice('__name__:'.length) : v).trim();
                      if (!name) continue;
                      // if typed name matches existing recipe, link it
                      const match = allRecipes.find((ar) => ar.id !== recipe?.id && ar.name.trim().toLowerCase() === name.toLowerCase());
                      if (match) {
                        const key = `id:${match.id}`;
                        if (seen.has(key)) continue;
                        seen.add(key);
                        next.push({ recipeId: match.id, name: match.name });
                      } else {
                        const key = `name:${name.toLowerCase()}`;
                        if (seen.has(key)) continue;
                        seen.add(key);
                        next.push({ name });
                      }
                    }
                  }
                  setServedWith(next);
                }}
                options={(() => {
                  const opts: { label: string; value: string }[] = [];
                  const seen = new Set<string>();
                  for (const r of allRecipes) {
                    if (r.id === recipe?.id) continue;
                    const v = `__id__:${r.id}`;
                    if (seen.has(v)) continue;
                    seen.add(v);
                    opts.push({ label: r.name, value: v });
                  }
                  for (const r of allRecipes) {
                    for (const sw of r.servedWith ?? []) {
                      const name = sw.name?.trim();
                      if (!name) continue;
                      const matchesRecipe = allRecipes.some((ar) => ar.id !== recipe?.id && ar.name.trim().toLowerCase() === name.toLowerCase());
                      if (matchesRecipe) continue;
                      const v = `__name__:${name}`;
                      const k = v.toLowerCase();
                      if (seen.has(k)) continue;
                      seen.add(k);
                      opts.push({ label: name, value: v });
                    }
                  }
                  for (const x of servedWith) {
                    if (x.recipeId) continue;
                    const name = x.name?.trim();
                    if (!name) continue;
                    const v = `__name__:${name}`;
                    const k = v.toLowerCase();
                    if (seen.has(k)) continue;
                    seen.add(k);
                    opts.push({ label: name, value: v });
                  }
                  return opts;
                })()}
                optionFilterProp="label"
                tokenSeparators={[',']}
              />
            </section>
          </div>
        </Form>
      </div>

      <div className="sticky bottom-2 z-20 mt-4 flex items-center justify-end gap-2 rounded-xl border border-rasoi-ink/10 bg-rasoi-paper/95 px-4 py-3 shadow-rasoi backdrop-blur dark:border-white/10 dark:bg-rasoi-role-surface/95 sm:px-5">
        <Button onClick={() => navigate(-1)}>{t('common.cancel')}</Button>
        <Button type="primary" loading={saving} onClick={() => void handleSave()}>
          {isEdit ? t('common.save') : t('common.create')}
        </Button>
      </div>
    </div>
  );
}

