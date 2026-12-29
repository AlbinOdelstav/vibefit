import { beforeEach, describe, expect, it } from 'vitest';
import { loadPeriod, periodRange, savePeriod, summarise } from '../../../src/lib/history/period';
import type { TrainingDay } from '../../../src/lib/history/days';
import type { Exercise } from '../../../src/lib/db/schema';

const odd = { id: 'x', name: 'Maskin 7' } as Exercise;
const day = (date: string, muscles: TrainingDay['muscles'], unknown: Exercise[] = []): TrainingDay => ({ date, items: [], runs: [], muscles, unknown });

describe('periods', () => {
  beforeEach(() => localStorage.clear());

  it('counts today as one of the days', () => {
    expect(periodRange({ days: 7 }, '2027-01-02')).toEqual({ from: '2026-12-27', to: '2027-01-02' });
  });
  it('joins the muscles of the days inside, both ends included', () => {
    const days = [day('2026-12-23', ['calves']), day('2026-12-22', ['triceps', 'chest'], [odd]), day('2026-12-16', ['chest', 'back'], [odd]), day('2026-12-15', ['abs'])];
    expect(summarise(days, { from: '2026-12-16', to: '2026-12-22' })).toEqual({ count: 2, muscles: ['chest', 'back', 'triceps'], unknown: [odd] });
  });
  it('remembers the choice and ignores broken ones', () => {
    expect(loadPeriod()).toEqual({ days: 7 });
    for (const p of [{ days: 30 }, { from: '2026-12-01', to: '2026-12-01' }]) {
      savePeriod(p);
      expect(loadPeriod()).toEqual(p);
    }
    for (const bad of ['{', 'null', '{"days":3}', '{"from":"2026-02-30","to":"2026-03-01"}', '{"from":"2026-12-02","to":"2026-12-01"}']) {
      localStorage.setItem('muscle-period', bad);
      expect(loadPeriod()).toEqual({ days: 7 });
    }
  });
});
