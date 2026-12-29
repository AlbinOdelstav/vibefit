/** The muscles on the body map, top to bottom: the order they are listed in. */
export const MUSCLES = [
  'traps',
  'shoulders',
  'chest',
  'back',
  'biceps',
  'triceps',
  'forearms',
  'abs',
  'obliques',
  'lowerBack',
  'glutes',
  'quads',
  'hamstrings',
  'adductors',
  'calves',
] as const;
export type Muscle = (typeof MUSCLES)[number];

export const MUSCLE_NAMES: Record<Muscle, string> = {
  traps: 'Kappmuskel',
  shoulders: 'Axlar',
  chest: 'Bröst',
  back: 'Rygg',
  biceps: 'Biceps',
  triceps: 'Triceps',
  forearms: 'Underarmar',
  abs: 'Mage',
  obliques: 'Sneda magmuskler',
  lowerBack: 'Ländrygg',
  glutes: 'Rumpa',
  quads: 'Framsida lår',
  hamstrings: 'Baksida lår',
  adductors: 'Insida lår',
  calves: 'Vader',
};

export const RUN_MUSCLES: Muscle[] = ['glutes', 'quads', 'hamstrings', 'calves'];

/** Unique and in the order of MUSCLES. */
export function sortMuscles(muscles: Iterable<Muscle>): Muscle[] {
  const set = new Set(muscles);
  return MUSCLES.filter((m) => set.has(m));
}

/** "Bröst, axlar, triceps" */
export function formatMuscles(muscles: Iterable<Muscle>): string {
  const text = sortMuscles(muscles)
    .map((m) => MUSCLE_NAMES[m].toLowerCase())
    .join(', ');
  return text.charAt(0).toUpperCase() + text.slice(1);
}
