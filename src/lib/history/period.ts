import type { Exercise } from '../db/schema';
import type { TrainingDay } from './days';
import { isValidDay } from '../log/validate';
import { sortMuscles, type Muscle } from '../muscles/muscles';
import { addDays } from '../time/clock';

/** The last so many days including today, or two dates of your own (both included). */
export type Period = { days: number } | { from: string; to: string };

export const PERIOD_DAYS = [7, 14, 30];
const DEFAULT: Period = { days: 7 };

export function periodRange(period: Period, today: string): { from: string; to: string } {
  return 'days' in period ? { from: addDays(today, 1 - period.days), to: today } : period;
}

export interface PeriodSummary {
  /** days with something logged */
  count: number;
  muscles: Muscle[];
  unknown: Exercise[];
}

export function summarise(days: TrainingDay[], { from, to }: { from: string; to: string }): PeriodSummary {
  const inside = days.filter((d) => d.date >= from && d.date <= to);
  const unknown = new Map(inside.flatMap((d) => d.unknown).map((e) => [e.id, e]));
  return { count: inside.length, muscles: sortMuscles(inside.flatMap((d) => d.muscles)), unknown: [...unknown.values()] };
}

const PERIOD_KEY = 'muscle-period';
const OPEN_KEY = 'muscle-period-open';

export function loadPeriod(): Period {
  try {
    const p = JSON.parse(localStorage.getItem(PERIOD_KEY) ?? 'null') as Record<string, unknown> | null;
    if (PERIOD_DAYS.includes(p?.days as number)) return { days: p!.days as number };
    if (typeof p?.from === 'string' && typeof p.to === 'string' && isValidDay(p.from) && isValidDay(p.to) && p.from <= p.to) return { from: p.from, to: p.to };
  } catch {
    /* only a convenience */
  }
  return DEFAULT;
}

export function savePeriod(period: Period): void {
  store(PERIOD_KEY, JSON.stringify(period));
}

export function loadPeriodOpen(): boolean {
  try {
    return localStorage.getItem(OPEN_KEY) !== 'false';
  } catch {
    return true;
  }
}

export function savePeriodOpen(open: boolean): void {
  store(OPEN_KEY, String(open));
}

function store(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* only a convenience */
  }
}
