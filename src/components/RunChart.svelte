<script lang="ts">
  import LineChart from './LineChart.svelte';
  import type { Run } from '../lib/db/schema';
  import { formatDistance, formatDuration } from '../lib/i18n/sv';

  /** newest first */
  let { runs }: { runs: Run[] } = $props();

  type Metric = 'distance' | 'time';
  const CHOICES: { id: Metric; label: string }[] = [
    { id: 'distance', label: 'Längd' },
    { id: 'time', label: 'Tid' },
  ];
  let metric = $state<Metric>('distance');
  const time = $derived(metric === 'time');
  // Kilometres and minutes, so that the axis gets round numbers.
  const points = $derived([...runs].reverse().map((r) => ({ id: r.id, date: r.date, value: time ? r.durationS / 60 : r.distanceM / 1000 })));
</script>

<LineChart
  title={time ? 'Tid (min)' : 'Längd (km)'}
  {points}
  format={(v) => (time ? formatDuration(Math.round(v * 60)) : formatDistance(v * 1000))}
  noun="rundor"
  choices={CHOICES}
  chosen={metric}
  onchoose={(m) => (metric = m)}
/>
