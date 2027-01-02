<script lang="ts">
  import BodyMap from './BodyMap.svelte';
  import Icon from './ui/Icon.svelte';
  import type { Exercise } from '../lib/db/schema';
  import { musclesOf } from '../lib/muscles/guess';
  import { exercisePath } from '../router.svelte';

  interface Props {
    exercise: Exercise;
    /** opens the muscle choice; without it an unknown exercise links to its own page */
    onchoose?: () => void;
  }
  let { exercise, onchoose }: Props = $props();
  const muscles = $derived(musclesOf(exercise));
</script>

<div class="card">
  {#if muscles}
    <BodyMap trained={muscles} single />
  {:else if onchoose}
    <button type="button" class="choose" onclick={onchoose}>
      <span>Välj muskler för övningen</span>
      <Icon name="chevron" size={20} />
    </button>
  {:else}
    <a class="choose" href="#{exercisePath(exercise.id)}">
      <span>Välj muskler för övningen</span>
      <Icon name="chevron" size={20} />
    </a>
  {/if}
</div>

<style>
  .card {
    margin-bottom: var(--sp-3);
    background: var(--surface);
    border-radius: var(--r-md);
    overflow: hidden;
  }
  .choose {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--sp-3);
    width: 100%;
    min-height: var(--tap);
    padding: var(--sp-3) var(--sp-4);
    border: 0;
    background: none;
    color: var(--text-2);
    font-size: var(--fs-sm);
    text-align: left;
    text-decoration: none;
  }
  .choose:active {
    background: var(--surface-2);
  }
  /* The card clips, so the focus ring has to be drawn inside it. */
  .choose:focus-visible {
    outline-offset: -2px;
  }
</style>
