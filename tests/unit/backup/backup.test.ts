import { beforeEach, describe, expect, it, vi } from 'vitest';
import { db } from '../../../src/lib/db/schema';
import { addExercise } from '../../../src/lib/db/exercises';
import { saveEntry } from '../../../src/lib/db/entries';
import { saveRun } from '../../../src/lib/db/runs';
import { getSettings } from '../../../src/lib/db/settings';
import { buildBackup } from '../../../src/lib/backup/export';
import { parseBackup, type Backup } from '../../../src/lib/backup/format';
import { replaceAll } from '../../../src/lib/backup/import';
import { exportBackup } from '../../../src/lib/backup/exportAction';
import { shareJsonFile } from '../../../src/lib/platform/files';
import { freezeClock, resetDb } from '../helpers';

vi.mock('../../../src/lib/platform/files', () => ({ shareJsonFile: vi.fn(), pickTextFile: vi.fn() }));

const NOW = new Date(2026, 11, 22, 18, 0);

async function seed(): Promise<void> {
  const a = await addExercise('Bänkpress', ['chest']);
  const b = await addExercise('Armhävningar');
  if (!a.ok || !b.ok) throw new Error('seed');
  await saveEntry({ exerciseId: a.exercise.id, date: '2026-12-20', sets: [{ reps: 8, weightKg: 52.5 }, { reps: 6, weightKg: 55 }] });
  await saveEntry({ exerciseId: b.exercise.id, date: '2026-12-21', sets: [{ reps: 20 }] });
  await saveRun({ date: '2026-12-21', distanceM: 5250, durationS: 1733 });
}
const dump = async () => ({ exercises: await db.exercises.toArray(), entries: await db.entries.toArray(), runs: await db.runs.toArray() });

beforeEach(async () => {
  await resetDb();
  freezeClock(NOW);
  vi.mocked(shareJsonFile).mockReset();
});

