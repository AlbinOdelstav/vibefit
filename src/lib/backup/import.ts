import { db } from '../db/schema';
import type { Backup } from './format';

/** Replaces all training data in ONE read-write transaction: on any error everything stays as it was. */
export async function replaceAll(backup: Backup): Promise<void> {
  const { exercises, entries } = backup.data;
  await db.transaction('rw', db.exercises, db.entries, async () => {
    await db.exercises.clear();
    await db.entries.clear();
    await db.exercises.bulkAdd(exercises);
    await db.entries.bulkAdd(entries);
  });
}
