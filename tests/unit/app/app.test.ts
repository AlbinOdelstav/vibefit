import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushSync, mount, unmount } from 'svelte';
import App from '../../../src/App.svelte';
import { router } from '../../../src/router.svelte';
import { db, type Exercise } from '../../../src/lib/db/schema';
import { addExercise } from '../../../src/lib/db/exercises';
import { saveEntry } from '../../../src/lib/db/entries';
import { saveRun } from '../../../src/lib/db/runs';
import { updateSettings } from '../../../src/lib/db/settings';
import { handleBackPress } from '../../../src/lib/platform/backStack';
import { pickTextFile, shareJsonFile } from '../../../src/lib/platform/files';
import { buildBackup } from '../../../src/lib/backup/export';
import { toasts } from '../../../src/lib/state/toasts.svelte';
import { freezeClock, resetDb } from '../helpers';

// Only the native file layer is mocked.
vi.mock('../../../src/lib/platform/files', () => ({ shareJsonFile: vi.fn(), pickTextFile: vi.fn() }));

let app: ReturnType<typeof mount> | undefined;

async function settle(ms = 40): Promise<void> {
  await new Promise((r) => setTimeout(r, ms));
  flushSync();
}
async function open(hash: string): Promise<void> {
  location.hash = hash;
  router.sync();
  const target = document.createElement('div');
  document.body.append(target);
  app = mount(App, { target });
  await settle();
}
async function close(): Promise<void> {
  if (app) await unmount(app);
  app = undefined;
  document.body.innerHTML = '';
}

const text = (): string => document.body.textContent!.replace(/\s+/g, ' ');
function button(label: string): HTMLButtonElement {
  const all = [...document.querySelectorAll('button')];
  const b = all.find((x) => x.getAttribute('aria-label') === label) ?? all.find((x) => (x.querySelector('.lbl') ?? x).textContent!.trim() === label);
  if (!b) throw new Error(`no button "${label}"`);
  return b;
}
async function click(label: string): Promise<void> {
  button(label).click();
  await settle();
}
function input(label: string): HTMLInputElement {
  const l = [...document.querySelectorAll('label')].find((x) => x.textContent!.trim() === label);
  if (!l) throw new Error(`no field "${label}"`);
  return document.getElementById(l.htmlFor) as HTMLInputElement;
}
async function type(label: string, value: string): Promise<void> {
  const el = input(label);
  el.value = value;
  el.dispatchEvent(new Event('input', { bubbles: true }));
  await settle(0);
}
async function exercise(name = 'Bänkpress'): Promise<Exercise> {
  const r = await addExercise(name);
  if (!r.ok) throw new Error(r.reason);
  return r.exercise;
}
const logDraft = (id: string): string | null => localStorage.getItem(`draft:logg:${id}`);

beforeEach(async () => {
  await resetDb();
  localStorage.clear();
  freezeClock();
  toasts.dismiss();
  history.replaceState({ d: 0 }, '', '#/');
  vi.mocked(pickTextFile).mockReset();
  vi.mocked(shareJsonFile).mockReset();
});
afterEach(close);