describe('backup', () => {
  it('round-trips identically into an empty database', async () => {
    await seed();
    const before = await dump();
    const text = JSON.stringify(await buildBackup(NOW));
    await resetDb();
    const res = parseBackup(text);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    await replaceAll(res.backup);
    expect(await dump()).toStrictEqual(before);
  });

  it('reads a version 1 file, from before runs existed', async () => {
    await seed();
    const { runs: _, ...v1 } = await dump();
    const backup = await buildBackup(NOW);
    const res = parseBackup(JSON.stringify({ ...backup, version: 1, counts: { exercises: 2, entries: 2 }, data: v1 }));
    expect(res).toEqual({ ok: true, backup: { ...backup, counts: { exercises: 2, entries: 2, runs: 0 }, data: { ...v1, runs: [] } } });
  });

  it('reads a version 2 file, from before muscles could be chosen', async () => {
    await seed();
    const backup = await buildBackup(NOW);
    delete backup.data.exercises.find((e) => e.muscles)!.muscles;
    expect(parseBackup(JSON.stringify({ ...backup, version: 2 }))).toEqual({ ok: true, backup });
  });

  it('replaces what was there instead of merging', async () => {
    await seed();
    const backup = await buildBackup(NOW);
    await addExercise('Ny');
    await replaceAll(backup);
    expect((await db.exercises.toArray()).map((e) => e.name).sort()).toEqual(['Armhävningar', 'Bänkpress']);
  });

  const invalid: [string, (b: any) => void, string?][] = [
    ['another format', (b) => (b.format = 'annan-backup'), 'notBackup'],
    ['a newer version', (b) => (b.version = 4), 'newer'],
    ['wrong counts', (b) => (b.counts.entries += 1)],
    ['an unknown key', (b) => (b.data.exercises[0].extra = 1)],
    ['an unknown muscle', (b) => (b.data.exercises[0].muscles = ['svans'])],
    ['a duplicate muscle', (b) => (b.data.exercises[0].muscles = ['chest', 'chest'])],
    ['a duplicate exercise id', (b) => (b.data.exercises[1].id = b.data.exercises[0].id)],
    ['a duplicate entry id', (b) => (b.data.entries[1].id = b.data.entries[0].id)],
    ['a duplicate name', (b) => Object.assign(b.data.exercises[1], { name: b.data.exercises[0].name, nameKey: b.data.exercises[0].nameKey })],
    ['a nameKey that does not match', (b) => (b.data.exercises[0].nameKey = 'annat')],
    ['a name over 60 characters', (b) => Object.assign(b.data.exercises[0], { name: 'a'.repeat(61), nameKey: 'a'.repeat(61) })],
    ['an untrimmed name', (b) => (b.data.exercises[0].name += ' ')],
    ['an impossible date', (b) => (b.data.entries[0].date = '2026-02-30')],
    ['no sets', (b) => (b.data.entries[0].sets = [])],
    ['zero reps', (b) => (b.data.entries[0].sets[0].reps = 0)],
    ['too many reps', (b) => (b.data.entries[0].sets[0].reps = 1000)],
    ['reps as text', (b) => (b.data.entries[0].sets[0].reps = '8')],
    ['a negative weight', (b) => (b.data.entries[0].sets[0].weightKg = -1)],
    ['a weight over 1000', (b) => (b.data.entries[0].sets[0].weightKg = 1000.5)],
    ['a dangling reference', (b) => (b.data.entries[0].exerciseId = 'nope')],
    ['a bad timestamp', (b) => (b.data.entries[0].createdAt = 'i går')],
    ['a missing table', (b) => delete b.data.entries],
    ['missing runs', (b) => delete b.data.runs],
    ['a run without distance', (b) => (b.data.runs[0].distanceM = 0)],
    ['a run with a broken time', (b) => (b.data.runs[0].durationS = 1.5)],
    ['a duplicate run id', (b) => (b.data.runs.push(b.data.runs[0]), b.counts.runs++)],
  ];

  it.each(invalid)('rejects %s without touching the data', async (_name, breakIt, reason = 'corrupt') => {
    await seed();
    const before = await dump();
    const copy = JSON.parse(JSON.stringify(await buildBackup(NOW))) as Backup;
    breakIt(copy);
    expect(parseBackup(JSON.stringify(copy))).toEqual({ ok: false, reason });
    expect(await dump()).toStrictEqual(before);
  });

  it('rejects files that are not JSON or not an object', () => {
    expect(parseBackup('{')).toEqual({ ok: false, reason: 'corrupt' });
    expect(parseBackup('null')).toEqual({ ok: false, reason: 'notBackup' });
    expect(parseBackup('[]')).toEqual({ ok: false, reason: 'notBackup' });
  });

  it('rolls back completely when writing fails half way', async () => {
    await seed();
    const before = await dump();
    const backup = await buildBackup(NOW);
    // Valid exercises are written first; the duplicate entry then fails the whole transaction.
    const broken: Backup = { ...backup, data: { exercises: [backup.data.exercises[0]], entries: [backup.data.entries[0], backup.data.entries[0]], runs: [] } };
    await expect(replaceAll(broken)).rejects.toThrow();
    expect(await dump()).toStrictEqual(before);
  });

  it('records lastBackupAt only when the file was shared, and does not export it', async () => {
    await seed();
    vi.mocked(shareJsonFile).mockResolvedValueOnce('cancelled');
    expect(await exportBackup(NOW)).toBe('cancelled');
    expect((await getSettings()).lastBackupAt).toBeUndefined();
    vi.mocked(shareJsonFile).mockResolvedValueOnce('shared');
    await exportBackup(NOW);
    expect((await getSettings()).lastBackupAt).toBe(NOW.toISOString());
    const [name, content] = vi.mocked(shareJsonFile).mock.calls[1];
    expect(name).toBe('vibefit-backup-2026-12-22-1800.json');
    expect(content).not.toContain('lastBackupAt');
  });
});
