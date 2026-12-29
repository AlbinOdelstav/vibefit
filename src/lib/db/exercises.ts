import { db, newId, type Exercise } from './schema';
import { now } from '../time/clock';
import { sortMuscles, type Muscle } from '../muscles/muscles';

export const NAME_MAX = 60;

export type NameError = 'empty' | 'tooLong' | 'duplicate';
export type NameResult = { ok: true; exercise: Exercise } | { ok: false; reason: NameError };

/** The name as stored: trimmed, inner whitespace collapsed, NFC. */
export function cleanName(name: string): string {
  return name.trim().replace(/\s+/g, ' ').normalize('NFC');
}

export function nameKeyOf(name: string): string {
  return cleanName(name).toLocaleLowerCase('sv');
}

function check(name: string): NameError | undefined {
  if (!name) return 'empty';
  return name.length > NAME_MAX ? 'tooLong' : undefined;
}

export async function addExercise(raw: string, muscles?: Muscle[]): Promise<NameResult> {
  const name = cleanName(raw);
  const reason = check(name);
  if (reason) return { ok: false, reason };
  const nameKey = nameKeyOf(name);
  return db.transaction('rw', db.exercises, async (): Promise<NameResult> => {
    if (await db.exercises.where('nameKey').equals(nameKey).count()) return { ok: false, reason: 'duplicate' };
    const at = now().toISOString();
    const exercise: Exercise = { id: newId(), name, nameKey, ...(muscles && { muscles: sortMuscles(muscles) }), createdAt: at, updatedAt: at };
    await db.exercises.add(exercise);
    return { ok: true, exercise };
  });
}

/** Without `muscles` the stored choice, if any, is kept. */
export async function updateExercise(id: string, raw: string, muscles?: Muscle[]): Promise<NameResult> {
  const name = cleanName(raw);
  const reason = check(name);
  if (reason) return { ok: false, reason };
  const nameKey = nameKeyOf(name);
  return db.transaction('rw', db.exercises, async (): Promise<NameResult> => {
    const old = await db.exercises.get(id);
    if (!old) throw new Error('exercise not found');
    const other = await db.exercises.where('nameKey').equals(nameKey).first();
    if (other && other.id !== id) return { ok: false, reason: 'duplicate' };
    const exercise: Exercise = { ...old, name, nameKey, ...(muscles && { muscles: sortMuscles(muscles) }), updatedAt: now().toISOString() };
    await db.exercises.put(exercise);
    return { ok: true, exercise };
  });
}

/** Removes the exercise and all its entries. */
export async function deleteExercise(id: string): Promise<void> {
  await db.transaction('rw', db.exercises, db.entries, async () => {
    await db.entries.where('exerciseId').equals(id).delete();
    await db.exercises.delete(id);
  });
}

export function sortByName(exercises: Exercise[]): Exercise[] {
  return [...exercises].sort((a, b) => a.name.localeCompare(b.name, 'sv'));
}
