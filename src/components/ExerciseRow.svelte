<script lang="ts">
  import Icon from './ui/Icon.svelte';
  import type { Entry, Exercise } from '../lib/db/schema';
  import { exercisePath } from '../router.svelte';
  import { formatDay, formatSet, formatTotals } from '../lib/i18n/sv';

  let { exercise, last }: { exercise: Exercise; last?: Entry } = $props();
</script>

<a class="row" href="#{exercisePath(exercise.id)}">
  <div class="main">
    <span class="name">{exercise.name}</span>
    <span class="sub">{last ? formatDay(last.date) : 'Inga pass än'}</span>
    {#if last}
      <ol class="sets sub num" role="list">
        {#each last.sets as s, i (i)}<li>{formatSet(s)}</li>{/each}
      </ol>
      <span class="sub total num">{formatTotals(last.sets)}</span>
    {/if}
  </div>
  <Icon name="chevron" size={20} />
</a>

<style>
  .row {
    display: flex;
    align-items: center;
    gap: var(--sp-3);
    min-height: 4rem;
    padding: var(--sp-2) 0;
    text-decoration: none;
    border-bottom: 1px solid var(--hairline);
  }
  .main {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
  }
  .name {
    font-size: var(--fs-lead);
    font-weight: var(--fw-medium);
    overflow-wrap: anywhere;
  }
  .sub {
    color: var(--text-2);
    font-size: var(--fs-sm);
  }
  .total {
    margin-top: var(--sp-1);
    font-weight: var(--fw-medium);
  }
</style>