describe('exercises', () => {
  it('shows Swedish empty states on first start', async () => {
    await open('#/');
    expect(text()).toContain('Inga övningar än');
    expect(text()).not.toContain('Ny övning');
    await click('Lägg till övning');
    await click('Lägg till');
    expect(text()).toContain('Skriv ett namn på övningen.');
    await type('Namn', '  Knäböj ');
    await click('Lägg till');
    expect(router.current.name).toBe('ovning');
    expect(text()).toContain('Inga pass än');
  });

  it('rejects a duplicate name with a message', async () => {
    await exercise();
    await open('#/');
    await click('Ny övning');
    await type('Namn', 'bänkpress');
    await click('Lägg till');
    expect(text()).toContain('Du har redan en övning som heter ”bänkpress”.');
    expect(await db.exercises.count()).toBe(1);
  });

  it('asks before deleting and says the history goes too', async () => {
    const { id } = await exercise();
    await saveEntry({ exerciseId: id, date: '2026-12-20', sets: [{ reps: 5 }] });
    await open(`#/ovning/${id}`);
    await click('Ändra eller ta bort');
    await click('Ta bort övningen');
    expect(text()).toContain('”Bänkpress” och 1 loggat pass tas bort.');
    await click('Avbryt');
    expect(await db.entries.count()).toBe(1);
    await click('Ändra eller ta bort');
    await click('Ta bort övningen');
    await click('Ta bort');
    expect(await db.exercises.count()).toBe(0);
    expect(await db.entries.count()).toBe(0);
    expect(router.current.name).toBe('ovningar');
  });

  it('shows one entry as a hint and two as a graph, newest first', async () => {
    const { id } = await exercise();
    await saveEntry({ exerciseId: id, date: '2026-12-01', sets: [{ reps: 8, weightKg: 45 }] });
    await open(`#/ovning/${id}`);
    expect(text()).toContain('Logga ett pass till för att se en graf');
    expect(document.querySelector('svg[role="img"]')).toBeNull();
    await close();
    await saveEntry({ exerciseId: id, date: '2026-12-22', sets: [{ reps: 8, weightKg: 50 }, { reps: 6, weightKg: 47.5 }] });
    await saveEntry({ exerciseId: id, date: '2026-12-10', sets: [{ reps: 20 }] });
    await open(`#/ovning/${id}`);
    expect(text()).toContain('Tyngsta set (kg)');
    expect(text()).toContain('1 pass utan vikt visas inte');
    expect(document.querySelector('svg[role="img"] desc')!.textContent).toContain('Först 45 kg, senast 50 kg, högst 50 kg.');
    const cards = [...document.querySelectorAll('a.card')].map((c) => c.textContent!.replace(/\s+/g, ' ').trim());
    expect(cards).toHaveLength(3);
    expect(cards[0]).toContain('I dag');
    expect(cards[0]).toContain('50 kg × 847,5 kg × 6');
    expect(cards[2]).toContain('45 kg × 8');
    expect(cards[0]).toContain('Totalt 2 set · 14 reps · 685 kg');
    expect(cards[1]).toMatch(/Totalt 1 set · 20 reps$/);
    await close();
    await open('#/');
    await click('Senaste passet, Bänkpress');
    expect(text()).toContain('Totalt 2 set · 14 reps · 685 kg');
  });

  it('shows only names until an exercise is opened, and remembers which are open', async () => {
    const { id } = await exercise();
    await exercise('Knäböj');
    await saveEntry({ exerciseId: id, date: '2026-12-22', sets: [{ reps: 8, weightKg: 50 }] });
    const row = (): HTMLButtonElement => button('Senaste passet, Bänkpress');
    const link = (): HTMLAnchorElement => document.querySelector(`a[href="#/ovning/${id}"]`)!;
    await open('#/');
    expect(link().textContent!.trim()).toBe('Bänkpress');
    expect(row().getAttribute('aria-expanded')).toBe('false');
    expect(() => button('Senaste passet, Knäböj')).toThrow();
    await click('Senaste passet, Bänkpress');
    expect(router.current.name).toBe('ovningar');
    expect(row().getAttribute('aria-expanded')).toBe('true');
    expect(link().textContent).toContain('50 kg × 8');
    await close();
    await open('#/');
    expect(link().textContent).toContain('50 kg × 8');
    await click('Senaste passet, Bänkpress');
    expect(row().getAttribute('aria-expanded')).toBe('false');
    await close();
    localStorage.setItem('expanded-exercises', '{not json');
    await open('#/');
    expect(link().textContent!.trim()).toBe('Bänkpress');
  });

  it('switches the graph between weight and reps and remembers the choice', async () => {
    const { id } = await exercise();
    await saveEntry({ exerciseId: id, date: '2026-12-20', sets: [{ reps: 10, weightKg: 50 }, { reps: 10, weightKg: 50 }] });
    await saveEntry({ exerciseId: id, date: '2026-12-21', sets: [{ reps: 12, weightKg: 50 }, { reps: 12, weightKg: 50 }] });
    const desc = (): string => document.querySelector('svg[role="img"] desc')!.textContent!;
    await open(`#/ovning/${id}`);
    expect(desc()).toContain('Först 50 kg, senast 50 kg');
    expect(button('Vikt').getAttribute('aria-pressed')).toBe('true');
    await click('Reps');
    expect(text()).toContain('Totalt antal reps');
    expect(desc()).toContain('Först 20 reps, senast 24 reps');
    await close();
    await open(`#/ovning/${id}`);
    expect(button('Reps').getAttribute('aria-pressed')).toBe('true');
    await click('Vikt');
    expect(text()).toContain('Tyngsta set (kg)');
  });

  it('offers no choice when the exercise has no weights', async () => {
    const { id } = await exercise();
    await saveEntry({ exerciseId: id, date: '2026-12-20', sets: [{ reps: 10 }] });
    await saveEntry({ exerciseId: id, date: '2026-12-21', sets: [{ reps: 12 }] });
    await open(`#/ovning/${id}`);
    expect(text()).toContain('Totalt antal reps');
    expect(() => button('Vikt')).toThrow();
  });
});

