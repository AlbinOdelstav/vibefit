<script lang="ts">
  import { onMount, tick } from 'svelte';
  import Screen from '../components/shell/Screen.svelte';
  import TopBar from '../components/shell/TopBar.svelte';
  import Banner from '../components/ui/Banner.svelte';
  import Button from '../components/ui/Button.svelte';
  import Field from '../components/ui/Field.svelte';
  import Sheet from '../components/ui/Sheet.svelte';
  import EmptyState from '../components/ui/EmptyState.svelte';
  import ErrorState from '../components/ui/ErrorState.svelte';
  import Spinner from '../components/ui/Spinner.svelte';
  import { db, type Run } from '../lib/db/schema';
  import { deleteRun, saveRun } from '../lib/db/runs';
  import { editRunKey, isRunDirty, NEW_RUN_KEY, readRunDraft, writeRunDraft } from '../lib/run/draft';
  import { parseDistance, parseDuration, validateRun, type RunErrors, type RunForm } from '../lib/run/validate';
  import { clearDraft } from '../lib/platform/draft';
  import { pushBackHandler } from '../lib/platform/backStack';
  import { onVisible } from '../lib/platform/visibility';
  import { leaveTo, navigate, RUNS_PATH } from '../router.svelte';
  import { toasts } from '../lib/state/toasts.svelte';
  import { localDay, now } from '../lib/time/clock';
  import { formatDay, formatDistance, formatNumber, formatPace } from '../lib/i18n/sv';

  /** `runId` when editing. */
  let { runId }: { runId?: string } = $props();

  const emptyForm = (): RunForm => ({ date: localDay(now()), distance: '', hours: '', minutes: '', seconds: '' });

  let status = $state<'loading' | 'ready' | 'failed' | 'noRun'>('loading');
  let slow = $state(false);
  let run = $state.raw<Run | undefined>();
  let baseline = $state.raw<RunForm>(emptyForm());
  let form = $state<RunForm>(emptyForm());
  let restored = $state(false);
  let attempted = $state(false);
  let alertText = $state('');
  let saveError = $state(false);
  let busy = $state(false);
  let discardOpen = $state(false);
  let deleteOpen = $state(false);

  let heading = $state<HTMLHeadingElement>();
  let dateInput = $state<HTMLInputElement>();
  let distanceInput = $state<HTMLInputElement>();
  let hoursInput = $state<HTMLInputElement>();
  let minutesInput = $state<HTMLInputElement>();
  let secondsInput = $state<HTMLInputElement>();

  let key = '';
  /** set once the form is saved, discarded or deleted: the draft must not be written back */
  let closed = false;
  let alive = true;

  const dirty = $derived(status === 'ready' && isRunDirty(baseline, form));
  const errors = $derived.by((): RunErrors => {
    if (!attempted) return {};
    const res = validateRun(form);
    return res.ok ? {} : res.errors;
  });
  const pace = $derived.by(() => {
    const distance = parseDistance(form.distance);
    const duration = parseDuration(form);
    return distance.ok && duration.ok ? formatPace(distance.value, duration.value) : '–';
  });

  function toForm(r: Run): RunForm {
    const hours = Math.floor(r.durationS / 3600);
    return {
      date: r.date,
      distance: formatNumber(r.distanceM / 1000),
      hours: hours ? String(hours) : '',
      minutes: String(Math.floor((r.durationS % 3600) / 60)),
      seconds: String(r.durationS % 60).padStart(2, '0'),
    };
  }

  async function load(): Promise<void> {
    status = 'loading';
    const t = setTimeout(() => (slow = true), 150);
    try {
      key = runId === undefined ? NEW_RUN_KEY : editRunKey(runId);
      if (runId !== undefined) {
        run = await db.runs.get(runId);
        if (!run) {
          clearDraft(key);
          status = 'noRun';
          return;
        }
      }
      baseline = run ? toForm(run) : emptyForm();
      const draft = readRunDraft(key);
      restored = !!draft && isRunDirty(baseline, draft);
      form = { ...(restored ? draft! : baseline) };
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
    const stop = onVisible(followToday);
    return () => {
      alive = false;
      stop();
    };
  });

  /** An untouched new form left open overnight moves to the new day. Edits and typed forms stay. */
  function followToday(): void {
    if (status !== 'ready' || runId !== undefined || closed || isRunDirty(baseline, form)) return;
    baseline = emptyForm();
    form = emptyForm();
  }

  // Only after loading: before that the form is empty and would wipe a stored draft.
  $effect(() => {
    if (status !== 'ready') return;
    const data = $state.snapshot(form);
    const changed = isRunDirty(baseline, data);
    if (closed) return;
    if (changed) writeRunDraft(key, data);
    else clearDraft(key);
  });

  $effect(() => {
    if (!dirty) return;
    return pushBackHandler(openDiscard);
  });

  const leave = (): void => leaveTo(RUNS_PATH);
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

  async function save(): Promise<void> {
    // `closed` also stops a second tap from creating a second run.
    if (closed || status !== 'ready') return;
    attempted = true;
    saveError = false;
    alertText = '';
    const data = $state.snapshot(form);
    const res = validateRun(data);
    await tick();
    if (!res.ok) {
      const { date, distance, time } = res.errors;
      alertText = `Rundan sparades inte. ${date ?? distance ?? time}`;
      const el = date ? dateInput : distance ? distanceInput : minutesInput;
      el?.focus();
      el?.scrollIntoView?.({ block: 'center' });
      return;
    }
    if (closed) return;
    closed = true;
    busy = true;
    try {
      await saveRun({ id: run?.id, date: res.date, distanceM: res.distanceM, durationS: res.durationS });
      clearDraft(key);
      toasts.show({ text: run ? 'Ändringarna är sparade' : 'Rundan är sparad' });
      if (alive) leave();
    } catch (e) {
      console.error(e);
      closed = false;
      busy = false;
      saveError = true;
      writeRunDraft(key, data);
    }
  }

  async function remove(): Promise<void> {
    if (!run || closed) return;
    closed = true;
    busy = true;
    try {
      await deleteRun(run.id);
      clearDraft(key);
      deleteOpen = false;
      toasts.show({ text: 'Rundan är borttagen' });
      if (alive) leave();
    } catch (e) {
      console.error(e);
      closed = false;
      busy = false;
      deleteOpen = false;
      toasts.show({ text: 'Kunde inte ta bort rundan', tone: 'danger' });
    }
  }
