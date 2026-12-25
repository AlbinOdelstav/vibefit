import { db } from '../db/schema';
import { clearDraft, listDrafts, loadDraft, saveDraft } from '../platform/draft';
import { clearRunDrafts, hasRunDrafts } from '../run/draft';
import { MAX_SETS, type LogForm, type SetRowData } from './validate';

export interface LogDraft extends LogForm {
  exerciseId: string;
  savedAt: string;
}
export interface StoredDraft extends LogDraft {
  key: string;
}

export const newKey = (exerciseId: string): string => `logg:${exerciseId}`;
export const editKey = (entryId: string): string => `andra:${entryId}`;

/** localStorage is outside our control: take nothing from it without checking the shape. */
function asDraft(value: unknown): LogDraft | undefined {
  const d = value as Partial<LogDraft> | null | undefined;
  if (typeof d !== 'object' || d === null) return undefined;
  const { exerciseId, date, rows, savedAt } = d;
  if (typeof exerciseId !== 'string' || typeof date !== 'string' || typeof savedAt !== 'string') return undefined;
  const isRow = (r: SetRowData): boolean => typeof r === 'object' && r !== null && typeof r.weight === 'string' && typeof r.reps === 'string';
  if (!Array.isArray(rows) || !rows.length || rows.length > MAX_SETS || !rows.every(isRow)) return undefined;
  return { exerciseId, date, savedAt, rows: rows.map((r) => ({ weight: r.weight, reps: r.reps })) };
}

export const readDraft = (key: string): LogDraft | undefined => asDraft(loadDraft(key));
export const writeDraft = (key: string, draft: LogDraft): void => saveDraft(key, draft);

/** Compares the raw strings (trimmed), not parsed values. */
export function isDirty(baseline: LogForm, form: LogForm): boolean {
  return (
    baseline.date !== form.date ||
    baseline.rows.length !== form.rows.length ||
    form.rows.some((r, i) => r.weight.trim() !== baseline.rows[i].weight.trim() || r.reps.trim() !== baseline.rows[i].reps.trim())
  );
}

function logDrafts(): { key: string; draft: LogDraft | undefined }[] {
  return listDrafts()
    .filter(({ key }) => key.startsWith('logg:') || key.startsWith('andra:'))
    .map(({ key, value }) => ({ key, draft: asDraft(value) }));
}

export const hasDrafts = (): boolean => logDrafts().length > 0 || hasRunDrafts();

export function clearAllDrafts(): void {
  clearRunDrafts();
  for (const { key } of logDrafts()) clearDraft(key);
}

export function clearExerciseDrafts(exerciseId: string): void {
  clearDraft(newKey(exerciseId));
  for (const { key, draft } of logDrafts()) if (draft?.exerciseId === exerciseId) clearDraft(key);
}

/** Removes drafts that no longer have anything to belong to; returns the rest, newest first. */
export async function pruneDrafts(): Promise<StoredDraft[]> {
  const kept: StoredDraft[] = [];
  for (const { key, draft } of logDrafts()) {
    let valid = false;
    if (draft && (await db.exercises.get(draft.exerciseId))) {
      if (key === newKey(draft.exerciseId)) valid = true;
      else if (key.startsWith('andra:')) valid = (await db.entries.get(key.slice('andra:'.length)))?.exerciseId === draft.exerciseId;
    }
    if (draft && valid) kept.push({ ...draft, key });
    else clearDraft(key);
  }
  return kept.sort((a, b) => b.savedAt.localeCompare(a.savedAt));
}
