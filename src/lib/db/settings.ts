import { db, type Settings } from './schema';

export async function getSettings(): Promise<Settings> {
  const s = await db.settings.get('singleton');
  return { ...s, id: 'singleton', schemaVersion: 1 };
}

export async function updateSettings(patch: Partial<Omit<Settings, 'id' | 'schemaVersion'>>): Promise<Settings> {
  const next = { ...(await getSettings()), ...patch };
  await db.settings.put(next);
  return next;
}
