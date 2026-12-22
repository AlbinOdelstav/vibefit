import { afterEach, describe, expect, it, vi } from 'vitest';
import { flushSync, mount, unmount } from 'svelte';
import App from '../../../src/App.svelte';
import { router } from '../../../src/router.svelte';
import { addExercise } from '../../../src/lib/db/exercises';
import { previousEntry, saveEntry } from '../../../src/lib/db/entries';
import { freezeClock, resetDb } from '../helpers';

// The real queries, wrapped so that one answer can be held back.
vi.mock('../../../src/lib/db/entries', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/lib/db/entries')>();
  return { ...actual, previousEntry: vi.fn(actual.previousEntry) };
});

let app: ReturnType<typeof mount> | undefined;
afterEach(async () => {
  if (app) await unmount(app);
});

const settle = async (): Promise<void> => {
  await new Promise((r) => setTimeout(r, 40));
  flushSync();
};

describe('previous session reference', () => {
  it('ignores an answer for a date that is no longer chosen', async () => {
    await resetDb();
    localStorage.clear();
    freezeClock();
    const r = await addExercise('Rodd');
    if (!r.ok) throw new Error(r.reason);
    const exerciseId = r.exercise.id;
    await saveEntry({ exerciseId, date: '2026-12-01', sets: [{ reps: 1 }] });
    const later = await saveEntry({ exerciseId, date: '2026-12-10', sets: [{ reps: 2 }] });

    history.replaceState({ d: 0 }, '', `#/ovning/${exerciseId}/logga`);
    router.sync();
    app = mount(App, { target: document.body });
    await settle();

    let release!: () => void;
    vi.mocked(previousEntry).mockImplementationOnce(() => new Promise((resolve) => (release = () => resolve(later))));
    const date = document.querySelector<HTMLInputElement>('input[type="date"]')!;
    const choose = async (day: string): Promise<void> => {
      date.value = day;
      date.dispatchEvent(new Event('input', { bubbles: true }));
      await settle();
    };
    await choose('2026-12-15');
    await choose('2026-12-05');
    release();
    await settle();
    expect(document.body.textContent).toContain('Förra passet · 1 dec');
    expect(document.body.textContent).not.toContain('10 dec');
  });
});
