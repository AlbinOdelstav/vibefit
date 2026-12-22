import type { Entry } from '../db/schema';

export type Metric = 'kg' | 'reps';

export interface Point {
  id: string;
  date: string;
  /** heaviest weight (kg) or total reps */
  value: number;
  /** kg: most reps at the heaviest weight; reps: same as value */
  reps: number;
}
export interface Series {
  metric: Metric;
  /** oldest first */
  points: Point[];
  /** entries left out of the kg graph because they have no weight */
  omitted: number;
}

/** A kg graph needs two entries with weight; anything else is shown as total reps. */
export function buildSeries(entries: Entry[], wanted: Metric = 'kg'): Series {
  const ordered = [...entries].sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt));
  const weighted: Point[] = [];
  for (const e of ordered) {
    const top = Math.max(0, ...e.sets.map((s) => s.weightKg ?? 0));
    if (top > 0) weighted.push({ id: e.id, date: e.date, value: top, reps: Math.max(...e.sets.filter((s) => s.weightKg === top).map((s) => s.reps)) });
  }
  if (wanted === 'kg' && weighted.length >= 2) return { metric: 'kg', points: weighted, omitted: ordered.length - weighted.length };
  return {
    metric: 'reps',
    points: ordered.map((e) => {
      const total = e.sets.reduce((sum, s) => sum + s.reps, 0);
      return { id: e.id, date: e.date, value: total, reps: total };
    }),
    omitted: 0,
  };
}

const STEPS = [0.5, 1, 2, 2.5, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 2500, 5000, 10000, 20000, 25000, 50000, 100000, 200000, 250000, 500000];

/** Padded y-axis with at most four intervals between round numbers; never below 0. */
export function yAxis(values: number[], integer: boolean): { min: number; max: number; ticks: number[] } {
  let lo = Math.min(...values);
  let hi = Math.max(...values);
  const pad = lo === hi ? Math.max(lo * 0.1, 1) : (hi - lo) * 0.1;
  lo = Math.max(0, lo - pad);
  hi += pad;
  const step = STEPS.find((s) => (!integer || Number.isInteger(s)) && Math.ceil(hi / s) - Math.floor(lo / s) <= 4) ?? STEPS[STEPS.length - 1];
  const first = Math.floor(lo / step);
  const last = Math.ceil(hi / step);
  const ticks = Array.from({ length: last - first + 1 }, (_, i) => (first + i) * step);
  return { min: ticks[0], max: ticks[ticks.length - 1], ticks };
}
