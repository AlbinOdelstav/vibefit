<script lang="ts">
  import type { Snippet } from 'svelte';
  import Icon, { type IconName } from './Icon.svelte';

  interface Props {
    tone?: 'info' | 'warn' | 'danger';
    icon?: IconName;
    actions?: Snippet;
    children: Snippet;
    role?: 'status' | 'alert';
  }
  let { tone = 'info', icon, actions, children, role }: Props = $props();
  const defaultIcon: Record<string, IconName> = { info: 'info', warn: 'warn', danger: 'warn' };
</script>

<div class="banner {tone}" {role}>
  <Icon name={icon ?? defaultIcon[tone]} />
  <div class="body">
    <div class="text">{@render children()}</div>
    {#if actions}<div class="actions">{@render actions()}</div>{/if}
  </div>
</div>

<style>
  .banner {
    display: flex;
    gap: var(--sp-3);
    padding: var(--sp-3) var(--sp-4);
    border-radius: var(--r-md);
    background: var(--surface);
    color: var(--text);
    margin-block: var(--sp-3);
  }
  .warn {
    background: var(--warn-bg);
  }
  .warn :global(svg) {
    color: var(--warn);
  }
  .danger {
    background: var(--danger-bg);
  }
  .danger :global(svg) {
    color: var(--danger);
  }
  .body {
    flex: 1;
    min-width: 0;
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--sp-2);
    margin-top: var(--sp-2);
  }
</style>
