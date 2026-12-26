<script lang="ts">
  import { onMount } from 'svelte';
  import Screen from '../components/shell/Screen.svelte';
  import Button from '../components/ui/Button.svelte';
  import Banner from '../components/ui/Banner.svelte';
  import EmptyState from '../components/ui/EmptyState.svelte';
  import ErrorState from '../components/ui/ErrorState.svelte';
  import Spinner from '../components/ui/Spinner.svelte';
  import ExerciseRow from '../components/ExerciseRow.svelte';
  import NameSheet from '../components/NameSheet.svelte';
  import { onVisible } from '../lib/platform/visibility';
  import { db, type Entry, type Exercise } from '../lib/db/schema';
  import { sortByName } from '../lib/db/exercises';
  import { newestFirst } from '../lib/db/entries';
  import { newKey, pruneDrafts, type StoredDraft } from '../lib/log/draft';
  import { loadExpanded, saveExpanded } from '../lib/state/expanded';
  import { isValidDay } from '../lib/log/validate';
  import { entryPath, exercisePath, logPath, navigate } from '../router.svelte';
  import { formatDay } from '../lib/i18n/sv';

  let exercises = $state.raw<Exercise[]>([]);
  let last = $state.raw(new Map<string, Entry>());
  let draft = $state.raw<StoredDraft | undefined>();
  let loading = $state(true);
  let failed = $state(false);
  let slow = $state(false);
  let sheetOpen = $state(false);
  let expanded = $state.raw(loadExpanded());

  function toggle(id: string): void {
    const next = new Set(expanded);
    if (!next.delete(id)) next.add(id);
    expanded = next;
    saveExpanded(next);
  }

  async function load(): Promise<void> {
    const t = setTimeout(() => (slow = true), 150);
    try {
      const [list, entries] = await Promise.all([db.exercises.toArray(), db.entries.toArray()]);
      const newest = new Map<string, Entry>();
      for (const e of entries.sort(newestFirst)) if (!newest.has(e.exerciseId)) newest.set(e.exerciseId, e);
      draft = (await pruneDrafts())[0];
      exercises = sortByName(list);
      last = newest;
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

  const draftName = $derived(exercises.find((e) => e.id === draft?.exerciseId)?.name);

  function resume(): void {
    if (!draft) return;
    navigate(draft.key === newKey(draft.exerciseId) ? logPath(draft.exerciseId) : entryPath(draft.key.slice('andra:'.length)));
  }
</script>

<Screen>
  <h1 class="screen-title" tabindex="-1">Övningar</h1>

  {#if loading}
    {#if slow}<div class="center"><Spinner label="Laddar" size={32} /></div>{/if}
  {:else if failed}
    <ErrorState title="Kunde inte läsa övningarna" onRetry={load} />
  {:else}
    {#if draft}
      <Banner tone="info" role="status">
        <p>Du har ett osparat pass.</p>
        <p class="prose-sm what">{draftName}{isValidDay(draft.date) ? ` · ${formatDay(draft.date)}` : ''}</p>
        {#snippet actions()}<Button variant="secondary" block={false} onclick={resume}>Fortsätt</Button>{/snippet}
      </Banner>
    {/if}
    {#if exercises.length === 0}
      <EmptyState
        title="Inga övningar än"
        text="Lägg till en övning, till exempel det du ska träna i dag. Sedan loggar du set och reps."
        action={{ label: 'Lägg till övning', onclick: () => (sheetOpen = true) }}
      />
    {:else}
      <div class="list">
        {#each exercises as e (e.id)}<ExerciseRow exercise={e} last={last.get(e.id)} open={expanded.has(e.id)} ontoggle={() => toggle(e.id)} />{/each}
      </div>
    {/if}
  {/if}

  {#snippet dock()}
    {#if !loading && !failed && exercises.length > 0}
      <Button variant="primary" size="lg" onclick={() => (sheetOpen = true)}>Ny övning</Button>
    {/if}
  {/snippet}
</Screen>

<NameSheet bind:open={sheetOpen} onsaved={(e) => navigate(exercisePath(e.id))} />

<style>
  .list {
    margin-top: var(--sp-3);
  }
  .center {
    display: flex;
    justify-content: center;
    padding: var(--sp-7) 0;
  }
  .what {
    color: var(--text-2);
    overflow-wrap: anywhere;
  }
</style>
