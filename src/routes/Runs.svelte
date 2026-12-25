<script lang="ts">
  import { onMount } from 'svelte';
  import Screen from '../components/shell/Screen.svelte';
  import Button from '../components/ui/Button.svelte';
  import Banner from '../components/ui/Banner.svelte';
  import EmptyState from '../components/ui/EmptyState.svelte';
  import ErrorState from '../components/ui/ErrorState.svelte';
  import Spinner from '../components/ui/Spinner.svelte';
  import RunCard from '../components/RunCard.svelte';
  import RunChart from '../components/RunChart.svelte';
  import { onVisible } from '../lib/platform/visibility';
  import type { Run } from '../lib/db/schema';
  import { listRuns } from '../lib/db/runs';
  import { pruneRunDrafts, type StoredRunDraft } from '../lib/run/draft';
  import { NEW_RUN_PATH, navigate, runPath } from '../router.svelte';

  let runs = $state.raw<Run[]>([]);
  let draft = $state.raw<StoredRunDraft | undefined>();
  let loading = $state(true);
  let failed = $state(false);
  let slow = $state(false);

  async function load(): Promise<void> {
    const t = setTimeout(() => (slow = true), 150);
    try {
      runs = await listRuns();
      draft = pruneRunDrafts(new Set(runs.map((r) => r.id)));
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

  const logRun = (): void => navigate(NEW_RUN_PATH);
</script>

<Screen>
  <h1 class="screen-title" tabindex="-1">Löpning</h1>

  {#if loading}
    {#if slow}<div class="center"><Spinner label="Laddar" size={32} /></div>{/if}
  {:else if failed}
    <ErrorState title="Kunde inte läsa rundorna" onRetry={load} />
  {:else}
    {#if draft}
      <Banner tone="info" role="status">
        <p>Du har en osparad runda.</p>
        {#snippet actions()}
          <Button variant="secondary" block={false} onclick={() => navigate(draft?.runId === undefined ? NEW_RUN_PATH : runPath(draft.runId))}>Fortsätt</Button>
        {/snippet}
      </Banner>
    {/if}
    {#if runs.length === 0}
      <EmptyState title="Inga rundor än" text="Logga längd och tid så räknas tempot ut." action={{ label: 'Logga runda', onclick: logRun }} />
    {:else}
      {#if runs.length > 1}<RunChart {runs} />{/if}
      <h2 class="section-title">Historik</h2>
      {#each runs as r (r.id)}<RunCard run={r} />{/each}
    {/if}
  {/if}

  {#snippet dock()}
    {#if !loading && !failed && runs.length > 0}
      <Button variant="primary" size="lg" onclick={logRun}>Logga runda</Button>
    {/if}
  {/snippet}
</Screen>

<style>
  .center {
    display: flex;
    justify-content: center;
    padding: var(--sp-7) 0;
  }
</style>
