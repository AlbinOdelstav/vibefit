import { buildBackup, backupFileName } from './export';
import { shareJsonFile, type ShareResult } from '../platform/files';
import { updateSettings } from '../db/settings';

/** Builds the backup file, shares it and records `lastBackupAt` when the share completed. */
export async function exportBackup(now: Date, prefix = 'vibefit-backup', record = true): Promise<ShareResult> {
  const backup = await buildBackup(now);
  const result = await shareJsonFile(backupFileName(now, prefix), JSON.stringify(backup));
  if (result === 'shared' && record) await updateSettings({ lastBackupAt: now.toISOString() });
  return result;
}
