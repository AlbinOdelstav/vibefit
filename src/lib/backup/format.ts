import * as v from 'valibot';
import type { Entry, Exercise, Run } from '../db/schema';
import { cleanName, NAME_MAX, nameKeyOf } from '../db/exercises';
import { MUSCLES } from '../muscles/muscles';
import { isValidDay, isValidSet, MAX_SETS } from '../log/validate';
import { isValidDistance, isValidDuration } from '../run/validate';

export const BACKUP_FORMAT = 'vibefit-backup';
/** 2 added runs, 3 added the muscles of an exercise; older files can still be imported. */
export const BACKUP_VERSION = 3;

// Size caps keep a hostile or broken file from exhausting memory; they are far above realistic use.
const id = v.pipe(v.string(), v.minLength(1), v.maxLength(200));
const nonNeg = v.pipe(v.number(), v.integer(), v.minValue(0));
/** Real ISO 8601 timestamp that Date can parse; normalised to toISOString() on import. */
const iso = v.pipe(
  v.string(),
  v.isoTimestamp(),
  v.check((t) => Number.isFinite(Date.parse(t))),
  v.transform((t) => new Date(t).toISOString()),
);

const exerciseSchema = v.pipe(
  v.strictObject({
    id,
    name: v.pipe(v.string(), v.minLength(1), v.maxLength(NAME_MAX)),
    nameKey: v.string(),
    muscles: v.optional(v.pipe(v.array(v.picklist(MUSCLES)), v.check((m) => unique(m)))),
    createdAt: iso,
    updatedAt: iso,
  }),
  v.check((e) => e.name === cleanName(e.name) && e.nameKey === nameKeyOf(e.name)),
);

const setSchema = v.pipe(v.strictObject({ reps: v.number(), weightKg: v.optional(v.number()) }), v.check(isValidSet));

const entrySchema = v.strictObject({
  id,
  exerciseId: id,
  date: v.pipe(v.string(), v.check(isValidDay)),
  sets: v.pipe(v.array(setSchema), v.minLength(1), v.maxLength(MAX_SETS)),
  createdAt: iso,
  updatedAt: iso,
});

const runSchema = v.strictObject({
  id,
  date: v.pipe(v.string(), v.check(isValidDay)),
  distanceM: v.pipe(v.number(), v.check(isValidDistance)),
  durationS: v.pipe(v.number(), v.check(isValidDuration)),
  createdAt: iso,
  updatedAt: iso,
});

const head = { format: v.literal(BACKUP_FORMAT), exportedAt: iso, appVersion: v.pipe(v.string(), v.maxLength(100)) };
const counts = { exercises: nonNeg, entries: nonNeg };
const data = {
  exercises: v.pipe(v.array(exerciseSchema), v.maxLength(10_000)),
  entries: v.pipe(v.array(entrySchema), v.maxLength(200_000)),
};

const withRuns = {
  ...head,
  counts: v.strictObject({ ...counts, runs: nonNeg }),
  data: v.strictObject({ ...data, runs: v.pipe(v.array(runSchema), v.maxLength(200_000)) }),
};
const backupSchema = v.strictObject({ ...withRuns, version: v.literal(BACKUP_VERSION) });

/** Files from before muscles could be chosen: the same, without any choices. */
const backupV2Schema = v.pipe(
  v.strictObject({ ...withRuns, version: v.literal(2) }),
  v.transform((b) => ({ ...b, version: BACKUP_VERSION })),
);

/** Files from before running existed, read as a current backup without runs. */
const backupV1Schema = v.pipe(
  v.strictObject({ ...head, version: v.literal(1), counts: v.strictObject(counts), data: v.strictObject(data) }),
  v.transform((b) => ({ ...b, version: BACKUP_VERSION, counts: { ...b.counts, runs: 0 }, data: { ...b.data, runs: [] } })),
);

export interface Backup {
  format: typeof BACKUP_FORMAT;
  version: typeof BACKUP_VERSION;
  exportedAt: string;
  appVersion: string;
  counts: { exercises: number; entries: number; runs: number };
  data: { exercises: Exercise[]; entries: Entry[]; runs: Run[] };
}

export type BackupParseResult = { ok: true; backup: Backup } | { ok: false; reason: 'notBackup' | 'corrupt' | 'newer' };

/** Strict validation of an imported file. Nothing touches the database here. */
export function parseBackup(text: string): BackupParseResult {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, reason: 'corrupt' };
  }
  if (typeof raw !== 'object' || raw === null || (raw as { format?: unknown }).format !== BACKUP_FORMAT) {
    return { ok: false, reason: 'notBackup' };
  }
  const version = (raw as { version?: unknown }).version;
  if (typeof version === 'number' && version > BACKUP_VERSION) return { ok: false, reason: 'newer' };
  const res = v.safeParse(version === 1 ? backupV1Schema : version === 2 ? backupV2Schema : backupSchema, raw);
  if (!res.success || !consistent(res.output as Backup)) return { ok: false, reason: 'corrupt' };
  return { ok: true, backup: res.output as Backup };
}

function unique(items: string[]): boolean {
  return new Set(items).size === items.length;
}

function consistent(b: Backup): boolean {
  const { exercises, entries, runs } = b.data;
  if (b.counts.exercises !== exercises.length || b.counts.entries !== entries.length || b.counts.runs !== runs.length) return false;
  const ids = exercises.map((e) => e.id);
  if (!unique(ids) || !unique(exercises.map((e) => e.nameKey)) || !unique(entries.map((e) => e.id)) || !unique(runs.map((r) => r.id))) return false;
  const known = new Set(ids);
  return entries.every((e) => known.has(e.exerciseId));
}
