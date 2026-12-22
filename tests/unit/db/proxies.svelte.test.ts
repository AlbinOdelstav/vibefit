import { beforeEach, describe, expect, it } from 'vitest';
import { db, type WorkSet } from '../../../src/lib/db/schema';
import { addExercise } from '../../../src/lib/db/exercises';
import { saveEntry } from '../../../src/lib/db/entries';
import { resetDb } from '../helpers';

beforeEach(resetDb);

describe('$state values', () => {
  it('can be stored, both through saveEntry and directly', async () => {
    const r = await addExercise('A');
    if (!r.ok) throw new Error(r.reason);
    const sets = $state<WorkSet[]>([{ reps: 5, weightKg: 20 }]);
    const e = await saveEntry({ exerciseId: r.exercise.id, date: '2026-12-22', sets });
    const proxy = $state({ ...e, id: 'copy', sets });
    await db.entries.add(proxy);
    expect((await db.entries.get('copy'))?.sets).toEqual([{ reps: 5, weightKg: 20 }]);
  });
});
