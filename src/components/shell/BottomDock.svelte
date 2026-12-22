<script lang="ts">
  import type { Snippet } from 'svelte';

  let { children, aboveTabBar = true }: { children: Snippet; aboveTabBar?: boolean } = $props();
  let el = $state<HTMLDivElement>();
  let inner = $state<HTMLDivElement>();
  let empty = $state(false);

  // Hide the whole dock (border, padding) when the snippet renders nothing
  $effect(() => {
    if (!inner) return;
    const check = (): void => {
      empty = inner!.childElementCount === 0;
    };
    check();
    const mo = new MutationObserver(check);
    mo.observe(inner, { childList: true });
    return () => mo.disconnect();
  });

  $effect(() => {
    if (!el) return;
    const set = (): void => document.documentElement.style.setProperty('--dock-h', `${el!.offsetHeight}px`);
    set();
    const ro = new ResizeObserver(set);
    ro.observe(el);
    return () => {
      ro.disconnect();
      document.documentElement.style.setProperty('--dock-h', '0px');
    };
  });
</script>

<div class="dock" class:above={aboveTabBar} class:empty bind:this={el}>
  <div class="inner" bind:this={inner}>{@render children()}</div>
</div>

<style>
  .dock {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 15;
    background: var(--bg);
    border-top: 1px solid var(--hairline);
    padding: var(--sp-3) calc(var(--page-x) + var(--safe-right)) calc(var(--sp-3) + var(--safe-bottom)) calc(var(--page-x) + var(--safe-left));
  }
  .dock.empty {
    display: none;
  }
  .dock.above {
    bottom: var(--tab-h, 0px);
    /* The tab bar covers the navigation bar; on screens without one the dock must do it itself. */
    padding-bottom: calc(var(--sp-3) + max(0px, var(--safe-bottom) - var(--tab-h, 0px)));
  }
  .inner {
    max-width: var(--content-max);
    margin-inline: auto;
    display: flex;
    flex-direction: column;
    gap: var(--sp-2);
  }
</style>
