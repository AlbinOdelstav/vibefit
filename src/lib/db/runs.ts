import { db, newId, type Run } from './schema';
import { newestFirst } from './entries';
import { isValidDay } from '../log/validate';
import { isValidDistance, isValidDuration } from '../run/validate';
import { now } from '../time/clock';

export interface RunInput {
  /** set when editing an existing run */
  id?: string;
  date: string;
  distanceM: number;
  durationS: number;
}

export async function saveRun({ id, date, distanceM, durationS }: RunInput): Promise<Run> {
  if (!isValidDay(date) || !isValidDistance(distanceM) || !isValidDuration(durationS)) throw new Error('invalid run');
  return db.transaction('rw', db.runs, async () => {
    const old = id === undefined ? undefined : await db.runs.get(id);
    // Never recreate a run that has been removed meanwhile.
    if (id !== undefined && !old) throw new Error('run not found');
    const at = now().toISOString();
    const run: Run = { id: old?.id ?? newId(), date, distanceM, durationS, createdAt: old?.createdAt ?? at, updatedAt: at };
    await db.runs.put(run);
    return run;
  });
}

export async function deleteRun(id: string): Promise<void> {
  await db.runs.delete(id);
}

export async function listRuns(): Promise<Run[]> {
  return (await db.runs.toArray()).sort(newestFirst);
}
