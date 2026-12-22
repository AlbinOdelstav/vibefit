<script lang="ts">
  import type { Snippet } from 'svelte';
  import Icon from './ui/Icon.svelte';
  import Spinner from './ui/Spinner.svelte';

  interface Props {
    label: string;
    onclick?: () => void;
    busy?: boolean;
    description?: string;
    error?: string;
    disabled?: boolean;
  }
  let { label, onclick, busy = false, description, error, disabled = false }: Props = $props();
</script>

{#snippet inner()}
  <span class="txt">
    <span class="lbl">{label}</span>
    {#if description}<span class="d">{description}</span>{/if}
    {#if error}<span class="e" role="alert">{error}</span>{/if}
  </span>
  {#if busy}<Spinner />{/if}
  {#if onclick}<Icon name="chevron" size={20} />{/if}
{/snippet}

{#if onclick}
  <button type="button" class="row" onclick={onclick} disabled={busy || disabled}>{@render inner()}</button>
{:else}
  <div class="row static">{@render inner()}</div>
{/if}

<style>
  .row {
    display: flex;
    align-items: center;
    gap: var(--sp-3);
    width: 100%;
    min-height: 3.5rem;
    padding: var(--sp-2) 0;
    border: 0;
    background: none;
    text-align: left;
    border-bottom: 1px solid var(--hairline);
  }
  .txt {
    flex: 1;
    display: flex;
    flex-direction: column;
    min-width: 0;
  }
  .lbl {
    font-size: var(--fs-lead);
  }
  .d {
    font-size: var(--fs-sm);
    color: var(--text-3);
  }
  .e {
    font-size: var(--fs-sm);
    color: var(--danger);
  }
</style>
