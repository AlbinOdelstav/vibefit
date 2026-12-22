import type { WorkSet } from '../db/schema';
import { sv } from '../i18n/sv';

export const MAX_REPS = 999;
export const MAX_WEIGHT = 1000;
/** Far above any real session; the same limit applies to the form, saving and import. */
export const MAX_SETS = 1000;

export interface SetRowData {
  weight: string;
  reps: string;
}
export interface LogForm {
  date: string;
  rows: SetRowData[];
}
export type FormField = 'date' | 'weight' | 'reps';
export interface FormError {
  /** row index; -1 for the date */
  index: number;
  field: FormField;
  message: string;
}
export type Parsed<T> = { ok: true; value: T } | { ok: false; message: string };

export function parseReps(raw: string): Parsed<number> {
  const t = raw.trim();
  if (!t) return { ok: false, message: sv.validation.repsEmpty };
  const n = Number(t);
  if (!/^\d{1,3}$/.test(t) || n < 1) return { ok: false, message: sv.validation.repsRange };
  return { ok: true, value: n };
}

/** Empty or 0 gives `undefined` (no weight). Accepts "22,5" and "22.5". */
export function parseWeight(raw: string): Parsed<number | undefined> {
  const t = raw.trim();
  if (!t) return { ok: true, value: undefined };
  if (!/^\d+([.,]\d+)?$/.test(t)) return { ok: false, message: sv.validation.weightNumber };
  if (/[.,]\d{3,}$/.test(t)) return { ok: false, message: sv.validation.weightDecimals };
  const n = Number(t.replace(',', '.'));
  if (!/^\d{1,4}([.,]\d{1,2})?$/.test(t) || n > MAX_WEIGHT) return { ok: false, message: sv.validation.weightMax };
  return { ok: true, value: n === 0 ? undefined : n };
}

/** A real calendar date written YYYY-MM-DD. */
export function isValidDay(day: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
  const [y, m, d] = day.split('-').map(Number);
  const x = new Date(y, m - 1, d);
  return x.getFullYear() === y && x.getMonth() === m - 1 && x.getDate() === d;
}

/** A set as it may be stored. */
export function isValidSet(s: WorkSet): boolean {
  if (!Number.isInteger(s.reps) || s.reps < 1 || s.reps > MAX_REPS) return false;
  const w = s.weightKg;
  return w === undefined || (Number.isFinite(w) && w > 0 && w <= MAX_WEIGHT && Math.abs(w * 100 - Math.round(w * 100)) < 1e-6);
}

export function validateForm(form: LogForm): { ok: true; date: string; sets: WorkSet[] } | { ok: false; errors: FormError[] } {
  const errors: FormError[] = [];
  const sets: WorkSet[] = [];
  if (!isValidDay(form.date)) errors.push({ index: -1, field: 'date', message: sv.validation.date });
  form.rows.forEach((row, index) => {
    const weight = parseWeight(row.weight);
    const reps = parseReps(row.reps);
    if (!weight.ok) errors.push({ index, field: 'weight', message: sv.validation.setPrefix(index + 1, weight.message) });
    if (!reps.ok) errors.push({ index, field: 'reps', message: sv.validation.setPrefix(index + 1, reps.message) });
    if (weight.ok && reps.ok) sets.push(weight.value === undefined ? { reps: reps.value } : { reps: reps.value, weightKg: weight.value });
  });
  if (!form.rows.length) errors.push({ index: 0, field: 'reps', message: sv.validation.setPrefix(1, sv.validation.repsEmpty) });
  if (form.rows.length > MAX_SETS) errors.push({ index: MAX_SETS, field: 'reps', message: sv.validation.tooManySets });
  return errors.length ? { ok: false, errors } : { ok: true, date: form.date, sets };
}