describe('logging', () => {
  it('logs 12, 10, 8 with copied and removed rows, and saves once on a double tap', async () => {
    const { id } = await exercise();
    await open(`#/ovning/${id}/logga`);
    expect(input('Datum').value).toBe('2026-12-22');
    expect(text()).toContain('Inget tidigare pass för den här övningen.');
    expect(button('Ta bort set 1').disabled).toBe(true);
    await type('Set 1, vikt i kg', '22,5');
    await type('Set 1, reps', '12');
    await click('Lägg till set · 22,5 kg × 12');
    expect(input('Set 2, reps').value).toBe('12');
    await type('Set 2, reps', '10');
    await click('Lägg till set · 22,5 kg × 10');
    await type('Set 3, vikt i kg', '');
    await type('Set 3, reps', '8');
    await click('Lägg till set · 8 reps');
    await click('Ta bort set 4');
    button('Spara pass').click();
    button('Spara pass').click();
    await settle(80);
    const saved = await db.entries.toArray();
    expect(saved).toHaveLength(1);
    expect(saved[0]).toMatchObject({ date: '2026-12-22', sets: [{ reps: 12, weightKg: 22.5 }, { reps: 10, weightKg: 22.5 }, { reps: 8 }] });
    expect(logDraft(id)).toBeNull();
  });

  it('marks the faulty field, saves nothing and keeps the draft', async () => {
    const { id } = await exercise();
    await open(`#/ovning/${id}/logga`);
    expect(input('Set 1, reps').getAttribute('aria-invalid')).toBeNull();
    await type('Set 1, vikt i kg', '-5');
    await type('Set 1, reps', '5');
    await click('Spara pass');
    const weight = input('Set 1, vikt i kg');
    expect(weight.getAttribute('aria-invalid')).toBe('true');
    expect(document.getElementById(weight.getAttribute('aria-describedby')!)!.textContent).toBe('Set 1: vikten ska vara ett tal, till exempel 22,5.');
    expect(document.activeElement).toBe(weight);
    expect(input('Set 1, reps').getAttribute('aria-invalid')).toBeNull();
    expect(text()).toContain('Passet sparades inte.');
    expect(await db.entries.count()).toBe(0);
    expect(logDraft(id)).toContain('-5');
    await type('Set 1, vikt i kg', '5');
    expect(input('Set 1, vikt i kg').getAttribute('aria-invalid')).toBeNull();
  });

  it('restores an unsaved entry after a remount and offers it on the home screen', async () => {
    const { id } = await exercise();
    await open(`#/ovning/${id}/logga`);
    await type('Set 1, reps', '7');
    await close();
    await open('#/');
    expect(text()).toContain('Du har ett osparat pass.');
    await click('Fortsätt');
    expect(input('Set 1, reps').value).toBe('7');
    expect(text()).toContain('Osparade ändringar har återställts.');
    await type('Set 1, reps', '');
    expect(logDraft(id)).toBeNull();
  });

  it('forgets a draft whose exercise is gone, without bringing it back', async () => {
    const draft = JSON.stringify({ exerciseId: 'gone', date: '2026-12-22', rows: [{ weight: '', reps: '5' }], savedAt: '2026-12-22T10:00:00.000Z' });
    localStorage.setItem('draft:logg:gone', draft);
    localStorage.setItem('draft:andra:nope', draft);
    localStorage.setItem('draft:logg:bad', '{not json');
    await open('#/');
    expect(text()).not.toContain('osparat');
    expect(localStorage.length).toBe(0);
    await close();
    localStorage.setItem('draft:logg:gone', draft);
    await open('#/ovning/gone/logga');
    expect(text()).toContain('Övningen finns inte');
    expect(localStorage.length).toBe(0);
    await close();
    localStorage.setItem('draft:andra:nope', draft);
    await open('#/logg/nope');
    expect(text()).toContain('Passet finns inte');
    expect(localStorage.length).toBe(0);
    expect(await db.entries.count()).toBe(0);
    expect(await db.exercises.count()).toBe(0);
  });

  it('shows the previous session as reference without prefilling it', async () => {
    const { id } = await exercise();
    await saveEntry({ exerciseId: id, date: '2026-12-21', sets: [{ reps: 8, weightKg: 40 }] });
    await open(`#/ovning/${id}/logga`);
    expect(text()).toContain('Förra passet · I går');
    expect(text()).toContain('40 kg × 8');
    expect(input('Set 1, reps').value).toBe('');
    await type('Datum', '2026-12-01');
    await settle();
    expect(text()).toContain('Inget tidigare pass');
  });
});

