<script lang="ts">
  import { slide } from 'svelte/transition';
  import Icon from './ui/Icon.svelte';
  import type { Exercise } from '../lib/db/schema';
  import type { Equipment } from '../lib/muscles/equipment';
  import { formatMuscles, MUSCLES, type Muscle } from '../lib/muscles/muscles';
  import { suggestExercises } from '../lib/muscles/suggest';
  import { exercisePath } from '../router.svelte';
  import { plural } from '../lib/i18n/sv';

  interface Props {
    trained: Muscle[];
    exercises: Exercise[];
    equipment: readonly Equipment[];
    /** a suggestion the user does not have yet */
    onadd: (name: string) => void;
  }
  let { trained, exercises, equipment, onadd }: Props = $props();

  const uid = $props.id();
  const duration = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 200;
  let open = $state(false);
  const suggestions = $derived(suggestExercises(trained, exercises, equipment));
  const missing = $derived(MUSCLES.filter((m) => !trained.includes(m)));
  const beyond = $derived(missing.filter((m) => !suggestions.some((s) => s.adds.includes(m))));
</script>

{#if missing.length}
  <div class="full">
    <button type="button" class="head" aria-expanded={open} aria-controls={open ? `${uid}-list` : undefined} onclick={() => (open = !open)}>
      <span class="main">
        <span class="title">Fyll hela kroppen</span>
        <span class="sub">
          {#if !suggestions.length}Inga förslag med dina redskap{:else}{suggestions.length} {plural(suggestions.length, 'övning', 'övningar')} tränar {beyond.length ? 'det mesta av resten' : 'resten'}{/if}
        </span>
      </span>
      <span class={['arrow', { open }]}><Icon name="chevron" size={20} /></span>
    </button>
    {#if open}
      <ul id="{uid}-list" role="list" transition:slide={{ duration }}>
        {#each suggestions as s (s.name)}
          <li>
            {#if s.exercise}
              <a class="item" href="#{exercisePath(s.exercise.id)}">{@render content(s.name, s.adds)}<Icon name="chevron" size={20} /></a>
            {:else}
              <button type="button" class="item" aria-label="Lägg till {s.name}, {formatMuscles(s.adds).toLowerCase()}" onclick={() => onadd(s.name)}>
                {@render content(s.name, s.adds)}<span class="add"><Icon name="plus" size={20} /></span>
              </button>
            {/if}
          </li>
        {/each}
        {#if beyond.length}<li class="beyond sub">Kräver fler redskap: {formatMuscles(beyond).toLowerCase()}</li>{/if}
      </ul>
    {/if}
  </div>
{/if}

{#snippet content(name: string, adds: Muscle[])}
  <span class="main">
    <span class="name">{name}</span>
    <span class="sub">{formatMuscles(adds)}</span>
  </span>
{/snippet}

<style>
  .full {
    margin: 0 var(--sp-4) var(--sp-4);
    border-radius: var(--r-md);
    background: var(--accent-soft);
    overflow: hidden;
  }
  .head,
  .item {
    display: flex;
    align-items: center;
    gap: var(--sp-3);
    width: 100%;
    min-height: var(--tap);
    padding: var(--sp-3) var(--sp-4);
    border: 0;
    background: none;
    text-align: left;
    text-decoration: none;
  }
  .head:active,
  .item:active {
    background: var(--surface-2);
  }
  /* The box clips, so the focus ring has to be drawn inside it. */
  .head:focus-visible,
  .item:focus-visible {
    outline-offset: -2px;
  }
  ul {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  li {
    border-top: 1px solid var(--hairline);
  }
  .main {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    overflow-wrap: anywhere;
  }
  .title {
    font-weight: var(--fw-semibold);
  }
  .name {
    font-weight: var(--fw-medium);
  }
  .sub {
    color: var(--text-2);
    font-size: var(--fs-sm);
  }
  .beyond {
    padding: var(--sp-3) var(--sp-4);
  }
  .add {
    color: var(--accent);
  }
  .arrow {
    transform: rotate(90deg);
    transition: transform var(--t-base) var(--ease);
  }
  .arrow.open {
    transform: rotate(-90deg);
  }
</style>
