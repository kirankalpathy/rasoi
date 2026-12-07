import YAML from 'yaml';
import JSZip from 'jszip';
import { save, open } from '@tauri-apps/plugin-dialog';
import { readFile, writeFile } from '@tauri-apps/plugin-fs';
import type { Recipe } from '../types/recipe';
import type { Collection } from '../types/collection';
import { loadRecipes, restoreRecipe } from './recipes';
import { loadCollections, restoreCollection } from './collections';

type RecipeBackupV1 = {
  kind: 'rasoi-recipe';
  version: 1;
  exportedAt: string;
  recipe: Recipe;
};

type CollectionBackupV1 = {
  kind: 'rasoi-collection';
  version: 1;
  exportedAt: string;
  collection: Omit<Collection, 'recipeIds'> & { recipeIds?: string[] };
  recipes: Recipe[]; // embedded for portability
};

type AnyBackup = RecipeBackupV1 | CollectionBackupV1;

function sanitizeName(name: string): string {
  return name.replace(/[<>:"/\\|?*\u0000-\u001f]/g, '').replace(/\s+/g, ' ').trim() || 'backup';
}

function downloadName(name: string, ext: string): string {
  return `${sanitizeName(name)}${ext}`;
}

function isRecipeBackup(v: any): v is RecipeBackupV1 {
  return v && v.kind === 'rasoi-recipe' && v.recipe && typeof v.recipe === 'object';
}
function isCollectionBackup(v: any): v is CollectionBackupV1 {
  return v && v.kind === 'rasoi-collection' && v.collection && typeof v.collection === 'object';
}

function normalizeRecipe(raw: any): Recipe | null {
  if (!raw || typeof raw !== 'object') return null;
  if (!raw.id || !raw.name) return null;
  return {
    favourite: !!raw.favourite,
    dietaryCategory: raw.dietaryCategory ?? 'vegetarian',
    course: raw.course ?? 'lunch',
    cuisine: raw.cuisine ?? '',
    skillLevel: raw.skillLevel ?? 'beginner',
    prepTimeMinutes: Number(raw.prepTimeMinutes ?? 0),
    cookTimeMinutes: Number(raw.cookTimeMinutes ?? 0),
    servings: Number(raw.servings ?? 1),
    ingredients: Array.isArray(raw.ingredients) ? raw.ingredients : [],
    steps: Array.isArray(raw.steps) ? raw.steps : [],
    tags: Array.isArray(raw.tags) ? raw.tags : [],
    alsoKnownAs: Array.isArray(raw.alsoKnownAs) ? raw.alsoKnownAs : [],
    servedWith: Array.isArray(raw.servedWith) ? raw.servedWith : [],
    collections: Array.isArray(raw.collections) ? raw.collections : [],
    createdAt: raw.createdAt || new Date().toISOString(),
    updatedAt: raw.updatedAt || new Date().toISOString(),
    ...raw,
  } as Recipe;
}

function toRecipeYaml(recipe: Recipe): string {
  const payload: RecipeBackupV1 = { kind: 'rasoi-recipe', version: 1, exportedAt: new Date().toISOString(), recipe };
  return YAML.stringify(payload);
}

function toCollectionYaml(collection: Collection, recipes: Recipe[]): string {
  const payload: CollectionBackupV1 = {
    kind: 'rasoi-collection',
    version: 1,
    exportedAt: new Date().toISOString(),
    collection,
    recipes,
  };
  return YAML.stringify(payload);
}

async function saveTextFile(defaultName: string, content: string, filters: { name: string; extensions: string[] }[]) {
  const path = await save({ title: 'Export backup', defaultPath: defaultName, filters });
  if (!path) return false;
  await writeFile(path, new TextEncoder().encode(content));
  return true;
}

async function saveBinaryFile(defaultName: string, bytes: Uint8Array, filters: { name: string; extensions: string[] }[]) {
  const path = await save({ title: 'Export backup', defaultPath: defaultName, filters });
  if (!path) return false;
  await writeFile(path, bytes);
  return true;
}

export async function exportRecipeAsYaml(recipe: Recipe): Promise<boolean> {
  return saveTextFile(downloadName(recipe.name, '.recipe.rasoi.yaml'), toRecipeYaml(recipe), [
    { name: 'Rasoi Recipe (YAML)', extensions: ['yaml', 'yml'] },
  ]);
}

export async function exportRecipesAsZip(recipes: Recipe[], zipName = 'rasoi-recipes'): Promise<boolean> {
  const zip = new JSZip();
  const used = new Set<string>();
  for (const recipe of recipes) {
    let base = sanitizeName(recipe.name || 'recipe');
    let name = `${base}.recipe.rasoi.yaml`;
    let i = 2;
    while (used.has(name.toLowerCase())) { name = `${base}-${i}.recipe.rasoi.yaml`; i++; }
    used.add(name.toLowerCase());
    zip.file(name, toRecipeYaml(recipe));
  }
  const bytes = await zip.generateAsync({ type: 'uint8array' });
  return saveBinaryFile(downloadName(zipName, '.zip'), bytes, [{ name: 'ZIP', extensions: ['zip'] }]);
}

export async function exportCollectionAsYaml(collection: Collection, recipes: Recipe[]): Promise<boolean> {
  return saveTextFile(downloadName(collection.name, '.collection.rasoi.yaml'), toCollectionYaml(collection, recipes), [
    { name: 'Rasoi Collection (YAML)', extensions: ['yaml', 'yml'] },
  ]);
}

export async function exportCollectionsAsZip(collections: Collection[], allRecipes: Recipe[], zipName = 'rasoi-collections'): Promise<boolean> {
  const zip = new JSZip();
  const used = new Set<string>();
  for (const collection of collections) {
    const recipes = collection.recipeIds.map((id) => allRecipes.find((r) => r.id === id)).filter((r): r is Recipe => !!r);
    let base = sanitizeName(collection.name || 'collection');
    let name = `${base}.collection.rasoi.yaml`;
    let i = 2;
    while (used.has(name.toLowerCase())) { name = `${base}-${i}.collection.rasoi.yaml`; i++; }
    used.add(name.toLowerCase());
    zip.file(name, toCollectionYaml(collection, recipes));
  }
  const bytes = await zip.generateAsync({ type: 'uint8array' });
  return saveBinaryFile(downloadName(zipName, '.zip'), bytes, [{ name: 'ZIP', extensions: ['zip'] }]);
}

function parseBackupText(text: string): AnyBackup | null {
  try {
    const parsed = YAML.parse(text);
    if (isRecipeBackup(parsed) || isCollectionBackup(parsed)) return parsed;
    // allow raw recipe object
    if (parsed && typeof parsed === 'object' && parsed.id && parsed.name && Array.isArray(parsed.ingredients)) {
      return { kind: 'rasoi-recipe', version: 1, exportedAt: new Date().toISOString(), recipe: parsed as Recipe };
    }
    return null;
  } catch {
    return null;
  }
}

function newId() {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `id_${Date.now()}_${Math.random().toString(16).slice(2)}`;
}

async function importRecipe(recipe: Recipe, existingIds: Set<string>): Promise<Recipe> {
  const now = new Date().toISOString();
  const next: Recipe = { ...recipe, updatedAt: now, createdAt: recipe.createdAt || now };
  if (existingIds.has(next.id)) {
    next.id = newId();
  }
  existingIds.add(next.id);
  await restoreRecipe(next);
  return next;
}

async function importCollectionBackup(backup: CollectionBackupV1): Promise<void> {
  const existingRecipes = await loadRecipes();
  const existingRecipeIds = new Set(existingRecipes.map((r) => r.id));
  const idMap = new Map<string, string>();

  for (const raw of backup.recipes || []) {
    const normalized = normalizeRecipe(raw);
    if (!normalized) continue;
    const oldId = normalized.id;
    const imported = await importRecipe(normalized, existingRecipeIds);
    idMap.set(oldId, imported.id);
  }

  const collections = await loadCollections();
  const collection = { ...backup.collection } as Collection;
  const oldIds = Array.isArray(collection.recipeIds) ? collection.recipeIds : [];
  collection.recipeIds = oldIds.map((id) => idMap.get(id) ?? id).filter((id) => existingRecipeIds.has(id));
  if (collections.some((c) => c.id === collection.id)) {
    collection.id = newId();
  }
  collection.createdAt = collection.createdAt || new Date().toISOString();
  collection.updatedAt = new Date().toISOString();
  await restoreCollection(collection);
}

export async function importBackupFromFile(): Promise<{ importedRecipes: number; importedCollections: number } | null> {
  const selected = await open({
    title: 'Import backup',
    multiple: false,
    directory: false,
    filters: [
      { name: 'Rasoi Backup', extensions: ['yaml', 'yml', 'json', 'zip'] },
    ],
  });
  if (!selected || Array.isArray(selected)) return null;

  const lower = selected.toLowerCase();
  const bytes = await readFile(selected);
  let importedRecipes = 0;
  let importedCollections = 0;

  if (lower.endsWith('.zip')) {
    const zip = await JSZip.loadAsync(bytes);
    const entries = Object.values(zip.files).filter((f) => !f.dir && /\.(ya?ml|json)$/i.test(f.name));
    const existingRecipes = await loadRecipes();
    const existingRecipeIds = new Set(existingRecipes.map((r) => r.id));
    // first pass recipes
    const collectionBackups: CollectionBackupV1[] = [];
    for (const entry of entries) {
      const text = await entry.async('string');
      const parsed = parseBackupText(text);
      if (!parsed) continue;
      if (isRecipeBackup(parsed)) {
        const normalized = normalizeRecipe(parsed.recipe);
        if (normalized) { await importRecipe(normalized, existingRecipeIds); importedRecipes++; }
      } else if (isCollectionBackup(parsed)) {
        collectionBackups.push(parsed);
      }
    }
    for (const cb of collectionBackups) {
      await importCollectionBackup(cb);
      importedCollections++;
    }
    return { importedRecipes, importedCollections };
  }

  const text = new TextDecoder().decode(bytes);
  const parsed = parseBackupText(text);
  if (!parsed) throw new Error('Unsupported or invalid backup file.');

  if (isRecipeBackup(parsed)) {
    const normalized = normalizeRecipe(parsed.recipe);
    if (!normalized) throw new Error('Invalid recipe backup.');
    const existingRecipes = await loadRecipes();
    await importRecipe(normalized, new Set(existingRecipes.map((r) => r.id)));
    return { importedRecipes: 1, importedCollections: 0 };
  }

  await importCollectionBackup(parsed);
  return { importedRecipes: (parsed.recipes || []).length, importedCollections: 1 };
}
