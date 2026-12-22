import { describe, expect, it } from 'vitest';
import { buildSeries, yAxis } from '../../../src/lib/history/series';
import { makeEntry } from '../helpers';

describe('buildSeries', () => {
  it('uses the heaviest set and its most reps, oldest first', () => {
    const s = buildSeries([
      makeEntry('2026-12-15', [{ reps: 5, weightKg: 50 }, { reps: 8, weightKg: 50 }, { reps: 12, weightKg: 40 }]),
      makeEntry('2026-12-01', [{ reps: 10, weightKg: 45 }]),
    ]);
    expect(s.metric).toBe('kg');
    expect(s.omitted).toBe(0);
    expect(s.points.map((p) => [p.date, p.value, p.reps])).toEqual([['2026-12-01', 45, 10], ['2026-12-15', 50, 8]]);
  });
  it('shows more reps at the same weight when reps are chosen', () => {
    const entries = [
      makeEntry('2026-12-01', [{ reps: 10, weightKg: 50 }, { reps: 10, weightKg: 50 }]),
      makeEntry('2026-12-02', [{ reps: 12, weightKg: 50 }, { reps: 12, weightKg: 50 }]),
      makeEntry('2026-12-03', [{ reps: 30 }]),
    ];
    expect(buildSeries(entries, 'kg').points.map((p) => p.value)).toEqual([50, 50]);
    expect(buildSeries(entries, 'reps')).toMatchObject({ metric: 'reps', omitted: 0 });
    expect(buildSeries(entries, 'reps').points.map((p) => p.value)).toEqual([20, 24, 30]);
  });
  it('sums reps for bodyweight exercises', () => {
    const s = buildSeries([makeEntry('2026-12-01', [{ reps: 12 }, { reps: 10 }, { reps: 8 }]), makeEntry('2026-12-02', [{ reps: 15 }])]);
    expect(s.metric).toBe('reps');
    expect(s.points.map((p) => p.value)).toEqual([30, 15]);
  });
  it('omits entries without weight from a kg graph, never as zero', () => {
    const s = buildSeries([makeEntry('2026-12-01', [{ reps: 5, weightKg: 20 }]), makeEntry('2026-12-02', [{ reps: 9 }]), makeEntry('2026-12-03', [{ reps: 5, weightKg: 25 }])]);
    expect(s).toMatchObject({ metric: 'kg', omitted: 1 });
    expect(s.points.map((p) => p.value)).toEqual([20, 25]);
  });
  it('falls back to reps when only one entry has weight', () => {
    const s = buildSeries([makeEntry('2026-12-01', [{ reps: 5, weightKg: 20 }]), makeEntry('2026-12-02', [{ reps: 9 }])]);
    expect(s).toMatchObject({ metric: 'reps', omitted: 0 });
    expect(s.points).toHaveLength(2);
  });
  it('keeps several entries on one day in creation order', () => {
    const a = makeEntry('2026-12-01', [{ reps: 1 }]);
    const b = makeEntry('2026-12-01', [{ reps: 2 }]);
    expect(buildSeries([b, a]).points.map((p) => p.value)).toEqual([1, 2]);
  });
  it('handles zero and one entry', () => {
    expect(buildSeries([]).points).toEqual([]);
    expect(buildSeries([makeEntry('2026-12-01', [{ reps: 3, weightKg: 5 }])]).points).toHaveLength(1);
  });
});

describe('yAxis', () => {
  it.each([
    [[50, 50], false],
    [[0.5, 0.5], false],
    [[40, 100], false],
    [[1, 1000], false],
    [[1, 2], true],
    [[30, 99999], true],
  ])('covers %j with at most four intervals, never below 0', (values, integer) => {
    const a = yAxis(values, integer);
    expect(a.min).toBeGreaterThanOrEqual(0);
    expect(a.min).toBeLessThanOrEqual(Math.min(...values));
    expect(a.max).toBeGreaterThan(Math.max(...values));
    expect(a.ticks.length).toBeGreaterThan(1);
    expect(a.ticks.length).toBeLessThanOrEqual(5);
    if (integer) expect(a.ticks.every(Number.isInteger)).toBe(true);
  });
});
