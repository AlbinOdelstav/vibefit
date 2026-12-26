<script lang="ts">
  import { slide } from 'svelte/transition';
  import Icon from './ui/Icon.svelte';
  import type { Entry, Exercise } from '../lib/db/schema';
  import { exercisePath } from '../router.svelte';
  import { formatDay, formatSet, formatTotals } from '../lib/i18n/sv';

  interface Props {
    exercise: Exercise;
    last?: Entry;
    open: boolean;
    ontoggle: () => void;
  }
  let { exercise, last, open, ontoggle }: Props = $props();

  const uid = $props.id();
  const duration = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 200;
</script>

<!-- The whole row but the toggle is the link, so opening the exercise is one tap in both states. -->
<div class="row">
  <a class="main" href="#{exercisePath(exercise.id)}">
    <span class="name">{exercise.name}</span>
    {#if last && open}
      <div class="last" id="{uid}-last" transition:slide={{ duration }}>
        <span class="sub">{formatDay(last.date)}</span>
        <ol class="sets sub num" role="list">
          {#each last.sets as s, i (i)}<li>{formatSet(s)}</li>{/each}
        </ol>
        <span class="sub total num">{formatTotals(last.sets)}</span>
      </div>
    {/if}
  </a>
  {#if last}
    <button
      class={['toggle', { open }]}
      type="button"
      aria-label="Senaste passet, {exercise.name}"
      aria-expanded={open}
      aria-controls={open ? `${uid}-last` : undefined}
      onclick={ontoggle}
    >
      <span class="arrow"><Icon name="chevron" size={20} /></span>
    </button>
  {/if}
</div>

<style>
  .row {
    display: flex;
    border-bottom: 1px solid var(--hairline);
  }
  .main {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    padding: var(--sp-3) 0;
    text-decoration: none;
  }
  .main:active {
    background: var(--surface);
  }
  .name {
    display: flex;
    align-items: center;
    min-height: 2rem;
    font-size: var(--fs-lead);
    font-weight: var(--fw-medium);
    overflow-wrap: anywhere;
  }
  .last {
    display: flex;
    flex-direction: column;
  }
  .sub {
    color: var(--text-2);
    font-size: var(--fs-sm);
  }
  .total {
    margin-top: var(--sp-1);
    font-weight: var(--fw-medium);
  }
  .toggle {
    flex: none;
    display: flex;
    align-items: flex-start;
    justify-content: flex-end;
    width: var(--tap-lg);
    /* Puts the arrow level with the name, also when the row is open. */
    padding: 1.125rem 0;
    border: 0;
    background: none;
    color: var(--text-2);
  }
  .toggle:active {
    background: var(--surface);
  }
  .arrow {
    transform: rotate(90deg);
    transition: transform var(--t-base) var(--ease);
  }
  .open .arrow {
    transform: rotate(-90deg);
  }
</style>
