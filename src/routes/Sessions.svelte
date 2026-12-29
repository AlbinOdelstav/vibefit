<script lang="ts">
  import { onMount } from 'svelte';
  import Screen from '../components/shell/Screen.svelte';
  import EmptyState from '../components/ui/EmptyState.svelte';
  import ErrorState from '../components/ui/ErrorState.svelte';
  import Spinner from '../components/ui/Spinner.svelte';
  import PeriodCard from '../components/PeriodCard.svelte';
  import DayCard from '../components/DayCard.svelte';
  import { onVisible } from '../lib/platform/visibility';
  import { db } from '../lib/db/schema';
  import { buildDays, type TrainingDay } from '../lib/history/days';
  import { DAYS_KEY, loadExpanded, saveExpanded } from '../lib/state/expanded';
  import { localDay, now } from '../lib/time/clock';
  import { navigate } from '../router.svelte';

  let days = $state.raw<TrainingDay[]>([]);
  let today = $state(localDay(now()));
  let loading = $state(true);
  let failed = $state(false);
  let slow = $state(false);
  let expanded = $state.raw(loadExpanded(DAYS_KEY));

  function toggle(date: string): void {
    const next = new Set(expanded);
    if (!next.delete(date)) next.add(date);
    expanded = next;
    saveExpanded(next, DAYS_KEY);
  }

  async function load(): Promise<void> {
    const t = setTimeout(() => (slow = true), 150);
    try {
      days = buildDays(...(await Promise.all([db.exercises.toArray(), db.entries.toArray(), db.runs.toArray()])));
      today = localDay(now());
      failed = false;
    } catch (e) {
      console.error(e);
      failed = true;
    } finally {
      clearTimeout(t);
      loading = false;
    }
  }
  onMount(() => {
    void load();
    // The app may have been left open overnight, or changed elsewhere.
    return onVisible(() => void load());
  });
</script>

<Screen>
  <h1 class="screen-title" tabindex="-1">Pass</h1>

  {#if loading}
    {#if slow}<div class="center"><Spinner label="Laddar" size={32} /></div>{/if}
  {:else if failed}
    <ErrorState title="Kunde inte läsa passen" onRetry={load} />
  {:else if days.length === 0}
    <EmptyState
      title="Inga pass än"
      text="Allt du loggar samma dag samlas här som ett pass."
      action={{ label: 'Till Övningar', onclick: () => navigate('/', { replace: true }) }}
    />
  {:else}
    <PeriodCard {days} {today} />
    <div class="list">
      {#each days as d (d.date)}<DayCard day={d} open={expanded.has(d.date)} ontoggle={() => toggle(d.date)} />{/each}
    </div>
  {/if}
</Screen>

<style>
  .list {
    margin-top: var(--sp-4);
  }
  .center {
    display: flex;
    justify-content: center;
    padding: var(--sp-7) 0;
  }
</style>
