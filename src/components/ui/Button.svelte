<script lang="ts">
  import type { Snippet } from 'svelte';
  import Spinner from './Spinner.svelte';

  interface Props {
    variant?: 'primary' | 'secondary' | 'text' | 'danger' | 'danger-fill';
    size?: 'md' | 'lg';
    loading?: boolean;
    disabled?: boolean;
    block?: boolean;
    onclick?: (e: MouseEvent) => void;
    children: Snippet;
    [key: string]: unknown;
  }
  let { variant = 'secondary', size = 'md', loading = false, disabled = false, block = true, onclick, children, ...rest }: Props = $props();
  const off = $derived(disabled || loading);
</script>

<div class="wrap" class:block>
  <button
    type="button"
    class="btn {variant} {size}"
    class:block
    aria-disabled={off || undefined}
    disabled={off}
    onclick={(e) => !off && onclick?.(e)}
    {...rest}
  >
    {#if loading}<Spinner />{/if}
    {@render children()}
  </button>
</div>

<style>
  .wrap {
    display: inline-flex;
    flex-direction: column;
    align-items: stretch;
  }
  .wrap.block {
    display: flex;
    width: 100%;
  }
  .btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: var(--sp-2);
    border-radius: var(--r-md);
    border: 1px solid transparent;
    padding: 0 var(--sp-5);
    min-height: var(--tap);
    font-size: var(--fs-lead);
    font-weight: var(--fw-medium);
    background: transparent;
    transition: background var(--t-fast) var(--ease);
  }
  .btn.lg {
    min-height: var(--tap-lg);
  }
  .btn.block {
    width: 100%;
  }
  .primary {
    background: var(--primary);
    color: var(--on-primary);
  }
  .primary:active:not(:disabled) {
    background: var(--primary-pressed);
  }
  .secondary {
    border-color: var(--ctrl-border);
    color: var(--text);
  }
  .secondary:active:not(:disabled) {
    background: var(--surface-2);
  }
  .text {
    color: var(--text);
    padding: 0 var(--sp-3);
  }
  .text:focus-visible {
    text-decoration: underline;
  }
  .text:active:not(:disabled) {
    background: var(--surface);
  }
  .danger {
    border-color: var(--danger);
    color: var(--danger);
  }
  .danger-fill {
    background: var(--danger);
    color: var(--bg);
  }
  .btn:disabled {
    background: var(--surface-2);
    color: var(--text-3);
    border-color: transparent;
  }
  .text:disabled {
    background: transparent;
  }
</style>
