import { describe, expect, it } from 'vitest';
import { guessMuscles, musclesOf } from '../../../src/lib/muscles/guess';

describe('guessMuscles', () => {
  it.each([
    ['Bänkpress', 'shoulders chest triceps'],
    ['Smal bänkpress', 'chest triceps'],
    ['Machine chest press', 'shoulders chest triceps'],
    ['Narrow bench press', 'shoulders chest triceps'],
    ['Armhävningar', 'shoulders chest triceps'],
    ['Axelpress', 'shoulders triceps'],
    ['Sidolyft', 'shoulders'],
    ['Knäböj', 'glutes quads adductors'],
    ['MARKLYFT', 'traps forearms lowerBack glutes quads hamstrings'],
    ['Rumänska marklyft', 'lowerBack glutes hamstrings'],
    ['Bencurl', 'hamstrings'],
    ['Benspark', 'quads'],
    ['Bicepscurl', 'biceps'],
    ['Triceps pushdown', 'triceps'],
    ['Triceps kickback', 'triceps'],
    ['Latsdrag', 'back biceps'],
    ['Chins', 'back biceps'],
    ['Sittande rodd', 'traps back biceps'],
    ['Hängande benlyft', 'abs'],
    ['Stående vadpress', 'calves'],
    ['Ryggresningar', 'lowerBack glutes hamstrings'],
    ['Ryggmaskin', 'back'],
  ])('%s', (name, expected) => expect(guessMuscles(name)?.join(' ')).toBe(expected));

  it('does not guess from a name that says nothing', () => expect(guessMuscles('Maskin 7')).toBeUndefined());
  it('lets a choice win, also an empty one', () => {
    expect(musclesOf({ name: 'Bänkpress', muscles: ['chest'] })).toEqual(['chest']);
    expect(musclesOf({ name: 'Bänkpress', muscles: [] })).toEqual([]);
  });
});
