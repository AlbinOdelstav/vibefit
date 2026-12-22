<script lang="ts">
  import type { Snippet } from 'svelte';
  import IconButton from '../ui/IconButton.svelte';

  interface Props {
    title?: string;
    onBack?: () => void;
    backLabel?: string;
    actions?: Snippet;
    icon?: 'back' | 'close';
  }
  let { title, onBack, backLabel = 'Tillbaka', actions, icon = 'back' }: Props = $props();
</script>

<header>
  <div class="left">
    {#if onBack}<IconButton label={backLabel} {icon} onclick={onBack} />{/if}
  </div>
  <div class="title" aria-hidden="true">{title ?? ''}</div>
  <div class="right">{#if actions}{@render actions()}{/if}</div>
</header>

<style>
  header {
    position: sticky;
    top: 0;
    z-index: 10;
    display: flex;
    align-items: center;
    min-height: var(--topbar-h);
    padding: var(--safe-top) var(--page-x) 0;
    margin-inline: calc(var(--page-x) * -1);
    background: var(--bg);
    border-bottom: 1px solid var(--hairline);
    gap: var(--sp-2);
  }
  .left {
    flex: none;
    min-width: var(--tap);
    margin-left: calc(var(--sp-2) * -1);
  }
  .title {
    flex: 1;
    min-width: 0;
    font-family: var(--font-serif);
    font-size: var(--fs-lead);
    font-weight: var(--fw-medium);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .right {
    flex: none;
    display: flex;
    align-items: center;
    margin-right: calc(var(--sp-2) * -1);
  }
</style>