describe('editing', () => {
  async function seeded() {
    const { id } = await exercise();
    const entry = await saveEntry({ exerciseId: id, date: '2026-12-20', sets: [{ reps: 8, weightKg: 22.5 }] });
    await open(`#/logg/${entry.id}`);
    return { id, entry };
  }

  it('leaving a changed form asks first and changes nothing', async () => {
    const { entry } = await seeded();
    expect(input('Set 1, vikt i kg').value).toBe('22,5');
    await type('Set 1, reps', '9');
    await click('Tillbaka');
    expect(text()).toContain('Kasta ändringarna?');
    await click('Fortsätt redigera');
    expect(input('Set 1, reps').value).toBe('9');
    // Android back opens the same question, and a second press closes it
    expect(handleBackPress()).toBe(true);
    await settle();
    expect(text()).toContain('Kasta ändringarna?');
    handleBackPress();
    await settle();
    expect(text()).not.toContain('Kasta ändringarna?');
    await click('Tillbaka');
    await click('Kasta');
    expect(await db.entries.get(entry.id)).toStrictEqual(entry);
    expect(localStorage.length).toBe(0);
    expect(router.current.name).toBe('ovning');
  });

  it('saves changes to the same entry', async () => {
    const { entry } = await seeded();
    await type('Datum', '2026-12-19');
    await type('Set 1, vikt i kg', '25');
    await click('Spara ändringar');
    const all = await db.entries.toArray();
    expect(all).toHaveLength(1);
    expect(all[0]).toMatchObject({ id: entry.id, date: '2026-12-19', sets: [{ reps: 8, weightKg: 25 }] });
  });

  it('deletes after confirmation', async () => {
    await seeded();
    await click('Ta bort passet');
    expect(text()).toContain('”Bänkpress” 20 dec med 1 set tas bort.');
    await click('Avbryt');
    expect(await db.entries.count()).toBe(1);
    await click('Ta bort passet');
    await click('Ta bort');
    expect(await db.entries.count()).toBe(0);
    expect(localStorage.length).toBe(0);
  });
});

describe('import', () => {
  async function fileWithOneExercise(): Promise<string> {
    await exercise('Från filen');
    const file = JSON.stringify(await buildBackup(new Date(2026, 11, 1)));
    await resetDb();
    return file;
  }

  it('rejects a foreign file and leaves the data alone', async () => {
    await exercise();
    vi.mocked(pickTextFile).mockResolvedValue('{"format":"annat"}');
    await open('#/installningar');
    await click('Importera säkerhetskopia');
    expect(text()).toContain('Filen är inte en VibeFit-säkerhetskopia. Inget ändrades.');
    expect(await db.exercises.count()).toBe(1);
  });

  /** An existing exercise, an unsaved draft, and the confirmation for the file already given. */
  async function startImport(result: 'shared' | 'cancelled' | 'unknown'): Promise<void> {
    vi.mocked(pickTextFile).mockResolvedValue(await fileWithOneExercise());
    await exercise('Gammal');
    localStorage.setItem('draft:logg:x', JSON.stringify({ exerciseId: 'x', date: '2026-12-22', rows: [{ weight: '', reps: '1' }], savedAt: 'a' }));
    vi.mocked(shareJsonFile).mockResolvedValueOnce(result);
    await open('#/installningar');
    await click('Importera säkerhetskopia');
    expect(text()).toContain('Filen innehåller 1 övning, 0 pass och 0 löprundor. Exporterad 1 dec 2026.');
    expect(text()).toContain('Osparade pass försvinner.');
    await click('Ersätt allt');
    await settle(80);
  }
  const names = async (): Promise<string[]> => (await db.exercises.toArray()).map((e) => e.name);

  async function expectAborted(): Promise<void> {
    expect(text()).toContain('Återställningen avbröts. Inget ändrades.');
    expect(await names()).toEqual(['Gammal']);
    expect(localStorage.length).toBe(1);
  }
  async function expectReplaced(): Promise<void> {
    expect(await names()).toEqual(['Från filen']);
    expect(localStorage.length).toBe(0);
    expect(router.current.name).toBe('ovningar');
  }

  it('aborts directly when the safety copy is cancelled', async () => {
    await startImport('cancelled');
    expect(text()).not.toContain('Sparades säkerhetskopian?');
    await expectAborted();
  });

  describe.each(['shared', 'unknown'] as const)('after a %s safety copy', (result) => {
    it.each(['button', 'back'])('asks first, and aborts on %s', async (how) => {
      await startImport(result);
      expect(vi.mocked(shareJsonFile).mock.calls[0][0]).toMatch(/^vibefit-safety-/);
      expect(text()).toContain('Sparades säkerhetskopian?');
      expect(await names()).toEqual(['Gammal']);
      expect(document.activeElement).toBe(button('Avbryt återställningen'));
      if (how === 'button') await click('Avbryt återställningen');
      else {
        handleBackPress();
        await settle();
      }
      expect(text()).not.toContain('Sparades säkerhetskopian?');
      await expectAborted();
    });

    it('replaces when the user confirms that the copy was saved', async () => {
      await startImport(result);
      await click('Den är sparad, ersätt allt');
      await settle(80);
      await expectReplaced();
    });
  });

  it('imports into an empty app without a safety copy or question', async () => {
    vi.mocked(pickTextFile).mockResolvedValue(await fileWithOneExercise());
    await open('#/installningar');
    await click('Importera säkerhetskopia');
    await click('Ersätt allt');
    await settle(80);
    expect(shareJsonFile).not.toHaveBeenCalled();
    expect(text()).not.toContain('Sparades säkerhetskopian?');
    expect(await names()).toEqual(['Från filen']);
  });

  it('does not record an export it cannot confirm', async () => {
    vi.mocked(shareJsonFile).mockResolvedValueOnce('unknown');
    await open('#/installningar');
    await click('Exportera säkerhetskopia');
    expect(text()).toContain('Det gick inte att se om säkerhetskopian sparades');
    expect(text()).toContain('Aldrig');
  });

  it('says that a file is too large rather than damaged', async () => {
    vi.mocked(pickTextFile).mockRejectedValueOnce(Object.assign(new Error('x'), { name: 'FileTooLarge' }));
    await open('#/installningar');
    await click('Importera säkerhetskopia');
    expect(text()).toContain('Filen är för stor (över 20 MB). Inget ändrades.');
  });
});

