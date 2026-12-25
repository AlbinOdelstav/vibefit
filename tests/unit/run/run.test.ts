import Dexie from 'dexie';
import { beforeEach, describe, expect, it } from 'vitest';
import { db, VibeFitDB } from '../../../src/lib/db/schema';
import { deleteRun, listRuns, saveRun } from '../../../src/lib/db/runs';
import { formatDuration, formatPace } from '../../../src/lib/i18n/sv';
import { parseDistance, parseDuration } from '../../../src/lib/run/validate';
import { freezeClock, resetDb } from '../helpers';

beforeEach(async () => {
  await resetDb();
  freezeClock();
});

describe('input', () => {
  it.each([['5', 5000], ['5,25', 5250], ['5.25', 5250], ['0,01', 10], ['1000', 1_000_000], ['16,09', 16_090]])('distance %s', (raw, value) =>
    expect(parseDistance(raw)).toEqual({ ok: true, value }),
  );
  it.each(['', '0', 'fem', '5,255', '-5', '1000,01'])('rejects distance "%s"', (raw) => expect(parseDistance(raw).ok).toBe(false));

  it.each([[['', '28', '53'], 1733], [['1', '2', '5'], 3725], [['', '90', ''], 5400], [['', '', '9'], 9]])('time %j', ([hours, minutes, seconds], value) =>
    expect(parseDuration({ hours, minutes, seconds })).toEqual({ ok: true, value }),
  );
  it.each([[['', '', '']], [['0', '0', '0']], [['', '5', '60']], [['', '5,5', '']]])('rejects time %j', ([hours, minutes, seconds]) =>
    expect(parseDuration({ hours, minutes, seconds }).ok).toBe(false),
  );
});

it('formats time and pace', () => {
  expect([9, 1925, 3600, 3725].map(formatDuration)).toEqual(['0:09', '32:05', '1:00:00', '1:02:05']);
  expect(formatPace(5000, 1500)).toBe('5:00 min/km');
  // rounds to whole seconds before splitting, so never "5:60"
  expect(formatPace(3000, 1079)).toBe('6:00 min/km');
});

describe('runs', () => {
  const run = { date: '2026-12-20', distanceM: 5000, durationS: 1500 };
  it('lists newest first, edits in place and never recreates a removed run', async () => {
    const a = await saveRun(run);
    const b = await saveRun({ ...run, date: '2026-12-21' });
    expect((await listRuns()).map((r) => r.id)).toEqual([b.id, a.id]);
    expect(await saveRun({ ...run, id: a.id, durationS: 1400 })).toEqual({ ...a, durationS: 1400 });
    await deleteRun(a.id);
    await expect(saveRun({ ...run, id: a.id })).rejects.toThrow('run not found');
    expect(await db.runs.count()).toBe(1);
  });
  it('refuses invalid data', async () => {
    for (const bad of [{ date: '2026-02-30' }, { distanceM: 0 }, { durationS: 0 }, { distanceM: 1.5 }]) await expect(saveRun({ ...run, ...bad })).rejects.toThrow('invalid run');
  });
});

it('upgrades a version 1 database without losing anything', async () => {
  const old = new Dexie('upgrade-test');
  old.version(1).stores({ exercises: 'id, &nameKey', entries: 'id, exerciseId, [exerciseId+date]', settings: 'id' });
  await old.table('exercises').add({ id: 'a', name: 'A', nameKey: 'a' });
  await old.table('entries').add({ id: 'e', exerciseId: 'a', date: '2026-12-20', sets: [{ reps: 5 }] });
  old.close();
  const upgraded = new VibeFitDB('upgrade-test');
  expect(await upgraded.exercises.count()).toBe(1);
  expect(await upgraded.entries.where('exerciseId').equals('a').count()).toBe(1);
  expect(await upgraded.runs.count()).toBe(0);
  await upgraded.delete();
});
