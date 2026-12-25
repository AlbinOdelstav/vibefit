import { clearDraft, listDrafts, loadDraft, saveDraft } from '../platform/draft';
import { RUN_FIELDS, type RunForm } from './validate';

export const NEW_RUN_KEY = 'runda:ny';
const EDIT_PREFIX = 'runda-andra:';
export const editRunKey = (id: string): string => EDIT_PREFIX + id;

export interface StoredRunDraft {
  /** absent for a run that has not been saved yet */
  runId?: string;
  form: RunForm;
}

/** localStorage is outside our control: take nothing from it without checking the shape. */
function asForm(value: unknown): RunForm | undefined {
  const d = value as Partial<RunForm> | null | undefined;
  if (typeof d !== 'object' || d === null || !RUN_FIELDS.every((f) => typeof d[f] === 'string')) return undefined;
  return Object.fromEntries(RUN_FIELDS.map((f) => [f, d[f]])) as unknown as RunForm;
}

export const readRunDraft = (key: string): RunForm | undefined => asForm(loadDraft(key));
export const writeRunDraft = (key: string, form: RunForm): void => saveDraft(key, form);

export const isRunDirty = (baseline: RunForm, form: RunForm): boolean => RUN_FIELDS.some((f) => baseline[f].trim() !== form[f].trim());

const runKeys = (): string[] =>
  listDrafts()
    .map((d) => d.key)
    .filter((k) => k === NEW_RUN_KEY || k.startsWith(EDIT_PREFIX));

export const hasRunDrafts = (): boolean => runKeys().length > 0;

export function clearRunDrafts(): void {
  for (const key of runKeys()) clearDraft(key);
}

/** Removes broken drafts and those of deleted runs; returns one to resume, a new run first. */
export function pruneRunDrafts(runIds: Set<string>): StoredRunDraft | undefined {
  const kept: StoredRunDraft[] = [];
  for (const key of runKeys()) {
    const form = readRunDraft(key);
    const runId = key === NEW_RUN_KEY ? undefined : key.slice(EDIT_PREFIX.length);
    if (form && (runId === undefined || runIds.has(runId))) kept.push({ runId, form });
    else clearDraft(key);
  }
  return kept.find((d) => d.runId === undefined) ?? kept[0];
}
