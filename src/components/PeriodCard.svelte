<script lang="ts">
  import { slide } from 'svelte/transition';
  import BodyMap from './BodyMap.svelte';
  import Field from './ui/Field.svelte';
  import Icon from './ui/Icon.svelte';
  import type { TrainingDay } from '../lib/history/days';
  import { loadPeriod, loadPeriodOpen, PERIOD_DAYS, periodRange, savePeriod, savePeriodOpen, summarise, type Period } from '../lib/history/period';
  import { isValidDay } from '../lib/log/validate';
  import { formatMuscles, MUSCLES } from '../lib/muscles/muscles';
  import { formatShort } from '../lib/i18n/sv';

  let { days, today }: { days: TrainingDay[]; today: string } = $props();

  const uid = $props.id();
  const duration = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 200;

  let open = $state(loadPeriodOpen());
  /** the last valid choice; the date fields may be half filled in */
  let period = $state.raw<Period>(loadPeriod());
  const saved = loadPeriod();
  let custom = $state('from' in saved);
  let from = $state('from' in saved ? saved.from : '');
  let to = $state('from' in saved ? saved.to : '');

  const range = $derived(periodRange(period, today));
  const summary = $derived(summarise(days, range));
  const rest = $derived(MUSCLES.filter((m) => !summary.muscles.includes(m)));
  const label = $derived('days' in period ? `Senaste ${period.days} dagarna` : `${formatShort(range.from)} – ${formatShort(range.to)}`);
  const error = $derived(!custom ? '' : !isValidDay(from) || !isValidDay(to) ? 'Välj två datum.' : from > to ? 'Från-datumet är efter till-datumet.' : '');

  function toggle(): void {
    open = !open;
    savePeriodOpen(open);
  }
  function choose(next: Period): void {
    period = next;
    savePeriod(next);
  }
  function chooseCustom(): void {
    if (custom) return;
    // Starts from what is already shown.
    ({ from, to } = range);
    custom = true;
    choose({ from, to });
  }
  $effect(() => {
    if (custom && !error) choose({ from, to });
  });
</script>

<section class="period">
  <button type="button" class="head" aria-expanded={open} aria-controls={open ? `${uid}-body` : undefined} onclick={toggle}>
    <span class="main">
      <span class="title">Muskler</span>
      <span class="sub num">{label} · {summary.count} pass</span>
      {#if !open}<span class="overview">{rest.length ? `Inte tränat: ${formatMuscles(rest).toLowerCase()}` : 'Alla muskler tränade'}</span>{/if}
    </span>
    <span class={['arrow', { open }]}><Icon name="chevron" size={20} /></span>
  </button>
  {#if open}
    <div id="{uid}-body" transition:slide={{ duration }}>
      <div class="controls">
        <div class="choice" role="group" aria-label="Period">
          {#each PERIOD_DAYS as n (n)}
            <button
              type="button"
              aria-pressed={!custom && 'days' in period && period.days === n}
              onclick={() => {
                custom = false;
                choose({ days: n });
              }}>{n} dagar</button
            >
          {/each}
          <button type="button" aria-pressed={custom} onclick={chooseCustom}>Eget</button>
        </div>
        {#if custom}
          <div class="dates">
            <Field label="Från" type="date" bind:value={from} invalid={!!error} describedby={error ? `${uid}-err` : undefined} />
            <Field label="Till" type="date" bind:value={to} invalid={!!error} describedby={error ? `${uid}-err` : undefined} />
          </div>
          {#if error}<p class="err" id="{uid}-err" role="alert">{error}</p>{/if}
        {/if}
      </div>
      {#if !error}<BodyMap trained={summary.muscles} unknown={summary.unknown} />{/if}
    </div>
  {/if}
</section>

<style>
  .period {
    margin-top: var(--sp-4);
    background: var(--surface);
    border-radius: var(--r-md);
    overflow: hidden;
  }
  .head {
    display: flex;
    align-items: flex-start;
    gap: var(--sp-3);
    width: 100%;
    padding: var(--sp-3) var(--sp-4);
    border: 0;
    background: none;
    text-align: left;
  }
  .head:active {
    background: var(--surface-2);
  }
  /* The card clips, so the focus ring has to be drawn inside it. */
  .head:focus-visible {
    outline-offset: -2px;
  }
  .main {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
  }
  .title {
    font-size: var(--fs-lead);
    font-weight: var(--fw-semibold);
  }
  .sub {
    color: var(--text-2);
    font-size: var(--fs-sm);
  }
  .overview {
    margin-top: var(--sp-1);
  }
  .arrow {
    transform: rotate(90deg);
    transition: transform var(--t-base) var(--ease);
  }
  .arrow.open {
    transform: rotate(-90deg);
  }
  .controls {
    padding: 0 var(--sp-4) var(--sp-4);
  }
  .choice {
    display: flex;
    border: 1px solid var(--ctrl-border);
    border-radius: var(--r-md);
    overflow: hidden;
  }
  .choice button {
    flex: 1;
    min-height: 2.75rem;
    padding: 0 var(--sp-1);
    border: 0;
    background: transparent;
    color: var(--text-2);
    font-size: var(--fs-sm);
    font-weight: var(--fw-medium);
    white-space: nowrap;
  }
  .choice button[aria-pressed='true'] {
    background: var(--primary);
    color: var(--on-primary);
  }
  .choice button:focus-visible {
    outline-offset: -4px;
  }
  .choice button[aria-pressed='true']:focus-visible {
    outline-color: var(--on-primary);
  }
  .dates {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--sp-3);
    margin-top: var(--sp-3);
  }
  .err {
    margin-top: var(--sp-1);
    color: var(--danger);
    font-size: var(--fs-sm);
  }
</style>
