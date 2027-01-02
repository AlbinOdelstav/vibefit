<script lang="ts">
  import { onMount, tick } from 'svelte';
  import Screen from '../components/shell/Screen.svelte';
  import TopBar from '../components/shell/TopBar.svelte';
  import Banner from '../components/ui/Banner.svelte';
  import Button from '../components/ui/Button.svelte';
  import Field from '../components/ui/Field.svelte';
  import Icon from '../components/ui/Icon.svelte';
  import Sheet from '../components/ui/Sheet.svelte';
  import EmptyState from '../components/ui/EmptyState.svelte';
  import ErrorState from '../components/ui/ErrorState.svelte';
  import Spinner from '../components/ui/Spinner.svelte';
  import MuscleCard from '../components/MuscleCard.svelte';
  import SetRow from '../components/SetRow.svelte';
  import { db, type Entry, type Exercise } from '../lib/db/schema';
  import { deleteEntry, previousEntry, saveEntry } from '../lib/db/entries';
  import { clearExerciseDrafts, editKey, isDirty, newKey, readDraft, writeDraft } from '../lib/log/draft';
  import { isValidDay, MAX_SETS, parseReps, parseWeight, validateForm, type FormError, type LogForm, type SetRowData } from '../lib/log/validate';
  import { clearDraft } from '../lib/platform/draft';
  import { pushBackHandler } from '../lib/platform/backStack';
  import { onVisible } from '../lib/platform/visibility';
  import { exercisePath, leaveTo, navigate } from '../router.svelte';
  import { toasts } from '../lib/state/toasts.svelte';
  import { localDay, now } from '../lib/time/clock';
  import { formatDay, formatNumber, formatSet } from '../lib/i18n/sv';

  /** `exerciseId` for a new entry, `entryId` when editing. */
  let { exerciseId, entryId }: { exerciseId?: string; entryId?: string } = $props();

  type Row = SetRowData & { key: number };
  let status = $state<'loading' | 'ready' | 'failed' | 'noExercise' | 'noEntry'>('loading');
  let slow = $state(false);
  let exercise = $state.raw<Exercise | undefined>();
  let entry = $state.raw<Entry | undefined>();
  let baseline = $state.raw<LogForm>({ date: '', rows: [] });
  let date = $state('');
  let rows = $state<Row[]>([]);
  let restored = $state(false);
  let attempted = $state(false);
  let alertText = $state('');
  let saveError = $state(false);
  let busy = $state(false);
  let discardOpen = $state(false);
  let deleteOpen = $state(false);
  /** undefined = hidden, null = there is no earlier entry */
  let previous = $state.raw<Entry | null | undefined>();
  /** state, so that "I går" is recomputed after the app has been away */
  let today = $state(localDay(now()));
  const previousDay = $derived.by(() => {
    void today;
    return previous ? formatDay(previous.date) : '';
  });

  let heading = $state<HTMLHeadingElement>();
  let dateInput = $state<HTMLInputElement>();
  let list = $state<HTMLDivElement>();
  let addWrap = $state<HTMLDivElement>();

  let key = '';
  let nextKey = 0;
  /** set once the form is saved, discarded or deleted: the draft must not be written back */
  let closed = false;
  let alive = true;

  const makeRow = (r: SetRowData): Row => ({ key: nextKey++, weight: r.weight, reps: r.reps });
  const form = (): LogForm => ({ date, rows: rows.map((r) => ({ weight: r.weight, reps: r.reps })) });

  const dirty = $derived(status === 'ready' && isDirty(baseline, form()));
  const errors = $derived.by((): FormError[] => {
    if (!attempted) return [];
    const res = validateForm(form());
    return res.ok ? [] : res.errors;
  });
  const errorFor = (index: number, field: FormError['field']): string | undefined => errors.find((e) => e.index === index && e.field === field)?.message;

  const addLabel = $derived.by(() => {
    const row = rows[rows.length - 1];
    if (!row) return 'Lägg till set';
    const reps = parseReps(row.reps);
    if (!reps.ok) return 'Lägg till set';
    const weight = parseWeight(row.weight);
    return `Lägg till set · ${formatSet({ reps: reps.value, weightKg: weight.ok ? weight.value : undefined })}`;
  });

  async function load(): Promise<void> {
    status = 'loading';
    const t = setTimeout(() => (slow = true), 150);
    try {
      if (entryId !== undefined) {
        key = editKey(entryId);
        entry = await db.entries.get(entryId);
        if (!entry) {
          clearDraft(key);
          status = 'noEntry';
          return;
        }
      }
      const id = entry?.exerciseId ?? exerciseId!;
      if (entryId === undefined) key = newKey(id);
      exercise = await db.exercises.get(id);
      if (!exercise) {
        clearExerciseDrafts(id);
        clearDraft(key);
        status = 'noExercise';
        return;
      }
      baseline = entry
        ? { date: entry.date, rows: entry.sets.map((s) => ({ weight: s.weightKg === undefined ? '' : formatNumber(s.weightKg), reps: String(s.reps) })) }
        : { date: localDay(now()), rows: [{ weight: '', reps: '' }] };
      const draft = readDraft(key);
      const use = draft && draft.exerciseId === id && isDirty(baseline, draft) ? draft : undefined;
      restored = !!use;
      date = (use ?? baseline).date;
      rows = (use ?? baseline).rows.map(makeRow);
      status = 'ready';
    } catch (e) {
      console.error(e);
      status = 'failed';
    } finally {
      clearTimeout(t);
      await tick();
      heading?.focus({ preventScroll: true });
    }
  }

  onMount(() => {
    void load();
    const stop = onVisible(() => {
      today = localDay(now());
      followToday();
    });
    return () => {
      alive = false;
      stop();
    };
  });

  /** An untouched new form left open overnight moves to the new day. Edits and typed forms stay. */
  function followToday(): void {
    if (status !== 'ready' || entryId !== undefined || closed || isDirty(baseline, form())) return;
    baseline = { ...baseline, date: today };
    date = today;
  }

  function persistDraft(data: LogForm): void {
    writeDraft(key, { exerciseId: exercise!.id, date: data.date, rows: data.rows, savedAt: now().toISOString() });
  }

  // Only after loading: before that the form is empty and would wipe a stored draft.
  $effect(() => {
    if (status !== 'ready') return;
    const data = form();
    const changed = isDirty(baseline, data);
    if (closed) return;
    if (changed) persistDraft(data);
    else clearDraft(key);
  });

  $effect(() => {
    if (!dirty) return;
    return pushBackHandler(openDiscard);
  });

  let previousRequest = 0;
  $effect(() => {
    const day = date;
    const id = exercise?.id;
    const request = ++previousRequest;
    if (status !== 'ready' || !id || !isValidDay(day)) {
      previous = undefined;
      return;
    }
    previousEntry(id, day, entryId).then(
      (p) => {
        if (request === previousRequest) previous = p ?? null;
      },
      (e) => {
        console.error(e);
        if (request === previousRequest) previous = undefined;
      },
    );
  });

  function leave(): void {
    leaveTo(exercise ? exercisePath(exercise.id) : '/');
  }
  function openDiscard(): void {
    if (!busy) discardOpen = true;
  }
  function back(): void {
    if (busy) return;
    if (dirty) openDiscard();
    else leave();
  }
  function discard(): void {
    closed = true;
    clearDraft(key);
    discardOpen = false;
    leave();
  }

  const rowElement = (i: number): HTMLElement | undefined => list?.querySelectorAll<HTMLElement>('.setrow')[i];
  const rowInput = (i: number, field: 'weight' | 'reps'): HTMLInputElement | undefined => rowElement(i)?.querySelectorAll('input')[field === 'weight' ? 0 : 1];
  function focusOn(el: HTMLElement | undefined, block: ScrollLogicalPosition = 'nearest'): void {
    el?.focus();
    el?.scrollIntoView?.({ block });
  }

  function enter(i: number, field: 'weight' | 'reps'): void {
    if (field === 'weight') focusOn(rowInput(i, 'reps'));
    else if (i < rows.length - 1) focusOn(rowInput(i + 1, 'weight'));
    else rowInput(i, 'reps')?.blur();
  }

  async function addSet(): Promise<void> {
    if (rows.length >= MAX_SETS) return;
    const last = rows[rows.length - 1];
    const row = makeRow({
      weight: last && parseWeight(last.weight).ok ? last.weight : '',
      reps: last && parseReps(last.reps).ok ? last.reps : '',
    });
    rows.push(row);
    await tick();
    const i = rows.length - 1;
    // With reps copied there is nothing to type, so leave the keyboard closed.
    if (row.reps) rowElement(i)?.scrollIntoView?.({ block: 'nearest' });
    else focusOn(rowInput(i, row.weight ? 'reps' : 'weight'));
  }

  async function removeSet(i: number): Promise<void> {
    if (rows.length <= 1) return;
    const [removed] = rows.splice(i, 1);
    if (removed.weight.trim() || removed.reps.trim()) {
      toasts.show({
        text: `Set ${i + 1} borttaget`,
        action: {
          label: 'Ångra',
          onclick: () => {
            if (alive && !closed) rows.splice(i, 0, removed);
          },
        },
      });
    }
    await tick();
    const button = rowElement(Math.min(i, rows.length - 1))?.querySelector<HTMLButtonElement>('button[data-remove]');
    if (button && !button.disabled) button.focus();
    else addWrap?.querySelector('button')?.focus();
  }

  async function save(): Promise<void> {
    // `closed` also stops a second tap from creating a second entry.
    if (closed || status !== 'ready') return;
    attempted = true;
    saveError = false;
    alertText = '';
    const data = form();
    const res = validateForm(data);
    await tick();
    if (!res.ok) {
      const first = res.errors[0];
      alertText = `Passet sparades inte. ${first.message}`;
      focusOn(first.field === 'date' ? dateInput : rowInput(first.index, first.field), 'center');
      return;
    }
    if (closed) return;
    closed = true;
    busy = true;
    try {
      await saveEntry({ id: entry?.id, exerciseId: exercise!.id, date: res.date, sets: res.sets });
      clearDraft(key);
      toasts.show({ text: entry ? 'Ändringarna är sparade' : 'Passet är sparat' });
      if (alive) leave();
    } catch (e) {
      console.error(e);
      closed = false;
      busy = false;
      saveError = true;
      persistDraft(data);
    }
  }

  async function remove(): Promise<void> {
    if (!entry || closed) return;
    closed = true;
    busy = true;
    try {
      await deleteEntry(entry.id);
      clearDraft(key);
      deleteOpen = false;
      toasts.show({ text: 'Passet är borttaget' });
      if (alive) leave();
    } catch (e) {
      console.error(e);
      closed = false;
      busy = false;
      deleteOpen = false;
      toasts.show({ text: 'Kunde inte ta bort passet', tone: 'danger' });
    }
  }
