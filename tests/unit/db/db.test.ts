import { beforeEach, describe, expect, it } from 'vitest';
import { db, type Exercise } from '../../../src/lib/db/schema';
import { addExercise, deleteExercise, sortByName, updateExercise } from '../../../src/lib/db/exercises';
import { deleteEntry, listEntries, previousEntry, saveEntry } from '../../../src/lib/db/entries';
import { freezeClock, resetDb } from '../helpers';

async function exercise(name: string): Promise<Exercise> {
  const r = await addExercise(name);
  if (!r.ok) throw new Error(r.reason);
  return r.exercise;
}

beforeEach(async () => {
  await resetDb();
  freezeClock();
});

describe('exercises', () => {
  it('cleans names and rejects empty, long and duplicate ones', async () => {
    expect((await exercise('  Bänk   press ')).name).toBe('Bänk press');
    expect(await addExercise('   ')).toEqual({ ok: false, reason: 'empty' });
    expect(await addExercise('a'.repeat(61))).toEqual({ ok: false, reason: 'tooLong' });
    expect((await addExercise('a'.repeat(60))).ok).toBe(true);
    expect(await addExercise('BÄNK PRESS')).toEqual({ ok: false, reason: 'duplicate' });
    // decomposed "ä" is the same name
    expect(await addExercise('Ba\u0308nk press')).toEqual({ ok: false, reason: 'duplicate' });
    expect(await db.exercises.count()).toBe(2);
  });
  it('does not create two from a double submit', async () => {
    const r = await Promise.all([addExercise('Knäböj'), addExercise('Knäböj')]);
    expect(r.filter((x) => x.ok)).toHaveLength(1);
    expect(await db.exercises.count()).toBe(1);
  });
  it('renames, including only the case, and keeps the history', async () => {
    const a = await exercise('marklyft');
    await exercise('Rodd');
    await saveEntry({ exerciseId: a.id, date: '2026-12-22', sets: [{ reps: 5 }] });
    expect((await updateExercise(a.id, 'Marklyft')).ok).toBe(true);
    expect(await updateExercise(a.id, ' rodd ')).toEqual({ ok: false, reason: 'duplicate' });
    expect((await db.exercises.get(a.id))?.name).toBe('Marklyft');
    expect(await listEntries(a.id)).toHaveLength(1);
  });
  it('keeps chosen muscles through a rename, and stores none unless chosen', async () => {
    const a = await exercise('Bänkpress');
    expect('muscles' in a).toBe(false);
    await updateExercise(a.id, 'Bänkpress', ['triceps', 'chest', 'chest']);
    await updateExercise(a.id, 'Bänk');
    expect(await db.exercises.get(a.id)).toMatchObject({ name: 'Bänk', muscles: ['chest', 'triceps'] });
  });
  it('deletes the entries with the exercise, and no others', async () => {
    const a = await exercise('A');
    const b = await exercise('B');
    for (const id of [a.id, a.id, b.id]) await saveEntry({ exerciseId: id, date: '2026-12-22', sets: [{ reps: 5 }] });
    await deleteExercise(a.id);
    expect((await db.entries.toArray()).map((e) => e.exerciseId)).toEqual([b.id]);
    expect(await db.exercises.count()).toBe(1);
  });
  it('sorts with Swedish collation', () => {
    const names = ['Örn', 'Ärt', 'Åsna', 'Zon', 'apa'].map((name) => ({ name }) as Exercise);
    expect(sortByName(names).map((e) => e.name)).toEqual(['apa', 'Zon', 'Åsna', 'Ärt', 'Örn']);
  });
});

describe('entries', () => {
  const at = (minute: number): void => freezeClock(new Date(2026, 11, 22, 10, minute));

  it('lists by date then creation, newest first', async () => {
    const { id } = await exercise('A');
    at(1);
    const old = await saveEntry({ exerciseId: id, date: '2026-12-22', sets: [{ reps: 1 }] });
    at(2);
    const newer = await saveEntry({ exerciseId: id, date: '2026-12-22', sets: [{ reps: 2 }] });
    at(3);
    const backdated = await saveEntry({ exerciseId: id, date: '2026-12-01', sets: [{ reps: 3 }] });
    expect((await listEntries(id)).map((e) => e.id)).toEqual([newer.id, old.id, backdated.id]);
    expect((await previousEntry(id, '2026-12-22'))?.id).toBe(newer.id);
    expect((await previousEntry(id, '2026-12-22', newer.id))?.id).toBe(old.id);
    expect((await previousEntry(id, '2026-12-22', old.id))?.id).toBe(backdated.id);
    expect((await previousEntry(id, '2026-12-21'))?.id).toBe(backdated.id);
    expect(await previousEntry(id, '2026-11-30')).toBeUndefined();
  });
  it('does not call a later entry of the same day previous to the edited one', async () => {
    const { id } = await exercise('A');
    at(1);
    const earlierDay = await saveEntry({ exerciseId: id, date: '2026-12-21', sets: [{ reps: 1 }] });
    at(2);
    const first = await saveEntry({ exerciseId: id, date: '2026-12-22', sets: [{ reps: 2 }] });
    at(3);
    const second = await saveEntry({ exerciseId: id, date: '2026-12-22', sets: [{ reps: 3 }] });
    expect((await previousEntry(id, '2026-12-22', first.id))?.id).toBe(earlierDay.id);
    expect((await previousEntry(id, '2026-12-22', second.id))?.id).toBe(first.id);
    // the edited date moved back: entries of that day created after it are still not previous
    expect((await previousEntry(id, '2026-12-21', first.id))?.id).toBe(earlierDay.id);
    expect(await previousEntry(id, '2026-12-21', earlierDay.id)).toBeUndefined();
  });
  it('edits in place and keeps createdAt', async () => {
    const { id } = await exercise('A');
    at(1);
    const e = await saveEntry({ exerciseId: id, date: '2026-12-22', sets: [{ reps: 1, weightKg: 10 }] });
    at(2);
    const edited = await saveEntry({ id: e.id, exerciseId: id, date: '2026-12-20', sets: [{ reps: 9 }] });
    expect(edited).toMatchObject({ id: e.id, createdAt: e.createdAt, date: '2026-12-20' });
    expect(edited.updatedAt).not.toBe(e.updatedAt);
    expect(await db.entries.toArray()).toEqual([edited]);
  });
  it('never recreates a removed entry or writes for a removed exercise', async () => {
    const { id } = await exercise('A');
    const e = await saveEntry({ exerciseId: id, date: '2026-12-22', sets: [{ reps: 1 }] });
    await deleteEntry(e.id);
    await expect(saveEntry({ id: e.id, exerciseId: id, date: '2026-12-22', sets: [{ reps: 1 }] })).rejects.toThrow('entry not found');
    await deleteExercise(id);
    await expect(saveEntry({ exerciseId: id, date: '2026-12-22', sets: [{ reps: 1 }] })).rejects.toThrow('exercise not found');
    expect(await db.entries.count()).toBe(0);
  });
  it('refuses invalid data', async () => {
    const { id } = await exercise('A');
    await expect(saveEntry({ exerciseId: id, date: '2026-02-30', sets: [{ reps: 1 }] })).rejects.toThrow();
    await expect(saveEntry({ exerciseId: id, date: '2026-12-22', sets: [] })).rejects.toThrow();
    await expect(saveEntry({ exerciseId: id, date: '2026-12-22', sets: [{ reps: 0 }] })).rejects.toThrow();
    expect(await db.entries.count()).toBe(0);
  });
});
