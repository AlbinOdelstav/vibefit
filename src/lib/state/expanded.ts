const EXERCISES_KEY = 'expanded-exercises';
export const DAYS_KEY = 'expanded-days';

/** The rows left open in a list (exercise ids or days), so they stay open when you come back to it. */
export function loadExpanded(key = EXERCISES_KEY): Set<string> {
  try {
    const ids: unknown = JSON.parse(localStorage.getItem(key) ?? '[]');
    return new Set(Array.isArray(ids) ? ids.filter((id) => typeof id === 'string') : []);
  } catch {
    return new Set();
  }
}

export function saveExpanded(ids: Set<string>, key = EXERCISES_KEY): void {
  try {
    localStorage.setItem(key, JSON.stringify([...ids]));
  } catch {
    /* only a convenience */
  }
}
