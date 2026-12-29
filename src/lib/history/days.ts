import type { Entry, Exercise, Run } from '../db/schema';
import { newestFirst } from '../db/entries';
import { musclesOf } from '../muscles/guess';
import { RUN_MUSCLES, sortMuscles, type Muscle } from '../muscles/muscles';

/** Everything logged on one calendar day. Derived from the dates, never stored. */
export interface TrainingDay {
  date: string;
  /** in the order they were logged */
  items: { entry: Entry; name: string }[];
  runs: Run[];
  /** everything trained that day, runs included */
  muscles: Muscle[];
  /** exercises whose muscles are neither chosen nor guessable from the name */
  unknown: Exercise[];
}

/** Newest day first. */
export function buildDays(exercises: Exercise[], entries: Entry[], runs: Run[]): TrainingDay[] {
  const byId = new Map(exercises.map((e) => [e.id, e]));
  const days = new Map<string, TrainingDay>();
  const dayOf = (date: string): TrainingDay => {
    let day = days.get(date);
    if (!day) days.set(date, (day = { date, items: [], runs: [], muscles: [], unknown: [] }));
    return day;
  };
  for (const entry of [...entries].sort(newestFirst).reverse()) {
    const exercise = byId.get(entry.exerciseId);
    if (!exercise) continue;
    const day = dayOf(entry.date);
    day.items.push({ entry, name: exercise.name });
    const muscles = musclesOf(exercise);
    if (muscles) day.muscles.push(...muscles);
    else if (!day.unknown.includes(exercise)) day.unknown.push(exercise);
  }
  for (const run of [...runs].sort(newestFirst).reverse()) {
    const day = dayOf(run.date);
    day.runs.push(run);
    day.muscles.push(...RUN_MUSCLES);
  }
  for (const day of days.values()) day.muscles = sortMuscles(day.muscles);
  return [...days.values()].sort((a, b) => b.date.localeCompare(a.date));
}
