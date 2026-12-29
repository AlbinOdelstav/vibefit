import type { Entry, Exercise, Run } from '../db/schema';
import { newestFirst } from '../db/entries';

/** Everything logged on one calendar day. Derived from the dates, never stored. */
export interface TrainingDay {
  date: string;
  /** in the order they were logged */
  items: { entry: Entry; name: string }[];
  runs: Run[];
}

/** Newest day first. */
export function buildDays(exercises: Exercise[], entries: Entry[], runs: Run[]): TrainingDay[] {
  const names = new Map(exercises.map((e) => [e.id, e.name]));
  const days = new Map<string, TrainingDay>();
  const dayOf = (date: string): TrainingDay => {
    let day = days.get(date);
    if (!day) days.set(date, (day = { date, items: [], runs: [] }));
    return day;
  };
  for (const entry of [...entries].sort(newestFirst).reverse()) {
    const name = names.get(entry.exerciseId);
    if (name !== undefined) dayOf(entry.date).items.push({ entry, name });
  }
  for (const run of [...runs].sort(newestFirst).reverse()) dayOf(run.date).runs.push(run);
  return [...days.values()].sort((a, b) => b.date.localeCompare(a.date));
}
