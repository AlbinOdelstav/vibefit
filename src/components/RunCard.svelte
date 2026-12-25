<script lang="ts">
  import Icon from './ui/Icon.svelte';
  import type { Run } from '../lib/db/schema';
  import { runPath } from '../router.svelte';
  import { formatDay, formatDistance, formatDuration, formatPace } from '../lib/i18n/sv';

  let { run }: { run: Run } = $props();
</script>

<a class="card" href="#{runPath(run.id)}">
  <span class="main">
    <span class="sub">{formatDay(run.date, true)}</span>
    <span class="result num">{formatDistance(run.distanceM)} · {formatDuration(run.durationS)}</span>
    <span class="sub num">{formatPace(run.distanceM, run.durationS)}</span>
  </span>
  <Icon name="chevron" size={20} />
</a>

<style>
  .card {
    display: flex;
    align-items: center;
    gap: var(--sp-3);
    background: var(--surface);
    border-radius: var(--r-md);
    padding: var(--sp-3) var(--sp-4);
    margin-bottom: var(--sp-2);
    text-decoration: none;
  }
  .main {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
  }
  .result {
    font-size: var(--fs-lead);
    font-weight: var(--fw-semibold);
  }
  .sub {
    color: var(--text-2);
    font-size: var(--fs-sm);
  }
</style>
