<script lang="ts">
  import type { Snippet } from 'svelte';
  import { onDestroy, tick } from 'svelte';
  import { pushBackHandler } from '../../lib/platform/backStack';

  interface Props {
    open?: boolean;
    title: string;
    children: Snippet;
    actions?: Snippet;
    onclose?: () => void;
  }
  let { open = $bindable(false), title, children, actions, onclose }: Props = $props();

  let dialog = $state<HTMLDivElement>();
  let unregister: (() => void) | undefined;
  let opener: HTMLElement | null = null;

  function close(): void {
    open = false;
    onclose?.();
  }

  $effect(() => {
    if (open) {
      opener = document.activeElement as HTMLElement | null;
      unregister = pushBackHandler(close);
      void tick().then(() => {
        const target = dialog?.querySelector<HTMLElement>('[data-autofocus]') ?? dialog?.querySelector<HTMLElement>('button, [href], input, textarea');
        target?.focus();
      });
      return () => {
        unregister?.();
        unregister = undefined;
        opener?.focus?.();
      };
    }
  });
  onDestroy(() => unregister?.());

  function keydown(e: KeyboardEvent): void {
    if (e.key === 'Escape') {
      e.stopPropagation();
      close();
    } else if (e.key === 'Tab' && dialog) {
      const f = [...dialog.querySelectorAll<HTMLElement>('button:not([disabled]), [href], input, textarea, [tabindex]:not([tabindex="-1"])')];
      if (!f.length) return;
      const first = f[0];
      const last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  }
</script>

{#if open}
  <div class="scrim" role="presentation" onclick={close}></div>
  <div class="sheet" role="dialog" aria-modal="true" aria-label={title} tabindex="-1" bind:this={dialog} onkeydown={keydown}>
    <h2 class="serif title">{title}</h2>
    <div class="content">{@render children()}</div>
    {#if actions}<div class="actions">{@render actions()}</div>{/if}
  </div>
{/if}

<style>
  .scrim {
    position: fixed;
    inset: 0;
    background: var(--scrim);
    z-index: 40;
    animation: fade var(--t-base) var(--ease);
  }
  .sheet {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 41;
    margin-inline: auto;
    max-width: var(--content-max);
    max-height: 85dvh;
    overflow-y: auto;
    background: var(--bg);
    border-radius: 1.25rem 1.25rem 0 0;
    box-shadow: var(--shadow-sheet);
    padding: var(--sp-5) var(--page-x) calc(var(--sp-4) + var(--safe-bottom));
    animation: up var(--t-base) var(--ease);
    outline: none;
  }
  .title {
    font-size: var(--fs-title);
    font-weight: var(--fw-medium);
    margin-bottom: var(--sp-3);
  }
  .content {
    margin-bottom: var(--sp-4);
  }
  .actions {
    display: flex;
    flex-direction: column;
    gap: var(--sp-2);
  }
  @keyframes fade {
    from {
      opacity: 0;
    }
  }
  @keyframes up {
    from {
      transform: translateY(1.5rem);
      opacity: 0;
    }
  }
</style>
