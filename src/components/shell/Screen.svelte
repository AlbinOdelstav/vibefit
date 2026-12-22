<script lang="ts">
  import type { Snippet } from 'svelte';
  import BottomDock from './BottomDock.svelte';

  interface Props {
    children: Snippet;
    dock?: Snippet;
    /** screens without their own TopBar get status-bar padding here */
    padTop?: boolean;
    aboveTabBar?: boolean;
  }
  let { children, dock, padTop = true, aboveTabBar = true }: Props = $props();
</script>

<main class="screen" class:pad-top={padTop}>
  {@render children()}
</main>
{#if dock}<BottomDock {aboveTabBar}>{@render dock()}</BottomDock>{/if}

<style>
  .screen {
    max-width: var(--content-max);
    margin-inline: auto;
    /* Tab bar and dock already include the navigation bar; screens with neither (or an empty
       dock) still need --safe-bottom so the last row can scroll clear of the phone's buttons. */
    padding: 0 calc(var(--page-x) + var(--safe-right)) calc(max(var(--tab-h, 0px) + var(--dock-h, 0px), var(--safe-bottom)) + var(--sp-5)) calc(var(--page-x) + var(--safe-left));
    min-height: 100dvh;
  }
  .pad-top {
    padding-top: calc(var(--safe-top) + var(--sp-5));
  }
</style>