describe('days', () => {
  it('collects everything logged on a day, and stays open after visiting an entry', async () => {
    const bench = await exercise();
    const squat = await exercise('Knäböj');
    await saveEntry({ exerciseId: squat.id, date: '2026-12-21', sets: [{ reps: 5, weightKg: 80 }] });
    await saveEntry({ exerciseId: bench.id, date: '2026-12-22', sets: [{ reps: 8, weightKg: 50 }, { reps: 6, weightKg: 50 }] });
    await saveRun({ date: '2026-12-22', distanceM: 5000, durationS: 1500 });
    await open('#/pass');
    const cards = (): HTMLElement[] => [...document.querySelectorAll<HTMLElement>('section.card')];
    const read = (i: number): string => cards()[i].textContent!.replace(/\s+/g, ' ').trim();
    expect(document.querySelector('nav a[aria-current="page"]')!.textContent).toContain('Pass');
    expect(cards()).toHaveLength(2);
    expect(read(0)).toContain('I dag');
    expect(read(0)).toContain('1 övning · 2 set');
    expect(read(0)).toContain('Bänkpress, Löpning 5 km');
    expect(read(1)).toContain('I går');
    expect(text()).not.toContain('50 kg × 8');

    cards()[0].querySelector('button')!.click();
    await settle();
    expect(read(0)).toContain('50 kg × 8');
    expect(read(0)).toContain('5:00 min/km');
    expect(read(1)).not.toContain('80 kg × 5');
    cards()[0].querySelector('a')!.click();
    await settle();
    expect(router.current.name).toBe('andra');
    await close();
    await open('#/pass');
    expect(read(0)).toContain('50 kg × 8');
  });

  it('shows trained and untrained muscles, and lets unknown exercises be set', async () => {
    localStorage.setItem('muscle-period-open', 'false');
    const odd = await exercise('Maskin 7');
    await saveEntry({ exerciseId: (await exercise()).id, date: '2026-12-22', sets: [{ reps: 8 }] });
    await saveEntry({ exerciseId: odd.id, date: '2026-12-22', sets: [{ reps: 8 }] });
    localStorage.setItem('expanded-days', '["2026-12-22"]');
    await open('#/pass');
    const on = (): string[] => [...new Set([...document.querySelectorAll('.card svg .on')].map((x) => x.getAttribute('data-muscle')!))].sort();
    expect(on()).toEqual(['chest', 'shoulders', 'triceps']);
    expect(text()).toContain('Tränat Axlar, bröst, triceps');
    expect(text()).toContain('Inte tränat Kappmuskel, rygg,');
    [...document.querySelectorAll('a')].find((a) => a.textContent!.includes('Välj muskler för Maskin 7'))!.click();
    await settle();
    await click('Ändra eller ta bort');
    expect(text()).toContain('Inga valda');
    [...document.querySelectorAll<HTMLButtonElement>('.muscles')][0].click();
    await settle();
    await click('Vader');
    await click('Spara');
    expect((await db.exercises.get(odd.id))?.muscles).toEqual(['calves']);
    await close();
    await open('#/pass');
    expect(on()).toEqual(['calves', 'chest', 'shoulders', 'triceps']);
    expect(text()).not.toContain('Välj muskler för');
  });

  it('suggests exercises for the rest of the body, and adds one the user does not have', async () => {
    await saveEntry({ exerciseId: (await exercise()).id, date: '2026-12-22', sets: [{ reps: 8 }] });
    const chins = await exercise('Chins');
    localStorage.setItem('expanded-days', '["2026-12-22"]');
    await open('#/pass');
    const head = [...document.querySelectorAll('button')].find((b) => b.textContent!.includes('Fyll hela kroppen'))!;
    head.click();
    await settle();
    expect(document.querySelector(`.full a[href="#/ovning/${chins.id}"]`)!.textContent).toContain('Rygg, biceps');
    await click('Lägg till Marklyft, kappmuskel, underarmar, ländrygg, rumpa, framsida lår, baksida lår');
    expect(input('Namn').value).toBe('Marklyft');
    await click('Lägg till');
    expect(router.current.name).toBe('ovning');
    expect(await db.exercises.count()).toBe(3);
  });

  it('fits the suggestions to the chosen equipment, and remembers it', async () => {
    await saveEntry({ exerciseId: (await exercise()).id, date: '2026-12-22', sets: [{ reps: 8 }] });
    localStorage.setItem('expanded-days', '["2026-12-22"]');
    const full = async (): Promise<string> => {
      [...document.querySelectorAll('button')].find((b) => b.textContent!.includes('Fyll hela kroppen'))!.click();
      await settle();
      return document.querySelector('.full')!.textContent!.replace(/\s+/g, ' ');
    };
    await open('#/pass');
    expect(await full()).toContain('Marklyft');
    await close();
    await open('#/installningar');
    expect(text()).toContain('Redskap Alla');
    await click('Redskap');
    for (const name of ['Skivstång', 'Hantlar', 'Kettlebell', 'Träningsbänk', 'Abwheel', 'Räckhävsstång', 'Gummiband', 'Kabelmaskin', 'Gymmaskiner']) await click(name);
    await click('Klar');
    expect(text()).toContain('Redskap Bara kroppsvikt');
    await close();
    await open('#/pass');
    const after = await full();
    expect(after).toContain('Knäböj utan vikt');
    expect(after).not.toContain('Marklyft');
    expect(after).toContain('Kräver fler redskap: kappmuskel, rygg, biceps, underarmar');
  });

  it('never touches saved data when suggesting and swapping, also with own exercises named like common ones', async () => {
    // As saved by 0.7.0, before there was an ab wheel to choose.
    await updateSettings({ equipment: ['dumbbells', 'bench'] });
    const bench = await exercise();
    for (const name of ['Goblet squat', 'abwheel', 'Hantelrodd', 'Maskin 7']) await exercise(name);
    await addExercise('Plankan', ['abs']);
    await saveEntry({ exerciseId: bench.id, date: '2026-12-22', sets: [{ reps: 8, weightKg: 20 }] });
    await saveRun({ date: '2026-12-21', distanceM: 5000, durationS: 1500 });
    localStorage.setItem('expanded-days', '["2026-12-22"]');
    const dump = async (): Promise<string> => JSON.stringify(await Promise.all([db.exercises.toArray(), db.entries.toArray(), db.runs.toArray(), db.settings.toArray()]));
    const before = await dump();
    await open('#/pass');
    [...document.querySelectorAll('button')].find((b) => b.textContent!.includes('Fyll hela kroppen'))!.click();
    await settle();
    const names = (): string[] => [...document.querySelectorAll('.full .name')].map((x) => x.textContent!.toLowerCase());
    const first = names();
    const count = document.querySelectorAll('.full .swap').length;
    expect(count).toBeGreaterThan(0);
    for (let i = 0; i < count * 4; i++) {
      document.querySelectorAll<HTMLButtonElement>('.full .swap')[i % count]?.click();
      await settle(0);
      expect(new Set(names()).size).toBe(first.length);
    }
    expect(names()).not.toEqual(first);
    expect(await dump()).toBe(before);
  });

  it('shows the muscles of a single exercise, on its own page and on a logged entry', async () => {
    const bench = await exercise();
    const odd = await exercise('Maskin 7');
    const on = (): string[] => [...new Set([...document.querySelectorAll('svg .on')].map((x) => x.getAttribute('data-muscle')!))].sort();
    await open(`#/ovning/${bench.id}`);
    expect(on()).toEqual(['chest', 'shoulders', 'triceps']);
    expect(text()).toContain('Tränar Axlar, bröst, triceps');
    expect(text()).not.toContain('Inte tränat');
    await close();
    const entry = await saveEntry({ exerciseId: bench.id, date: '2026-12-20', sets: [{ reps: 5 }] });
    await open(`#/logg/${entry.id}`);
    expect(on()).toEqual(['chest', 'shoulders', 'triceps']);
    await close();
    await open(`#/ovning/${odd.id}`);
    await click('Välj muskler för övningen');
    document.querySelector<HTMLButtonElement>('button.muscles')!.click();
    await settle();
    await click('Vader');
    await click('Spara');
    expect(on()).toEqual(['calves']);
  });

  it('sums the muscles over the last week, or over dates of your own', async () => {
    await saveEntry({ exerciseId: (await exercise()).id, date: '2026-12-22', sets: [{ reps: 8 }] });
    await saveEntry({ exerciseId: (await exercise('Latsdrag')).id, date: '2026-12-16', sets: [{ reps: 8 }] });
    await saveEntry({ exerciseId: (await exercise('Vadpress')).id, date: '2026-12-15', sets: [{ reps: 8 }] });
    await open('#/pass');
    const card = (): string => document.querySelector('.period')!.textContent!.replace(/\s+/g, ' ');
    expect(card()).toContain('Senaste 7 dagarna · 2 pass');
    expect(card()).toContain('Tränat Axlar, bröst, rygg, biceps, triceps Inte');
    await click('14 dagar');
    expect(card()).toContain('Senaste 14 dagarna · 3 pass');
    expect(card()).toContain('triceps, vader Inte');
    await click('Eget');
    expect([input('Från').value, input('Till').value]).toEqual(['2026-12-09', '2026-12-22']);
    await type('Till', '2026-12-01');
    expect(card()).toContain('Från-datumet är efter till-datumet.');
    await type('Till', '2026-12-15');
    expect(card()).toContain('9 dec – 15 dec · 1 pass');
    expect(card()).toContain('Tränat Vader Inte');
    await close();
    await open('#/pass');
    expect(card()).toContain('9 dec – 15 dec · 1 pass');
  });

  it('explains the empty list', async () => {
    await open('#/pass');
    expect(text()).toContain('Allt du loggar samma dag samlas här som ett pass.');
  });
});

