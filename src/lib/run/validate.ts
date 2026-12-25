import { sv } from '../i18n/sv';
import { isValidDay, type Parsed } from '../log/validate';

export const MAX_DISTANCE_M = 1_000_000;
/** The most the form can express: 99 h, 999 min, 59 s. */
export const MAX_DURATION_S = 99 * 3600 + 999 * 60 + 59;

/** The form as typed. */
export interface RunForm {
  date: string;
  /** km */
  distance: string;
  hours: string;
  minutes: string;
  seconds: string;
}
export const RUN_FIELDS = ['date', 'distance', 'hours', 'minutes', 'seconds'] as const satisfies (keyof RunForm)[];

export type RunErrors = Partial<Record<'date' | 'distance' | 'time', string>>;

/** Kilometres with at most two decimals, as whole metres. Accepts "5,25" and "5.25". */
export function parseDistance(raw: string): Parsed<number> {
  const t = raw.trim();
  if (!t) return { ok: false, message: sv.validation.distanceEmpty };
  if (!/^\d+([.,]\d+)?$/.test(t)) return { ok: false, message: sv.validation.distanceNumber };
  if (/[.,]\d{3,}$/.test(t)) return { ok: false, message: sv.validation.distanceDecimals };
  const metres = Math.round(Number(t.replace(',', '.')) * 1000);
  if (!isValidDistance(metres)) return { ok: false, message: sv.validation.distanceRange };
  return { ok: true, value: metres };
}

/** Empty parts count as 0. Minutes may exceed 59, so 90 minutes can be typed as such. */
export function parseDuration({ hours, minutes, seconds }: Pick<RunForm, 'hours' | 'minutes' | 'seconds'>): Parsed<number> {
  const parts = [hours, minutes, seconds].map((p) => p.trim());
  if (!parts.every((p) => /^\d{0,3}$/.test(p))) return { ok: false, message: sv.validation.timeNumber };
  const [h, m, s] = parts.map(Number);
  if (s > 59) return { ok: false, message: sv.validation.timeSeconds };
  const total = h * 3600 + m * 60 + s;
  if (!isValidDuration(total)) return { ok: false, message: total ? sv.validation.timeNumber : sv.validation.timeEmpty };
  return { ok: true, value: total };
}

export const isValidDistance = (m: number): boolean => Number.isInteger(m) && m > 0 && m <= MAX_DISTANCE_M;
export const isValidDuration = (s: number): boolean => Number.isInteger(s) && s > 0 && s <= MAX_DURATION_S;

export function validateRun(form: RunForm): { ok: true; date: string; distanceM: number; durationS: number } | { ok: false; errors: RunErrors } {
  const distance = parseDistance(form.distance);
  const duration = parseDuration(form);
  const validDay = isValidDay(form.date);
  if (validDay && distance.ok && duration.ok) return { ok: true, date: form.date, distanceM: distance.value, durationS: duration.value };
  const errors: RunErrors = {};
  if (!validDay) errors.date = sv.validation.date;
  if (!distance.ok) errors.distance = distance.message;
  if (!duration.ok) errors.time = duration.message;
  return { ok: false, errors };
}
