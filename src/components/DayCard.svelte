<script lang="ts">
  import { slide } from 'svelte/transition';
  import Icon from './ui/Icon.svelte';
  import BodyMap from './BodyMap.svelte';
  import FullBody from './FullBody.svelte';
  import type { Exercise } from '../lib/db/schema';
  import type { Equipment } from '../lib/muscles/equipment';
  import type { TrainingDay } from '../lib/history/days';
  import { entryPath, runPath } from '../router.svelte';
  import { formatDay, formatDistance, formatDuration, formatPace, formatSet, plural } from '../lib/i18n/sv';

  interface Props {
    day: TrainingDay;
    /** everything the user can do, for the suggestions */
    exercises: Exercise[];
    equipment: readonly Equipment[];
    onadd: (name: string) => void;
    open: boolean;
    ontoggle: () => void;
  }
  let { day, exercises, equipment, onadd, open, ontoggle }: Props = $props();

  const uid = $props.id();
  const duration = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 200;

  // The same exercise can be logged twice in a day.
  const names = $derived([...new Set(day.items.map((i) => i.name))]);
  const sets = $derived(day.items.reduce((sum, i) => sum + i.entry.sets.length, 0));
  const overview = $derived([...names, ...day.runs.map((r) => `Löpning ${formatDistance(r.distanceM)}`)].join(', '));
</script>

<section class="card">
  <button type="button" aria-expanded={open} aria-controls={open ? `${uid}-items` : undefined} onclick={ontoggle}>
    <span class="main">
      <span class="date">{formatDay(day.date, true)}</span>
      {#if names.length}<span class="sub num">{names.length} {plural(names.length, 'övning', 'övningar')} · {sets} set</span>{/if}
      {#if !open}<span class="overview">{overview}</span>{/if}
    </span>
    <span class={['arrow', { open }]}><Icon name="chevron" size={20} /></span>
  </button>
  {#if open}
    <div id="{uid}-items" transition:slide={{ duration }}>
      <BodyMap trained={day.muscles} unknown={day.unknown} />
      <FullBody trained={day.muscles} {exercises} {equipment} {onadd} />
      {#each day.items as { entry, name } (entry.id)}
        <a href="#{entryPath(entry.id)}">
          <span class="main">
            <span class="name">{name}</span>
            <ol class="sets sub num" role="list">
              {#each entry.sets as s, i (i)}<li>{formatSet(s)}</li>{/each}
            </ol>
          </span>
          <Icon name="chevron" size={20} />
        </a>
      {/each}
      {#each day.runs as r (r.id)}
        <a href="#{runPath(r.id)}">
          <span class="main">
            <span class="name">Löpning</span>
            <span class="sub num">{formatDistance(r.distanceM)} · {formatDuration(r.durationS)}</span>
            <span class="sub num">{formatPace(r.distanceM, r.durationS)}</span>
          </span>
          <Icon name="chevron" size={20} />
        </a>
      {/each}
    </div>
  {/if}
</section>

<style>
  .card {
    background: var(--surface);
    border-radius: var(--r-md);
    margin-bottom: var(--sp-2);
    overflow: hidden;
  }
  button,
  a {
    display: flex;
    align-items: flex-start;
    gap: var(--sp-3);
    width: 100%;
    padding: var(--sp-3) var(--sp-4);
    text-align: left;
    text-decoration: none;
  }
  button {
    border: 0;
    background: none;
  }
  a {
    border-top: 1px solid var(--hairline);
  }
  button:active,
  a:active {
    background: var(--surface-2);
  }
  /* The card clips, so the focus ring has to be drawn inside it. */
  button:focus-visible,
  a:focus-visible {
    outline-offset: -2px;
  }
  .main {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    overflow-wrap: anywhere;
  }
  .date {
    font-size: var(--fs-lead);
    font-weight: var(--fw-semibold);
  }
  .name {
    font-weight: var(--fw-medium);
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
</style>