describe('running', () => {
  const run = { date: '2026-12-20', distanceM: 5000, durationS: 1500 };

  it('logs a run from the empty state, with the pace, once on a double tap', async () => {
    await open('#/lopning');
    expect(text()).toContain('Inga rundor än');
    await click('Logga runda');
    expect(router.current.name).toBe('logga-runda');
    await close();
    // Opened directly, since the router's popstate listener is not running in the tests.
    history.replaceState({ d: 0 }, '', '#/lopning/logga');
    await open('#/lopning/logga');
    await type('Längd (km)', '5,25');
    await type('Minuter', '28');
    await type('Sekunder', '53');
    expect(text()).toContain('5:30 min/km');
    button('Spara runda').click();
    button('Spara runda').click();
    await settle(80);
    expect(router.current.name).toBe('lopning');
    expect(await db.runs.toArray()).toMatchObject([{ date: '2026-12-22', distanceM: 5250, durationS: 1733 }]);
    expect(text()).toContain('5,25 km · 28:53');
    expect(localStorage.length).toBe(0);
  });

  it('explains what is missing, and offers the draft again', async () => {
    await open('#/lopning/logga');
    await type('Längd (km)', '5');
    await click('Spara runda');
    expect(text()).toContain('Fyll i tiden.');
    expect(await db.runs.count()).toBe(0);
    await close();
    await open('#/lopning');
    expect(text()).toContain('Du har en osparad runda.');
    await click('Fortsätt');
    expect(input('Längd (km)').value).toBe('5');
  });

  it('edits and deletes a run', async () => {
    const { id } = await saveRun({ ...run, durationS: 3725 });
    await open(`#/runda/${id}`);
    expect(['Längd (km)', 'Timmar', 'Minuter', 'Sekunder'].map((l) => input(l).value)).toEqual(['5', '1', '2', '05']);
    expect(localStorage.length).toBe(0);
    await type('Längd (km)', '10');
    await click('Spara ändringar');
    expect(await db.runs.toArray()).toMatchObject([{ id, distanceM: 10000, durationS: 3725 }]);
    await close();
    await open(`#/runda/${id}`);
    await click('Ta bort rundan');
    await click('Ta bort');
    expect(await db.runs.count()).toBe(0);
  });

  it('switches the graph between distance and time', async () => {
    await saveRun(run);
    await saveRun({ date: '2026-12-21', distanceM: 8000, durationS: 2700 });
    await open('#/lopning');
    expect(document.querySelector('desc')!.textContent).toContain('Först 5 km, senast 8 km');
    await click('Tid');
    expect(document.querySelector('desc')!.textContent).toContain('Först 25:00, senast 45:00');
  });

  it('makes a safety copy before an import when there are only runs', async () => {
    await saveRun(run);
    vi.mocked(pickTextFile).mockResolvedValue(JSON.stringify(await buildBackup(new Date(2026, 11, 1))));
    vi.mocked(shareJsonFile).mockResolvedValueOnce('cancelled');
    await open('#/installningar');
    await click('Importera säkerhetskopia');
    await click('Ersätt allt');
    await settle(80);
    expect(shareJsonFile).toHaveBeenCalled();
    expect(await db.runs.count()).toBe(1);
  });
});

