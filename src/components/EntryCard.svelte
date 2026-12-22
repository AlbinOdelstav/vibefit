<script lang="ts">
  import Icon from './ui/Icon.svelte';
  import type { Entry } from '../lib/db/schema';
  import { entryPath } from '../router.svelte';
  import { formatDay, formatSet } from '../lib/i18n/sv';

  let { entry }: { entry: Entry } = $props();
</script>

<a class="card" href="#{entryPath(entry.id)}">
  <span class="head">
    <span class="date">{formatDay(entry.date, true)}</span>
    <Icon name="chevron" size={20} />
  </span>
  <ol class="sets num" role="list">
    {#each entry.sets as s, i (i)}<li>{formatSet(s)}</li>{/each}
  </ol>
</a>

<style>
  .card {
    display: block;
    background: var(--surface);
    border-radius: var(--r-md);
    padding: var(--sp-3) var(--sp-4);
    margin-bottom: var(--sp-2);
    text-decoration: none;
  }
  .head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--sp-3);
  }
  .date {
    font-weight: var(--fw-semibold);
  }
</style>
