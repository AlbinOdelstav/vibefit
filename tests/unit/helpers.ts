import { db, type Entry, type WorkSet } from '../../src/lib/db/schema';
import { setClock, systemClock } from '../../src/lib/time/clock';

export async function resetDb(): Promise<void> {
  await db.delete();
  await db.open();
}

/** Local time, so the tests behave the same in every time zone. */
export function freezeClock(date = new Date(2026, 11, 22, 18, 0)): void {
  setClock({ now: () => date });
}
export const unfreezeClock = (): void => setClock(systemClock);

let seq = 0;
export function makeEntry(date: string, sets: WorkSet[], extra: Partial<Entry> = {}): Entry {
  const at = new Date(Date.UTC(2026, 0, 1, 0, 0, ++seq)).toISOString();
  return { id: `e${seq}`, exerciseId: 'x', date, sets, createdAt: at, updatedAt: at, ...extra };
}
