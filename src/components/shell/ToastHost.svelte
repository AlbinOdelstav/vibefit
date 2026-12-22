<script lang="ts">
  import { toasts } from '../../lib/state/toasts.svelte';
</script>

<div class="host" role="status" aria-live="polite">
  {#if toasts.current}
    {@const t = toasts.current}
    {#key t.id}
      <div class="toast fade-in" class:danger={t.tone === 'danger'}>
        <span>{t.text}</span>
        {#if t.action}
          <button type="button" class="act" onclick={() => { t.action?.onclick(); toasts.dismiss(t.id); }}>{t.action.label}</button>
        {/if}
      </div>
    {/key}
  {/if}
</div>

<style>
  .host {
    position: fixed;
    left: 0;
    right: 0;
    bottom: calc(max(var(--tab-h, 0px) + var(--dock-h, 0px), var(--safe-bottom)) + var(--sp-3));
    z-index: 30; /* under Sheet (40), so a toast never covers its buttons */
    display: flex;
    justify-content: center;
    padding: 0 var(--page-x);
    pointer-events: none;
  }
  .toast {
    pointer-events: auto;
    display: flex;
    align-items: center;
    gap: var(--sp-3);
    max-width: var(--content-max);
    background: var(--primary);
    color: var(--on-primary);
    padding: var(--sp-2) var(--sp-4);
    border-radius: var(--r-md);
    min-height: 3rem;
  }
  .toast.danger {
    background: var(--danger);
    color: var(--bg);
  }
  .act {
    border: 0;
    background: none;
    color: inherit;
    font-weight: var(--fw-semibold);
    text-decoration: underline;
    padding: 0 var(--sp-2);
    min-height: var(--tap);
  }
</style>