</script>

<Screen padTop={false} aboveTabBar={false}>
  <TopBar onBack={back} />

  {#if status === 'loading'}
    {#if slow}<div class="center"><Spinner label="Laddar" size={32} /></div>{/if}
  {:else if status === 'failed'}
    <ErrorState title="Kunde inte läsa rundan" onRetry={load} />
  {:else if status === 'noRun'}
    <EmptyState title="Rundan finns inte" action={{ label: 'Till Löpning', onclick: () => navigate(RUNS_PATH, { replace: true }) }} />
  {:else}
    <h1 class="screen-title title" tabindex="-1" bind:this={heading}>{runId === undefined ? 'Logga runda' : 'Ändra runda'}</h1>

    {#if restored}
      <Banner tone="info" role="status">Osparade ändringar har återställts. Kontrollera datumet innan du sparar.</Banner>
    {/if}
    {#if saveError}
      <Banner tone="danger" role="alert">Kunde inte spara rundan. Försök igen.</Banner>
    {/if}
    <p class="sr-only" role="alert">{alertText}</p>

    <div class="form">
      <Field label="Datum" type="date" bind:value={form.date} bind:el={dateInput} error={errors.date} />
      <Field
        label="Längd (km)"
        inputmode="decimal"
        enterkeyhint="next"
        maxlength={7}
        selectOnFocus
        bind:value={form.distance}
        bind:el={distanceInput}
        error={errors.distance}
        onenter={() => hoursInput?.focus()}
      />
      <div role="group" aria-label="Tid">
        <div class="time">
          <Field
            label="Timmar"
            inputmode="numeric"
            enterkeyhint="next"
            maxlength={2}
            placeholder="0"
            selectOnFocus
            bind:value={form.hours}
            bind:el={hoursInput}
            invalid={!!errors.time}
            describedby={errors.time ? 'time-error' : undefined}
            onenter={() => minutesInput?.focus()}
          />
          <Field
            label="Minuter"
            inputmode="numeric"
            enterkeyhint="next"
            maxlength={3}
            placeholder="0"
            selectOnFocus
            bind:value={form.minutes}
            bind:el={minutesInput}
            invalid={!!errors.time}
            describedby={errors.time ? 'time-error' : undefined}
            onenter={() => secondsInput?.focus()}
          />
          <Field
            label="Sekunder"
            inputmode="numeric"
            enterkeyhint="done"
            maxlength={2}
            placeholder="0"
            selectOnFocus
            bind:value={form.seconds}
            bind:el={secondsInput}
            invalid={!!errors.time}
            describedby={errors.time ? 'time-error' : undefined}
            onenter={() => secondsInput?.blur()}
          />
        </div>
        {#if errors.time}<p class="error" id="time-error">{errors.time}</p>{/if}
      </div>
    </div>

    <p class="pace"><span>Tempo</span><strong class="num">{pace}</strong></p>

    {#if run}
      <div class="delete"><Button variant="danger" onclick={() => (deleteOpen = true)}>Ta bort rundan</Button></div>
    {/if}
  {/if}

  {#snippet dock()}
    {#if status === 'ready'}
      <Button variant="primary" size="lg" loading={busy} onclick={save}>{runId === undefined ? 'Spara runda' : 'Spara ändringar'}</Button>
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

<Sheet bind:open={deleteOpen} title="Ta bort rundan?">
  {#if run}
    <p>Rundan {formatDay(run.date)} på {formatDistance(run.distanceM)} tas bort. Det går inte att ångra, utom från en säkerhetskopia.</p>
  {/if}
  {#snippet actions()}
    <Button variant="secondary" data-autofocus onclick={() => (deleteOpen = false)}>Avbryt</Button>
    <Button variant="danger-fill" disabled={busy} onclick={remove}>Ta bort</Button>
  {/snippet}
</Sheet>

<style>
  .title {
    margin: var(--sp-4) 0 var(--sp-3);
  }
  .form {
    display: flex;
    flex-direction: column;
    gap: var(--sp-4);
  }
  .time {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: var(--sp-2);
  }
  .error {
    margin-top: var(--sp-1);
    font-size: var(--fs-sm);
    color: var(--danger);
  }
  .pace {
    display: flex;
    justify-content: space-between;
    background: var(--accent-soft);
    border-radius: var(--r-md);
    padding: var(--sp-3) var(--sp-4);
    margin-top: var(--sp-5);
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
