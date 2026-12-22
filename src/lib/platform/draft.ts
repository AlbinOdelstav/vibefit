/**
 * Unsaved forms, kept in localStorage so they survive a reload, a locked phone and a killed process.
 * The memory map is only used when storage refuses a write.
 */
const PREFIX = 'draft:';
const mem = new Map<string, unknown>();

export function saveDraft<T>(key: string, value: T): void {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
    mem.delete(key);
  } catch {
    mem.set(key, value);
  }
}

export function loadDraft(key: string): unknown {
  if (mem.has(key)) return mem.get(key);
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw === null ? undefined : (JSON.parse(raw) as unknown);
  } catch {
    return undefined;
  }
}

export function clearDraft(key: string): void {
  mem.delete(key);
  try {
    localStorage.removeItem(PREFIX + key);
  } catch {
    /* ignore */
  }
}

export function listDrafts(): { key: string; value: unknown }[] {
  const keys = new Set(mem.keys());
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k?.startsWith(PREFIX)) keys.add(k.slice(PREFIX.length));
    }
  } catch {
    /* ignore */
  }
  return [...keys].map((key) => ({ key, value: loadDraft(key) }));
}
