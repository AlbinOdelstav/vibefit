import { db } from '../db/schema';
import { BACKUP_FORMAT, BACKUP_VERSION, type Backup } from './format';

declare const __APP_VERSION__: string;

export async function buildBackup(now: Date): Promise<Backup> {
  // One transaction, so all tables are from the same moment.
  const [exercises, entries, runs] = await db.transaction('r', db.exercises, db.entries, db.runs, () =>
    Promise.all([db.exercises.toArray(), db.entries.toArray(), db.runs.toArray()]),
  );
  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: now.toISOString(),
    appVersion: typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : 'dev',
    counts: { exercises: exercises.length, entries: entries.length, runs: runs.length },
    data: { exercises, entries, runs },
  };
}

/** Local date and time in the name: vibefit-backup-YYYY-MM-DD-HHmm.json */
export function backupFileName(now: Date, prefix = 'vibefit-backup'): string {
  const p = (n: number): string => String(n).padStart(2, '0');
  return `${prefix}-${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}-${p(now.getHours())}${p(now.getMinutes())}.json`;
}
