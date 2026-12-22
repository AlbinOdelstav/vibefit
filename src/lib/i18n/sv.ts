import type { WorkSet } from '../db/schema';
import { addDays, localDay, now } from '../time/clock';

/** Shared Swedish strings and formatting. Screen copy lives in the components. */
export const sv = {
  tabs: { ovningar: 'Övningar', mer: 'Mer' },
  validation: {
    repsEmpty: 'fyll i antal reps.',
    repsRange: 'reps ska vara ett heltal mellan 1 och 999.',
    weightNumber: 'vikten ska vara ett tal, till exempel 22,5.',
    weightDecimals: 'ange högst två decimaler.',
    weightMax: 'vikten får vara högst 1000 kg.',
    date: 'Välj ett datum.',
    setPrefix: (n: number, message: string): string => `Set ${n}: ${message}`,
    tooManySets: 'Passet har för många set.',
  },
};

export function plural(n: number, one: string, many: string): string {
  return n === 1 ? one : many;
}

/** "22,5": decimal comma, no trailing zeros. */
export function formatNumber(n: number): string {
  return String(Math.round(n * 100) / 100).replace('.', ',');
}

/** "50 kg × 8", or "8 reps" without weight. */
export function formatSet(s: WorkSet): string {
  return s.weightKg === undefined ? `${s.reps} reps` : `${formatNumber(s.weightKg)} kg × ${s.reps}`;
}

/** "Totalt 3 set · 30 reps · 1 500 kg". The kg is the training volume: weight × reps, summed over the sets. */
export function formatTotals(sets: WorkSet[]): string {
  const reps = sets.reduce((sum, s) => sum + s.reps, 0);
  const kg = sets.reduce((sum, s) => sum + (s.weightKg ?? 0) * s.reps, 0);
  // Thousands are split with a no-break space, so the number never wraps.
  const volume = formatNumber(kg).replace(/\B(?=(\d{3})+(?!\d))(?<!,\d*)/g, '\u00a0');
  return `Totalt ${sets.length} set · ${reps} reps${kg > 0 ? ` · ${volume} kg` : ''}`;
}

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'maj', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];
const WEEKDAYS = ['sön', 'mån', 'tis', 'ons', 'tors', 'fre', 'lör'];

/** YYYY-MM-DD as a local date (new Date(string) would read it as UTC). */
function parseDay(day: string): Date {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/** "15 dec", with the year when it is not the current one. */
export function formatShort(day: string): string {
  const d = parseDay(day);
  const year = d.getFullYear() === now().getFullYear() ? '' : ` ${d.getFullYear()}`;
  return `${d.getDate()} ${MONTHS[d.getMonth()]}${year}`;
}

/** "I dag", "I går", "15 dec"; optionally with the weekday ("mån 15 dec"). */
export function formatDay(day: string, weekday = false): string {
  const today = localDay(now());
  if (day === today) return 'I dag';
  if (day === addDays(today, -1)) return 'I går';
  return weekday ? `${WEEKDAYS[parseDay(day).getDay()]} ${formatShort(day)}` : formatShort(day);
}

/** "15 dec 2026" */
export function formatFull(date: Date): string {
  return `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}
