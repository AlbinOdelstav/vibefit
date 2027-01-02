import { nameKeyOf } from '../db/exercises';

/** What the user can have to train with. Body weight is always there, so it is not listed. */
export const EQUIPMENT = ['barbell', 'dumbbells', 'kettlebell', 'bench', 'abwheel', 'bar', 'bands', 'cable', 'machines'] as const;
export type Equipment = (typeof EQUIPMENT)[number];

export const EQUIPMENT_NAMES: Record<Equipment, string> = {
  barbell: 'Skivstång',
  dumbbells: 'Hantlar',
  kettlebell: 'Kettlebell',
  bench: 'Träningsbänk',
  abwheel: 'Abwheel',
  bar: 'Räckhävsstång',
  bands: 'Gummiband',
  cable: 'Kabelmaskin',
  machines: 'Gymmaskiner',
};

/** "Alla", "Hantlar, träningsbänk" or "Bara kroppsvikt" */
export function formatEquipment(has: readonly Equipment[]): string {
  if (has.length === EQUIPMENT.length) return 'Alla';
  if (!has.length) return 'Bara kroppsvikt';
  const text = EQUIPMENT.filter((e) => has.includes(e))
    .map((e) => EQUIPMENT_NAMES[e].toLowerCase())
    .join(', ');
  return text.charAt(0).toUpperCase() + text.slice(1);
}

const NOTHING: Equipment[][] = [[]];
const FREE: Equipment[][] = [['barbell'], ['dumbbells'], ['kettlebell']];

/**
 * Ways to do an exercise, each a list of everything it takes; one of them is enough.
 * The first match wins, as in guess.ts, so names that say the equipment come first.
 */
const RULES: [RegExp, Equipment[][]][] = [
  [/utan vikt|kroppsvikt|body.?weight/, NOTHING],
  [/kettlebell|(^|[\s-])kb($|[\s-])|swing/, [['kettlebell']]],
  [/(^|[\s-])(gummi|mini)?band/, [['bands']]],
  [/ab.?wheel|maghjul|roll.?out/, [['abwheel']]],
  [/goblet|arnold/, [['dumbbells'], ['kettlebell']]],
  [/bänk.?dip|bench.?dip/, [['bench']]],
  [/(hantel|dumb.?bell|(^|[\s-])db[\s-]).*(bänk|bench)|(lutande|incline).*(hantel|dumb.?bell)|hip.?thrust.*(hantel|hantlar|dumb.?bell)/, [['dumbbells', 'bench']]],
  [/hantel|hantlar|dumb.?bell|(^|[\s-])db($|[\s-])/, [['dumbbells']]],
  [/smith|maskin|machine|pec.?dec|(ben|leg).?press|benspark|bensträck|leg.?ext|(ben|lår|leg|hamstring).?curl|(^|[\s-])hack|vadpress|adduktor|abduktor|adductor|abductor/, [['machines']]],
  [/hakdrag|upright.?row/, FREE],
  [/face.?pull|push.?down|nedpress/, [['cable'], ['bands']]],
  [/kabel|cable|drag($|[\s-])|pull.?down|cross.?over|sittande rodd|seated.?row|pallof|wood.?chop/, [['cable']]],
  [/(^|[\s-])chin|pull.?up|räckhäv|dead.?hang|hängande|hanging/, [['bar']]],
  [/hip.?thrust/, [['barbell', 'bench']]],
  [/bröstpress|chest.?press/, [['machines']]],
  [/bänkpress|bench/, [['barbell', 'bench'], ['dumbbells', 'bench']]],
  [/skivstång|barbell/, [['barbell']]],
  [/rumänsk|romanian|(^|[\s-])rdl|rak\S* ben/, FREE],
  [/marklyft|dead.?lift|^mark$|good.?morning|(^|[\s-])(frivändning|clean|ryck|snatch|stöt)/, [['barbell']]],
  [/bulgar|step.?up/, [['bench']]],
  [/utfall|lunge/, NOTHING],
  [/knäböj|benböj|frontböj|squat/, FREE],
  [/axelpress|militär|military|shoulder.?press|overhead|(^|[\s-])ohp|push.?press/, FREE],
  [/sidolyft|framåtlyft|axellyft|lateral|front.?raise/, [['dumbbells'], ['cable'], ['bands']]],
  [/fly/, [['dumbbells'], ['cable']]],
  [/rodd|(^|[\s-])row/, [...FREE, ['cable'], ['bands']]],
  [/shrug|axelryck|farmer/, FREE],
  [/handled|wrist/, [['barbell'], ['dumbbells']]],
  [/curl|bicep/, [...FREE, ['cable'], ['bands']]],
  [/skull|fransk press|french press|tricep/, [['barbell'], ['dumbbells'], ['cable'], ['bands']]],
  [/plank|sit.?up|crunch|armhäv|push.?up|höftlyft|brygga|bridge|tåhäv|benlyft|knälyft|russian|rysk|rygg(res|lyft)/, NOTHING],
];

/** undefined when the name does not say. */
export function equipmentFor(name: string): Equipment[][] | undefined {
  const key = nameKeyOf(name);
  return RULES.find(([words]) => words.test(key))?.[1];
}

/** True also when the name does not say: better one suggestion too many than hiding what the user does. */
export function canDo(name: string, has: readonly Equipment[]): boolean {
  return equipmentFor(name)?.some((way) => way.every((e) => has.includes(e))) ?? true;
}