describe('coming back to the app', () => {
  const nextDay = async (): Promise<void> => {
    freezeClock(new Date(2026, 11, 23, 7, 0));
    document.dispatchEvent(new Event('visibilitychange'));
    await settle();
  };

  it('moves an untouched new form to the new day', async () => {
    const { id } = await exercise();
    await open(`#/ovning/${id}/logga`);
    await nextDay();
    expect(input('Datum').value).toBe('2026-12-23');
    expect(logDraft(id)).toBeNull();
    await type('Set 1, reps', '5');
    await click('Spara pass');
    expect((await db.entries.toArray())[0].date).toBe('2026-12-23');
  });

  it('leaves a typed form and an edit alone', async () => {
    const { id } = await exercise();
    await open(`#/ovning/${id}/logga`);
    await type('Set 1, reps', '5');
    await nextDay();
    expect(input('Datum').value).toBe('2026-12-22');
    await close();
    localStorage.clear();
    freezeClock();
    const entry = await saveEntry({ exerciseId: id, date: '2026-12-22', sets: [{ reps: 5 }] });
    await open(`#/logg/${entry.id}`);
    await nextDay();
    expect(input('Datum').value).toBe('2026-12-22');
  });

  it('keeps a half-typed rename', async () => {
    const { id } = await exercise();
    await open(`#/ovning/${id}`);
    await click('Ändra eller ta bort');
    await type('Namn', 'Lutande bänk');
    await nextDay();
    expect(input('Namn').value).toBe('Lutande bänk');
  });

  it('updates "I går" on a typed form without touching it', async () => {
    const { id } = await exercise();
    await saveEntry({ exerciseId: id, date: '2026-12-22', sets: [{ reps: 8 }] });
    await open(`#/ovning/${id}/logga`);
    await type('Datum', '2026-12-23');
    await type('Set 1, reps', '5');
    const draft = logDraft(id);
    expect(text()).toContain('Förra passet · I dag');
    await nextDay();
    expect(text()).toContain('Förra passet · I går');
    expect(input('Datum').value).toBe('2026-12-23');
    expect(input('Set 1, reps').value).toBe('5');
    expect(logDraft(id)).toBe(draft);
  });

  it('updates the age of the last backup', async () => {
    await updateSettings({ lastBackupAt: new Date(2026, 11, 22, 12, 0).toISOString() });
    await open('#/installningar');
    expect(text()).toContain('22 dec 2026 (i dag)');
    await nextDay();
    expect(text()).toContain('22 dec 2026 (1 dag sedan)');
  });

  it.each(['', 'ovning'])('reloads the list on /%s, and stops listening after leaving', async (where) => {
    const { id } = await exercise();
    await saveEntry({ exerciseId: id, date: '2026-12-22', sets: [{ reps: 5 }] });
    await open(where ? `#/ovning/${id}` : '#/');
    if (!where) await click('Senaste passet, Bänkpress');
    expect(text()).toContain('I dag');
    await nextDay();
    expect(text()).toContain('I går');
    await close();
    const read = vi.spyOn(db.exercises, where ? 'get' : 'toArray');
    document.dispatchEvent(new Event('visibilitychange'));
    await settle();
    expect(read).not.toHaveBeenCalled();
    read.mockRestore();
  });
});

