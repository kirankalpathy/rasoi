const STORAGE_KEY = 'rasoi:cook-history';

type CookHistory = Record<string, string>; // recipeId -> ISO date

function read(): CookHistory {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return {};
    const out: CookHistory = {};
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof k === 'string' && typeof v === 'string') out[k] = v;
    }
    return out;
  } catch {
    return {};
  }
}

function write(data: CookHistory): void {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch { /* ignore */ }
}

export function recordRecipeCooked(recipeId: string): void {
  if (!recipeId) return;
  const data = read();
  data[recipeId] = new Date().toISOString();
  write(data);
}

export function getCookedAt(recipeId: string): string | null {
  return read()[recipeId] ?? null;
}

export function removeRecipeCooked(recipeId: string): void {
  if (!recipeId) return;
  const data = read();
  if (!(recipeId in data)) return;
  delete data[recipeId];
  write(data);
}

export function getRecentlyCookedRecipeIds(limit = 4): Array<{ recipeId: string; cookedAt: string }> {
  return Object.entries(read())
    .map(([recipeId, cookedAt]) => ({ recipeId, cookedAt }))
    .sort((a, b) => new Date(b.cookedAt).getTime() - new Date(a.cookedAt).getTime())
    .slice(0, limit);
}
