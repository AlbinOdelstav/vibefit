<script lang="ts">
  import Button from './Button.svelte';

  interface Props {
    title: string;
    text?: string;
    action?: { label: string; onclick: () => void };
  }
  let { title, text, action }: Props = $props();
</script>

<div class="empty">
  <h2 class="serif">{title}</h2>
  {#if text}<p class="muted">{text}</p>{/if}
  {#if action}<div class="act"><Button variant="primary" size="lg" onclick={action.onclick}>{action.label}</Button></div>{/if}
</div>

<style>
  .empty {
    text-align: center;
    padding: var(--sp-7) var(--sp-4);
  }
  h2 {
    font-size: var(--fs-title);
    font-weight: var(--fw-medium);
    margin-bottom: var(--sp-2);
  }
  .act {
    margin-top: var(--sp-5);
  }
</style>
