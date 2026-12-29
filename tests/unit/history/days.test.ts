import { describe, expect, it } from 'vitest';
import { buildDays } from '../../../src/lib/history/days';
import type { Exercise, Run } from '../../../src/lib/db/schema';
import { makeEntry } from '../helpers';

const ex = (id: string, name: string): Exercise => ({ id, name, nameKey: name, createdAt: '', updatedAt: '' });
const run = (date: string): Run => ({ id: `r${date}`, date, distanceM: 5000, durationS: 1500, createdAt: '', updatedAt: '' });

describe('training days', () => {
  it('groups by day, newest day first, exercises in the order they were logged', () => {
    const entries = [
      makeEntry('2026-12-20', [{ reps: 5 }], { exerciseId: 'b' }),
      makeEntry('2026-12-22', [{ reps: 5 }], { exerciseId: 'b' }),
      makeEntry('2026-12-22', [{ reps: 5 }], { exerciseId: 'a' }),
      makeEntry('2026-12-22', [{ reps: 5 }], { exerciseId: 'gone' }),
    ];
    const days = buildDays([ex('a', 'A'), ex('b', 'B')], entries, [run('2026-12-21'), run('2026-12-22')]);
    expect(days.map((d) => [d.date, d.items.map((i) => i.name), d.runs.length])).toEqual([
      ['2026-12-22', ['B', 'A'], 1],
      ['2026-12-21', [], 1],
      ['2026-12-20', ['B'], 0],
    ]);
  });
});