</script>

<Screen padTop={false} aboveTabBar={false}>
  <TopBar onBack={back} />

  {#if status === 'loading'}
    {#if slow}<div class="center"><Spinner label="Laddar" size={32} /></div>{/if}
  {:else if status === 'failed'}
    <ErrorState title="Kunde inte läsa passet" onRetry={load} />
  {:else if status !== 'ready'}
    <EmptyState title={status === 'noEntry' ? 'Passet finns inte' : 'Övningen finns inte'} action={{ label: 'Till Övningar', onclick: () => navigate('/', { replace: true }) }} />
  {:else}
    <h1 class="screen-title title" tabindex="-1" bind:this={heading}>{entryId === undefined ? 'Logga pass' : 'Ändra pass'}</h1>
    <p class="muted name">{exercise!.name}</p>
    <!-- Not when logging a new one: there the form comes first. -->
    {#if entry}<MuscleCard exercise={exercise!} />{/if}

    {#if restored}
      <Banner tone="info" role="status">Osparade ändringar har återställts. Kontrollera datumet innan du sparar.</Banner>
    {/if}
    {#if saveError}
      <Banner tone="danger" role="alert">Kunde inte spara passet. Försök igen.</Banner>
    {/if}
    <p class="sr-only" role="alert">{alertText}</p>

    <Field label="Datum" type="date" bind:value={date} bind:el={dateInput} error={errorFor(-1, 'date')} />

    {#if previous !== undefined}
      <div class="previous">
        {#if previous}
          <p>{previous.date === date ? 'Tidigare samma dag' : `Förra passet · ${previousDay}`}</p>
          <ol class="sets num" role="list">
            {#each previous.sets as s, i (i)}<li>{formatSet(s)}</li>{/each}
          </ol>
        {:else}
          <p>Inget tidigare pass för den här övningen.</p>
        {/if}
      </div>
    {/if}

    <div class="columns" aria-hidden="true"><span>Set</span><span>Vikt (kg)</span><span>Reps</span></div>
    <p class="hint">Lämna vikten tom för övningar utan vikt.</p>

    <div bind:this={list}>
      {#each rows as row, i (row.key)}
        <SetRow
          n={i + 1}
          bind:weight={row.weight}
          bind:reps={row.reps}
          last={i === rows.length - 1}
          removable={rows.length > 1}
          weightError={errorFor(i, 'weight')}
          repsError={errorFor(i, 'reps')}
          onenter={(field) => enter(i, field)}
          onremove={() => removeSet(i)}
        />
      {/each}
    </div>

    <div bind:this={addWrap}>
      <Button variant="secondary" aria-label={addLabel} onclick={addSet}><Icon name="plus" size={20} /><span class="num">{addLabel}</span></Button>
    </div>

    {#if entry}
      <div class="delete"><Button variant="danger" onclick={() => (deleteOpen = true)}>Ta bort passet</Button></div>
    {/if}
  {/if}

  {#snippet dock()}
    {#if status === 'ready'}
      <Button variant="primary" size="lg" loading={busy} onclick={save}>{entryId === undefined ? 'Spara pass' : 'Spara ändringar'}</Button>
    {/if}
  {/snippet}
</Screen>

<Sheet bind:open={discardOpen} title="Kasta ändringarna?">
  <p>Det du har fyllt i sparas inte.</p>
  {#snippet actions()}
    <Button variant="secondary" data-autofocus onclick={() => (discardOpen = false)}>Fortsätt redigera</Button>
    <Button variant="danger-fill" onclick={discard}>Kasta</Button>
  {/snippet}
</Sheet>

<Sheet bind:open={deleteOpen} title="Ta bort passet?">
  {#if entry}
    <p>”{exercise?.name}” {formatDay(entry.date).toLowerCase()} med {entry.sets.length} set tas bort. Det går inte att ångra, utom från en säkerhetskopia.</p>
  {/if}
  {#snippet actions()}
    <Button variant="secondary" data-autofocus onclick={() => (deleteOpen = false)}>Avbryt</Button>
    <Button variant="danger-fill" disabled={busy} onclick={remove}>Ta bort</Button>
  {/snippet}
</Sheet>

<style>
  .title {
    margin-top: var(--sp-4);
  }
  .name {
    margin-bottom: var(--sp-3);
    overflow-wrap: anywhere;
  }
  .previous {
    background: var(--accent-soft);
    color: var(--text);
    border-radius: var(--r-md);
    padding: var(--sp-3) var(--sp-4);
    margin-top: var(--sp-3);
  }
  .columns {
    display: grid;
    grid-template-columns: 28px minmax(0, 1fr) minmax(0, 1fr) 48px;
    gap: 8px;
    margin-top: var(--sp-4);
    font-size: var(--fs-caption);
    color: var(--text-2);
    text-align: center;
  }
  .hint {
    font-size: var(--fs-caption);
    color: var(--text-3);
    margin-bottom: var(--sp-2);
  }
  .delete {
    margin-top: var(--sp-6);
  }
  .center {
    display: flex;
    justify-content: center;
    padding: var(--sp-7) 0;
  }
</style>