describe('failures and undo', () => {
  it('keeps the form and draft when saving fails, and can retry', async () => {
    const r = await exercise();
    await open(`#/ovning/${r.id}/logga`);
    await type('Set 1, reps', '6');
    await db.exercises.delete(r.id); // makes the real write fail
    await click('Spara pass');
    expect(text()).toContain('Kunde inte spara passet. Försök igen.');
    expect(input('Set 1, reps').value).toBe('6');
    expect(logDraft(r.id)).toContain('"reps":"6"');
    await db.exercises.add(r);
    await click('Spara pass');
    expect(await db.entries.count()).toBe(1);
    expect(logDraft(r.id)).toBeNull();
  });

  it('puts a removed set back with Ångra', async () => {
    const { id } = await exercise();
    await open(`#/ovning/${id}/logga`);
    await type('Set 1, reps', '12');
    await click('Lägg till set · 12 reps');
    await type('Set 2, vikt i kg', '20');
    await type('Set 2, reps', '10');
    await click('Ta bort set 1');
    expect(input('Set 1, reps').value).toBe('10');
    await click('Ångra');
    expect([input('Set 1, reps').value, input('Set 2, reps').value, input('Set 2, vikt i kg').value]).toEqual(['12', '10', '20']);
  });

  it('clears the drafts of a deleted exercise itself', async () => {
    const { id } = await exercise();
    const entry = await saveEntry({ exerciseId: id, date: '2026-12-20', sets: [{ reps: 5 }] });
    const draft = JSON.stringify({ exerciseId: id, date: '2026-12-22', rows: [{ weight: '', reps: '1' }], savedAt: 'a' });
    localStorage.setItem(`draft:logg:${id}`, draft);
    localStorage.setItem(`draft:andra:${entry.id}`, draft);
    await open(`#/ovning/${id}`);
    // The home screen also prunes orphaned drafts; make its read fail so only the delete can have done it.
    const read = vi.spyOn(db.exercises, 'toArray').mockRejectedValueOnce(new Error('no read'));
    vi.spyOn(console, 'error').mockImplementationOnce(() => {});
    await click('Ändra eller ta bort');
    await click('Ta bort övningen');
    await click('Ta bort');
    expect(text()).toContain('Kunde inte läsa övningarna');
    expect(localStorage.length).toBe(0);
    read.mockRestore();
  });
});

describe('routes', () => {
  it('shows a page for unknown routes', async () => {
    await open('#/finns-inte');
    expect(text()).toContain('Sidan finns inte');
  });
});
