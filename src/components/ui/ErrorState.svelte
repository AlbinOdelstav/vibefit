<script lang="ts">
  import Button from './Button.svelte';

  interface Props {
    title: string;
    text?: string;
    onRetry?: () => void;
    retryLabel?: string;
    details?: string;
  }
  let { title, text, onRetry, retryLabel = 'Försök igen', details }: Props = $props();
  let showDetails = $state(false);
</script>

<div class="err" role="alert">
  <h2 class="serif">{title}</h2>
  {#if text}<p>{text}</p>{/if}
  {#if onRetry}<div class="act"><Button variant="primary" onclick={onRetry}>{retryLabel}</Button></div>{/if}
  {#if details}
    <button type="button" class="textlink" onclick={() => (showDetails = !showDetails)} aria-expanded={showDetails}>Visa detaljer</button>
    {#if showDetails}<pre>{details}</pre>{/if}
  {/if}
</div>

<style>
  .err {
    padding: var(--sp-6) 0;
  }
  h2 {
    font-size: var(--fs-title);
    font-weight: var(--fw-medium);
    margin-bottom: var(--sp-2);
  }
  .act {
    margin-top: var(--sp-4);
  }
  pre {
    white-space: pre-wrap;
    word-break: break-word;
    font-size: var(--fs-sm);
    background: var(--surface);
    padding: var(--sp-3);
    border-radius: var(--r-sm);
  }
</style>
