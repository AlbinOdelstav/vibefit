import { db, newId, type Entry, type WorkSet } from './schema';
import { isValidSet, isValidDay, MAX_SETS } from '../log/validate';
import { now } from '../time/clock';

export interface EntryInput {
  /** set when editing an existing entry */
  id?: string;
  exerciseId: string;
  date: string;
  sets: WorkSet[];
}

/** Date descending, then createdAt descending. */
export function newestFirst<T extends { date: string; createdAt: string }>(a: T, b: T): number {
  return b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt);
}

export async function saveEntry({ id, exerciseId, date, sets }: EntryInput): Promise<Entry> {
  if (!isValidDay(date)) throw new Error('invalid date');
  if (!sets.length || sets.length > MAX_SETS || !sets.every(isValidSet)) throw new Error('invalid sets');
  // Copies only the known fields: an absent weight stays absent.
  const clean = sets.map((s): WorkSet => (s.weightKg === undefined ? { reps: s.reps } : { reps: s.reps, weightKg: s.weightKg }));
  return db.transaction('rw', db.exercises, db.entries, async () => {
    if (!(await db.exercises.get(exerciseId))) throw new Error('exercise not found');
    const old = id === undefined ? undefined : await db.entries.get(id);
    // Never recreate an entry that has been removed meanwhile.
    if (id !== undefined && old?.exerciseId !== exerciseId) throw new Error('entry not found');
    const at = now().toISOString();
    const entry: Entry = { id: old?.id ?? newId(), exerciseId, date, sets: clean, createdAt: old?.createdAt ?? at, updatedAt: at };
    await db.entries.put(entry);
    return entry;
  });
}

export async function deleteEntry(id: string): Promise<void> {
  await db.entries.delete(id);
}

export async function listEntries(exerciseId: string): Promise<Entry[]> {
  return (await db.entries.where('exerciseId').equals(exerciseId).toArray()).sort(newestFirst);
}

/**
 * The latest entry dated on or before `date`. When editing (`editedId`), the edited entry itself and
 * entries on that day created after it are not "previous".
 */
export async function previousEntry(exerciseId: string, date: string, editedId?: string): Promise<Entry | undefined> {
  const entries = await listEntries(exerciseId);
  const edited = entries.find((e) => e.id === editedId);
  return entries.find((e) => e.date <= date && e !== edited && !(edited && e.date === date && e.createdAt > edited.createdAt));
}
