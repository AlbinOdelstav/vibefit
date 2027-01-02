<script lang="ts">
  import { onMount, tick } from 'svelte';
  import Screen from '../components/shell/Screen.svelte';
  import TopBar from '../components/shell/TopBar.svelte';
  import Button from '../components/ui/Button.svelte';
  import IconButton from '../components/ui/IconButton.svelte';
  import Sheet from '../components/ui/Sheet.svelte';
  import EmptyState from '../components/ui/EmptyState.svelte';
  import ErrorState from '../components/ui/ErrorState.svelte';
  import Spinner from '../components/ui/Spinner.svelte';
  import EntryCard from '../components/EntryCard.svelte';
  import MuscleCard from '../components/MuscleCard.svelte';
  import ProgressChart from '../components/ProgressChart.svelte';
  import NameSheet from '../components/NameSheet.svelte';
  import { onVisible } from '../lib/platform/visibility';
  import { db, type Entry, type Exercise } from '../lib/db/schema';
  import { deleteExercise } from '../lib/db/exercises';
  import { listEntries } from '../lib/db/entries';
  import { clearExerciseDrafts } from '../lib/log/draft';
  import { leaveTo, logPath, navigate } from '../router.svelte';
  import { toasts } from '../lib/state/toasts.svelte';
  import { plural } from '../lib/i18n/sv';

  let { id }: { id: string } = $props();

  let exercise = $state.raw<Exercise | undefined>();
  let entries = $state.raw<Entry[]>([]);
  let loading = $state(true);
  let failed = $state(false);
  let slow = $state(false);
  let editOpen = $state(false);
  let deleteOpen = $state(false);
  let busy = $state(false);
  let heading = $state<HTMLHeadingElement>();

  async function load(): Promise<void> {
    const first = loading;
    const t = setTimeout(() => (slow = true), 150);
    try {
      [exercise, entries] = await Promise.all([db.exercises.get(id), listEntries(id)]);
      failed = false;
    } catch (e) {
      console.error(e);
      failed = true;
    } finally {
      clearTimeout(t);
      loading = false;
    }
    if (!first) return;
    await tick();
    heading?.focus({ preventScroll: true });
  }
  onMount(() => {
    void load();
    // The app may have been left open overnight, or changed elsewhere.
    return onVisible(() => void load());
  });

  async function remove(): Promise<void> {
    if (!exercise || busy) return;
    busy = true;
    const name = exercise.name;
    try {
      await deleteExercise(id);
      clearExerciseDrafts(id);
      deleteOpen = false;
      toasts.show({ text: `”${name}” är borttagen` });
      navigate('/', { replace: true });
    } catch (e) {
      console.error(e);
      deleteOpen = false;
      toasts.show({ text: 'Kunde inte ta bort övningen', tone: 'danger' });
      busy = false;
    }
  }
</script>

<Screen padTop={false}>
  <TopBar onBack={() => leaveTo('/')}>
    {#snippet actions()}
      {#if exercise && !failed}<IconButton label="Ändra eller ta bort" icon="pencil" onclick={() => (editOpen = true)} />{/if}
    {/snippet}
  </TopBar>

  {#if loading}
    {#if slow}<div class="center"><Spinner label="Laddar" size={32} /></div>{/if}
  {:else if failed}
    <ErrorState title="Kunde inte läsa övningen" onRetry={load} />
  {:else if !exercise}
    <EmptyState title="Övningen finns inte" action={{ label: 'Till Övningar', onclick: () => navigate('/', { replace: true }) }} />
  {:else}
    <h1 class="screen-title name" tabindex="-1" bind:this={heading}>{exercise.name}</h1>
    <MuscleCard {exercise} onchoose={() => (editOpen = true)} />
    {#if entries.length === 0}
      <EmptyState title="Inga pass än" text="Logga ditt första pass så syns historiken här." />
    {:else}
      {#if entries.length === 1}
        <p class="single">Logga ett pass till för att se en graf</p>
      {:else}
        <ProgressChart {entries} />
      {/if}
      <h2 class="section-title">Historik</h2>
      {#each entries as e (e.id)}<EntryCard entry={e} />{/each}
    {/if}
  {/if}

  {#snippet dock()}
    {#if !loading && !failed && exercise}
      <Button variant="primary" size="lg" onclick={() => navigate(logPath(id))}>Logga pass</Button>
    {/if}
  {/snippet}
</Screen>

<NameSheet bind:open={editOpen} {exercise} onsaved={(e) => (exercise = e)} ondelete={() => (deleteOpen = true)} />

<Sheet bind:open={deleteOpen} title="Ta bort övningen?">
  {#if entries.length}
    <p>”{exercise?.name}” och {entries.length} {plural(entries.length, 'loggat pass', 'loggade pass')} tas bort. Det går inte att ångra, utom från en säkerhetskopia.</p>
  {:else}
    <p>”{exercise?.name}” tas bort. Det går inte att ångra.</p>
  {/if}
  {#snippet actions()}
    <Button variant="secondary" data-autofocus onclick={() => (deleteOpen = false)}>Avbryt</Button>
    <Button variant="danger-fill" disabled={busy} onclick={remove}>Ta bort</Button>
  {/snippet}
</Sheet>

<style>
  .name {
    margin: var(--sp-4) 0 var(--sp-2);
    overflow-wrap: anywhere;
  }
  .single {
    background: var(--surface);
    border-radius: var(--r-md);
    padding: var(--sp-4);
    text-align: center;
    color: var(--text-2);
  }
  .center {
    display: flex;
    justify-content: center;
    padding: var(--sp-7) 0;
  }
</style>
