<script lang="ts">
  import Field from './ui/Field.svelte';
  import IconButton from './ui/IconButton.svelte';

  interface Props {
    n: number;
    weight: string;
    reps: string;
    last: boolean;
    removable: boolean;
    weightError?: string;
    repsError?: string;
    onenter: (field: 'weight' | 'reps') => void;
    onremove: () => void;
  }
  let { n, weight = $bindable(), reps = $bindable(), last, removable, weightError, repsError, onenter, onremove }: Props = $props();
  const uid = `s${Math.random().toString(36).slice(2, 8)}`;
</script>

<div class="setrow">
  <span class="n num" aria-hidden="true">{n}</span>
  <Field
    hideLabel
    label="Set {n}, vikt i kg"
    inputmode="decimal"
    enterkeyhint="next"
    maxlength={7}
    selectOnFocus
    bind:value={weight}
    invalid={!!weightError}
    describedby={weightError ? `${uid}-w` : undefined}
    onenter={() => onenter('weight')}
  />
  <Field
    hideLabel
    label="Set {n}, reps"
    inputmode="numeric"
    enterkeyhint={last ? 'done' : 'next'}
    maxlength={3}
    selectOnFocus
    bind:value={reps}
    invalid={!!repsError}
    describedby={repsError ? `${uid}-r` : undefined}
    onenter={() => onenter('reps')}
  />
  <IconButton label="Ta bort set {n}" icon="close" disabled={!removable} onclick={onremove} data-remove="" />
  {#if weightError || repsError}
    <div class="errors">
      {#if weightError}<p id="{uid}-w">{weightError}</p>{/if}
      {#if repsError}<p id="{uid}-r">{repsError}</p>{/if}
    </div>
  {/if}
</div>

<style>
  .setrow {
    display: grid;
    grid-template-columns: 28px minmax(0, 1fr) minmax(0, 1fr) 48px;
    gap: 8px;
    align-items: center;
    margin-bottom: var(--sp-2);
    scroll-margin: 4rem 0 6rem;
  }
  .n {
    text-align: center;
    color: var(--text-2);
  }
  .setrow :global(input) {
    min-height: var(--tap-lg);
    padding: 0 var(--sp-1);
    font-size: var(--fs-sentence);
    text-align: center;
    font-variant-numeric: tabular-nums;
  }
  .errors {
    grid-column: 2 / -1;
    color: var(--danger);
    font-size: var(--fs-sm);
  }
</style>
