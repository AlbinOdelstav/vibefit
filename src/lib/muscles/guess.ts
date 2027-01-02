import { nameKeyOf } from '../db/exercises';
import { RUN_MUSCLES, sortMuscles, type Muscle } from './muscles';

/**
 * Words in Swedish and English exercise names. The first match wins, so narrow rules come before wide ones
 * ("bencurl" before "curl"). \b does not work next to å, ä and ö, hence (^|[\s-]).
 */
const RULES: [RegExp, Muscle[]][] = [
  [/utåtrot|inåtrot|external rot|internal rot|rotator/, ['shoulders']],
  [/tricep|push.?down|nedpress|skull|fransk press|french press/, ['triceps']],
  [/smal\S* (grepp.*)?bänk|bänk.*smal|close.?grip.*bench/, ['triceps', 'chest']],

  // legs and hips
  [/rumänsk|romanian|(^|[\s-])rdl|rak\S* ben|stiff/, ['hamstrings', 'glutes', 'lowerBack']],
  [/marklyft|dead.?lift|^mark$/, ['glutes', 'hamstrings', 'quads', 'lowerBack', 'traps', 'forearms']],
  [/(ben|lår|leg|hamstring).?curl|nordic|baksida lår/, ['hamstrings']],
  [/benspark|bensträck|(ben|leg).?ext|framsida lår/, ['quads']],
  [/(^|[\s-])vad(er|press|$|[\s-])|calf|calves|tåhäv/, ['calves']],
  [/(ben|leg).?press/, ['quads', 'glutes']],
  [/adduktor|adductor|adduktion|insida lår/, ['adductors']],
  [/abduktor|abductor|abduktion|hip.?thrust|höftlyft|glute|rumpa|kick.?back|brygga|bridge/, ['glutes']],
  [/utfall|lunge|bulgar|step.?up|split.?squat/, ['quads', 'glutes', 'hamstrings']],
  [/knäböj|benböj|frontböj|squat|(^|[\s-])hack/, ['quads', 'glutes', 'adductors']],
  [/swing/, ['glutes', 'hamstrings', 'lowerBack']],
  [/frivändning|(^|[\s-])(clean|ryck|snatch|stöt)/, ['quads', 'glutes', 'hamstrings', 'traps', 'shoulders']],

  // core
  [/rygg(res|lyft|sträck)|back.?ext|hyperext|good.?morning|ländrygg/, ['lowerBack', 'glutes', 'hamstrings']],
  [/ab.?wheel|maghjul|roll.?out|plank|russian|rysk|sned|oblique|sid(o|e).?(böj|bend)|wood.?chop|pallof/, ['abs', 'obliques']],
  [/benlyft|knälyft|(leg|knee).?raise|sit.?up|crunch|(^|[\s-])(mag|abs?($|[\s-]))/, ['abs']],

  // back
  [/pull.?over/, ['back', 'chest']],
  [/face.?pull|omvän\S* fly|reverse.?fly|rear.?delt|baksida axl/, ['shoulders', 'traps']],
  [/shrug|axelryck/, ['traps']],
  [/upright.?row|hakdrag/, ['shoulders', 'traps']],
  [/(^|[\s-])chin|pull.?up|räckhäv|lat(s)?.?drag|pull.?down/, ['back', 'biceps']],
  [/rodd|(^|[\s-])row/, ['back', 'traps', 'biceps']],

  // arms
  [/farmer/, ['forearms', 'traps']],
  [/handled|wrist|underarm|forearm|dead.?hang/, ['forearms']],
  [/hamm(ar|er).?curl/, ['biceps', 'forearms']],
  [/curl|bicep/, ['biceps']],

  // shoulders and chest
  [/(^|[\s-])dips?($|[\s-])/, ['chest', 'triceps', 'shoulders']],
  [/sidolyft|hantellyft|framåtlyft|axellyft|lateral|front.?raise/, ['shoulders']],
  [/militär|military|axelpress|shoulder.?press|overhead|(^|[\s-])ohp|arnold|push.?press/, ['shoulders', 'triceps']],
  [/fly|pec.?dec|cross.?over|kabelkors/, ['chest']],
  [/bänk|bench|(bröst|chest|hantel).?press|armhäv|push.?up/, ['chest', 'triceps', 'shoulders']],

  [/löp|spring|running|treadmill/, RUN_MUSCLES],
  [/cyk|cycling|bike|trappmaskin|stair/, ['quads', 'glutes', 'calves']],

  // a body part as the whole hint
  [/bröst|chest/, ['chest']],
  [/axel|axlar|shoulder/, ['shoulders']],
  [/rygg|(^|[\s-])lats?($|[\s-])/, ['back']],
];

/** The muscles an exercise with this name most likely trains; undefined when the name says nothing. */
export function guessMuscles(name: string): Muscle[] | undefined {
  const key = nameKeyOf(name);
  const rule = RULES.find(([words]) => words.test(key));
  return rule && sortMuscles(rule[1]);
}

/** What the user chose, otherwise the guess. */
export function musclesOf(exercise: { name: string; muscles?: Muscle[] }): Muscle[] | undefined {
  return exercise.muscles ?? guessMuscles(exercise.name);
}
