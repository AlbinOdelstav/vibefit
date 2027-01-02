import { describe, expect, it } from 'vitest';
import type { Exercise } from '../../../src/lib/db/schema';
import { guessMuscles } from '../../../src/lib/muscles/guess';
import { MUSCLES, type Muscle } from '../../../src/lib/muscles/muscles';
import { canDo, EQUIPMENT, equipmentFor, type Equipment } from '../../../src/lib/muscles/equipment';
import { COMMON, nextAlternative, suggestExercises } from '../../../src/lib/muscles/suggest';

const own = (name: string, muscles?: Muscle[]): Exercise => ({ id: name, name, nameKey: name.toLowerCase(), muscles, createdAt: '', updatedAt: '' });

describe('suggestExercises', () => {
  it('knows the muscles and equipment of every common exercise', () => {
    for (const name of COMMON) {
      expect(guessMuscles(name), name).toBeDefined();
      expect(equipmentFor(name), name).toBeDefined();
    }
  });
  it.each([[[]], [['chest', 'shoulders', 'triceps']], [['glutes', 'quads', 'hamstrings', 'calves']]] as [Muscle[]][])('fills the body after %j, with nothing to spare', (trained) => {
    const list = suggestExercises(trained, []);
    const covers = (l: typeof list): boolean => MUSCLES.every((m) => trained.includes(m) || l.some((s) => s.adds.includes(m)));
    expect(covers(list)).toBe(true);
    for (const s of list) expect(covers(list.filter((o) => o !== s))).toBe(false);
    for (const s of list) expect(s.adds.some((m) => trained.includes(m))).toBe(false);
  });
  it('suggests nothing when everything is trained', () => expect(suggestExercises([...MUSCLES], [own('Chins')])).toEqual([]));
  it('prefers the exercises the user has, and does not repeat them', () => {
    const rest = MUSCLES.filter((m) => m !== 'back' && m !== 'biceps');
    expect(suggestExercises(rest, [own('Chins')]).map((s) => s.exercise?.name)).toEqual(['Chins']);
    expect(suggestExercises([], [own('marklyft')]).filter((s) => s.name.toLowerCase() === 'marklyft')).toHaveLength(1);
  });
  it('only suggests what the equipment allows', () => {
    for (const has of [[], ['dumbbells'], ['bar'], ['bands'], ['kettlebell'], ['machines'], ['barbell', 'bench']] as Equipment[][]) {
      const list = suggestExercises([], [own('Bänkpress'), own('Latsdrag')], has);
      for (const s of list) expect(canDo(s.name, has), `${s.name} with ${has}`).toBe(true);
    }
    const reach = (has: readonly Equipment[]): number => new Set(suggestExercises([], [], has).flatMap((s) => s.adds)).size;
    expect(reach(EQUIPMENT)).toBe(MUSCLES.length);
    expect(reach(['dumbbells'])).toBe(MUSCLES.length);
    expect(MUSCLES.filter((m) => !suggestExercises([], [], []).some((s) => s.adds.includes(m)))).toEqual(['traps', 'back', 'biceps', 'forearms']);
  });
  it('offers stand-ins at home that keep the whole body covered, and comes back around', () => {
    const home: Equipment[] = ['dumbbells', 'bench', 'abwheel'];
    const start = suggestExercises([], [], home);
    expect(new Set(start.flatMap((s) => s.adds)).size).toBe(MUSCLES.length);
    start.forEach((first, i) => {
      let list = start;
      const seen = [first.name];
      for (let n = 0; n < 50; n++) {
        const next = nextAlternative(list, i, [], [], home);
        if (!next || next.name === first.name) break;
        expect(seen).not.toContain(next.name);
        expect(canDo(next.name, home), next.name).toBe(true);
        seen.push(next.name);
        list = list.with(i, next);
        expect(new Set(list.flatMap((s) => s.adds)).size, next.name).toBe(MUSCLES.length);
      }
      expect(seen.length, seen.join()).toBeGreaterThan(1);
    });
  });
  it('skips own exercises whose muscles are unknown', () => expect(suggestExercises([], [own('Maskin 7')]).some((s) => s.name === 'Maskin 7')).toBe(false));
});

describe('canDo', () => {
  it.each([
    ['Bänkpress', ['barbell'], false],
    ['Bänkpress', ['dumbbells', 'bench'], true],
    ['Hantelpress på bänk', ['dumbbells'], false],
    ['Hantelcurl', ['dumbbells'], true],
    ['Bencurl', ['dumbbells'], false],
    ['Machine chest press', ['barbell', 'bench'], false],
    ['Hängande benlyft', [], false],
    ['Benlyft', [], true],
    ['Abwheel', ['dumbbells', 'bench'], false],
    ['Ab wheel rollout', ['abwheel'], true],
    ['Lutande hantelpress', ['dumbbells'], false],
    ['Goblet squat', ['barbell'], false],
    ['Hip thrust med hantel', ['dumbbells', 'bench'], true],
    ['Marklyft', ['dumbbells'], false],
    ['Rumänska marklyft', ['dumbbells'], true],
    ['Min egen övning', [], true],
  ] as [string, Equipment[], boolean][])('%s with %j: %s', (name, has, expected) => expect(canDo(name, has)).toBe(expected));
});
