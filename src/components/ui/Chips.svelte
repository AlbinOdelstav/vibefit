<script lang="ts" generics="T extends string">
  interface Props {
    id?: string;
    label: string;
    options: readonly T[];
    names: Record<T, string>;
    selected: readonly T[];
    ontoggle: (option: T) => void;
  }
  let { id, label, options, names, selected, ontoggle }: Props = $props();
</script>

<div class="chips" {id} role="group" aria-label={label}>
  {#each options as o (o)}
    <button type="button" aria-pressed={selected.includes(o)} onclick={() => ontoggle(o)}>{names[o]}</button>
  {/each}
</div>

<style>
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: var(--sp-2);
    margin-top: var(--sp-2);
  }
  button {
    padding: 0 var(--sp-4);
    border: 1px solid var(--ctrl-border);
    border-radius: var(--r-pill);
    background: none;
    font-size: var(--fs-sm);
  }
  button[aria-pressed='true'] {
    border-color: var(--primary);
    background: var(--primary);
    color: var(--on-primary);
  }
</style>
