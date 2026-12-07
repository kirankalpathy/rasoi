import type { Collection, CollectionInput } from '../types/collection';
import { allRecords, deleteRecord, getRecord, putRecord } from './sqlite';

function uid(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function normalizeCollection(raw: Partial<Collection> | null | undefined): Collection | null {
  if (!raw || typeof raw !== 'object') return null;
  if (typeof raw.id !== 'string' || !raw.id) return null;
  if (typeof raw.name !== 'string' || !raw.name.trim()) return null;
  const recipeIds = Array.isArray(raw.recipeIds)
    ? Array.from(new Set(raw.recipeIds.filter((id): id is string => typeof id === 'string' && id.length > 0)))
    : [];
  return {
    id: raw.id,
    name: raw.name.trim(),
    description: typeof raw.description === 'string' ? raw.description.trim() : '',
    recipeIds,
    favourite: raw.favourite === true,
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString(),
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : new Date().toISOString(),
  };
}

function extra(c: Collection): Record<string, string | number | null> {
  return {
    name: c.name,
    description: c.description,
    createdAt: c.createdAt,
    updatedAt: c.updatedAt,
  };
}

export async function loadCollections(): Promise<Collection[]> {
  const rows = await allRecords<Collection>('collections', 'updatedAt DESC');
  return rows.map(normalizeCollection).filter((c): c is Collection => c !== null);
}

export async function getCollection(id: string): Promise<Collection | null> {
  const raw = await getRecord<Collection>('collections', id);
  return normalizeCollection(raw);
}

export async function createCollection(input: CollectionInput): Promise<Collection> {
  const now = new Date().toISOString();
  const collection: Collection = {
    id: uid(),
    name: input.name.trim(),
    description: input.description?.trim() ?? '',
    recipeIds: Array.from(new Set((input.recipeIds ?? []).filter(Boolean))),
    favourite: input.favourite === true,
    createdAt: now,
    updatedAt: now,
  };
  if (!collection.name) throw new Error('Collection name is required.');
  await putRecord('collections', collection.id, collection, extra(collection));
  return collection;
}

export async function updateCollection(id: string, input: CollectionInput): Promise<Collection> {
  const existing = await getCollection(id);
  if (!existing) throw new Error('Collection not found.');
  const next: Collection = {
    ...existing,
    name: input.name.trim(),
    description: input.description?.trim() ?? '',
    recipeIds: Array.from(new Set((input.recipeIds ?? []).filter(Boolean))),
    favourite: input.favourite === true,
    updatedAt: new Date().toISOString(),
  };
  if (!next.name) throw new Error('Collection name is required.');
  await putRecord('collections', next.id, next, extra(next));
  return next;
}

export async function deleteCollection(id: string): Promise<void> {
  await deleteRecord('collections', id);
}

export async function restoreCollection(collection: Collection): Promise<void> {
  await putRecord('collections', collection.id, collection, extra(collection));
}

export async function addRecipesToCollection(collectionId: string, recipeIds: string[]): Promise<Collection | null> {
  const existing = await getCollection(collectionId);
  if (!existing) return null;
  const nextIds = Array.from(new Set([...existing.recipeIds, ...recipeIds.filter(Boolean)]));
  if (nextIds.length === existing.recipeIds.length) return existing;
  const next: Collection = { ...existing, recipeIds: nextIds, updatedAt: new Date().toISOString() };
  await putRecord('collections', next.id, next, extra(next));
  return next;
}

export async function removeRecipeFromCollection(collectionId: string, recipeId: string): Promise<Collection | null> {
  const existing = await getCollection(collectionId);
  if (!existing) return null;
  const nextIds = existing.recipeIds.filter((id) => id !== recipeId);
  if (nextIds.length === existing.recipeIds.length) return existing;
  const next: Collection = { ...existing, recipeIds: nextIds, updatedAt: new Date().toISOString() };
  await putRecord('collections', next.id, next, extra(next));
  return next;
}

export async function toggleCollectionFavourite(id: string): Promise<Collection | null> {
  const existing = await getCollection(id);
  if (!existing) return null;
  if (!existing.favourite && existing.recipeIds.length === 0) {
    throw new Error('Add at least one recipe to favourite this collection.');
  }
  const next: Collection = { ...existing, favourite: !existing.favourite, updatedAt: new Date().toISOString() };
  await putRecord('collections', next.id, next, extra(next));
  return next;
}

export async function removeRecipeFromAllCollections(recipeId: string): Promise<void> {
  const collections = await loadCollections();
  const affected = collections.filter((c) => c.recipeIds.includes(recipeId));
  for (const c of affected) {
    const next: Collection = { ...c, recipeIds: c.recipeIds.filter((id) => id !== recipeId), updatedAt: new Date().toISOString() };
    await putRecord('collections', next.id, next, extra(next));
  }
}
