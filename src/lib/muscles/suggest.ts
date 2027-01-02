import type { Exercise } from '../db/schema';
import { nameKeyOf } from '../db/exercises';
import { canDo, EQUIPMENT, type Equipment } from './equipment';
import { guessMuscles, musclesOf } from './guess';
import { MUSCLES, type Muscle } from './muscles';

/** Common exercises to fall back on. Muscles and equipment come from the same rules as for any other name. */
export const COMMON = [
  'Knäböj',
  'Marklyft',
  'Bänkpress',
  'Latsdrag',
  'Sittande rodd',
  'Axelpress',
  'Rumänska marklyft',
  'Plankan',
  'Sidolyft',
  'Bicepscurl',
  'Triceps pushdown',
  'Benspark',
  'Bencurl',
  'Höftlyft',
  'Tåhävningar',
  'Situps',
  'Rygglyft',
  'Adduktormaskin',
  'Handledscurl',
  'Shrugs',
  'Enarmsrodd',
  'Chins',
  'Dead hang',
  'Hammarcurl',
  'Armhävningar',
  'Utfall',
  'Knäböj utan vikt',
  'Bröstpress i maskin',
  'Rodd i maskin',
];

export interface Suggestion {
  name: string;
  /** set when it is one of the user's own exercises */
  exercise?: Exercise;
  /** the untrained muscles it would add */
  adds: Muscle[];
}

/**
 * A short list of exercises that together train what is left of the body. Greedy: always the one that adds
 * the most. The user's own exercises win unless a common one adds at least two muscles more.
 * Muscles that nothing can train with the equipment at hand are left out.
 */
export function suggestExercises(trained: Muscle[], own: Exercise[], equipment: readonly Equipment[] = EQUIPMENT): Suggestion[] {
  const missing = MUSCLES.filter((m) => !trained.includes(m));
  const taken = new Set(own.map((e) => nameKeyOf(e.name)));
  const pool: Suggestion[] = [
    ...own.map((exercise) => ({ name: exercise.name, exercise, muscles: musclesOf(exercise) })),
    ...COMMON.filter((name) => !taken.has(nameKeyOf(name))).map((name) => ({ name, exercise: undefined, muscles: guessMuscles(name) })),
  ]
    .filter(({ name }) => canDo(name, equipment))
    .map(({ name, exercise, muscles = [] }) => ({ name, exercise, adds: missing.filter((m) => muscles.includes(m)) }));

  const picked: Suggestion[] = [];
  const left = new Set(missing);
  while (left.size) {
    let best: Suggestion | undefined;
    let bestScore = 0;
    for (const s of pool) {
      const gain = s.adds.filter((m) => left.has(m)).length;
      const score = gain && gain + (s.exercise ? 1.5 : 0);
      if (score > bestScore) [best, bestScore] = [s, score];
    }
    if (!best) break;
    picked.push(best);
    for (const m of best.adds) left.delete(m);
  }
  // A later pick can make an earlier one unnecessary.
  return picked.reduceRight<Suggestion[]>((keep, s) => {
    const others = keep.filter((o) => o !== s).flatMap((o) => o.adds);
    return s.adds.every((m) => others.includes(m)) ? keep.filter((o) => o !== s) : keep;
  }, picked);
}
