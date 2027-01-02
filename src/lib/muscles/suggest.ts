import type { Exercise } from '../db/schema';
import { nameKeyOf } from '../db/exercises';
import { canDo, EQUIPMENT, type Equipment } from './equipment';
import { guessMuscles, musclesOf } from './guess';
import { MUSCLES, type Muscle } from './muscles';

/** Common exercises to fall back on. Muscles and equipment come from the same rules as for any other name. */
export const COMMON = [
  'Knäböj',
  'Marklyft',
  'Hantelpress på bänk',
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
  'Hantelrodd',
  'Enarmsrodd',
  'Chins',
  'Dead hang',
  'Hammarcurl',
  'Armhävningar',
  'Utfall',
  'Knäböj utan vikt',
  'Bröstpress i maskin',
  'Rodd i maskin',
  'Abwheel',
  'Goblet squat',
  'Sumo squat med hantel',
  'Bulgariska utfall',
  'Step-up på bänk',
  'Hip thrust med hantel',
  'Lutande hantelpress',
  'Hantelflyes på bänk',
  'Hantelpullover på bänk',
  'Omvända flyes med hantlar',
  'Arnoldpress',
  'Fransk press med hantel',
  'Triceps kickback',
  'Omvänd handledscurl',
  'Farmers walk',
  'Tåhävningar med hantlar',
  'Enbens tåhävningar',
  'Sidoplanka',
  'Russian twist',
];

export interface Suggestion {
  name: string;
  /** set when it is one of the user's own exercises */
  exercise?: Exercise;
  /** the untrained muscles it would add */
  adds: Muscle[];
}

/** Everything that can be done with the equipment and trains something that is left, own exercises first. */
function candidates(trained: Muscle[], own: Exercise[], equipment: readonly Equipment[]): Suggestion[] {
  const taken = new Set(own.map((e) => nameKeyOf(e.name)));
  const all: { name: string; exercise?: Exercise; muscles?: Muscle[] }[] = [
    ...own.map((exercise) => ({ name: exercise.name, exercise, muscles: musclesOf(exercise) })),
    ...COMMON.filter((name) => !taken.has(nameKeyOf(name))).map((name) => ({ name, muscles: guessMuscles(name) })),
  ];
  return all
    .filter(({ name }) => canDo(name, equipment))
    .map(({ name, exercise, muscles = [] }) => ({ name, exercise, adds: MUSCLES.filter((m) => !trained.includes(m) && muscles.includes(m)) }))
    .filter((s) => s.adds.length);
}

/**
 * A short list of exercises that together train what is left of the body. Greedy: always the one that adds
 * the most. The user's own exercises win unless a common one adds at least two muscles more.
 * Muscles that nothing can train with the equipment at hand are left out.
 */
export function suggestExercises(trained: Muscle[], own: Exercise[], equipment: readonly Equipment[] = EQUIPMENT): Suggestion[] {
  const missing = MUSCLES.filter((m) => !trained.includes(m));
  const pool = candidates(trained, own, equipment);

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

/**
 * The next exercise that can stand in for `list[index]` without leaving a muscle out; undefined when there is none.
 * Asking again for the answer goes through them all and comes back to the first.
 */
export function nextAlternative(list: Suggestion[], index: number, trained: Muscle[], own: Exercise[], equipment: readonly Equipment[] = EQUIPMENT): Suggestion | undefined {
  const current = list[index];
  const others = list.filter((_, i) => i !== index);
  const needed = current.adds.filter((m) => !others.some((o) => o.adds.includes(m)));
  const pool = candidates(trained, own, equipment);
  const at = pool.findIndex((s) => s.name === current.name);
  return [...pool.slice(at + 1), ...pool.slice(0, Math.max(at, 0))].find(
    (s) => !others.some((o) => o.name === s.name) && needed.every((m) => s.adds.includes(m)) && s.adds.some((m) => current.adds.includes(m)),
  );
}
