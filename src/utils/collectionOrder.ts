const KEY = 'rasoi:collectionOrder';

export function getCollectionOrder(): string[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function setCollectionOrder(order: string[]): void {
  try { localStorage.setItem(KEY, JSON.stringify(order)); } catch { /* ignore */ }
}

export function applyCollectionOrder<T extends { id: string }>(items: T[], order: string[]): T[] {
  if (order.length === 0) return items;
  const idx = new Map(order.map((id, i) => [id, i]));
  return [...items].sort((a, b) => {
    const ai = idx.get(a.id);
    const bi = idx.get(b.id);
    if (ai === undefined && bi === undefined) return 0;
    if (ai === undefined) return 1;
    if (bi === undefined) return -1;
    return ai - bi;
  });
}

export function moveInCollectionOrder(currentOrder: string[], allIds: string[], sourceId: string, targetId: string): string[] {
  const base = currentOrder.length > 0 ? [...currentOrder] : [...allIds];
  for (const id of allIds) if (!base.includes(id)) base.push(id);
  const from = base.indexOf(sourceId);
  const to = base.indexOf(targetId);
  if (from < 0 || to < 0 || from === to) return base;
  base.splice(from, 1);
  base.splice(to, 0, sourceId);
  return base;
}
