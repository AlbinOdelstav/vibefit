<script lang="ts">
  import LineChart from './LineChart.svelte';
  import type { Entry } from '../lib/db/schema';
  import { loadMetric, saveMetric } from '../lib/history/metric';
  import { buildSeries, type Metric } from '../lib/history/series';
  import { formatNumber } from '../lib/i18n/sv';

  let { entries }: { entries: Entry[] } = $props();

  const CHOICES: { id: Metric; label: string }[] = [
    { id: 'kg', label: 'Vikt' },
    { id: 'reps', label: 'Reps' },
  ];
  let wanted = $state<Metric>(loadMetric());
  // Without weights there is only one graph, so there is nothing to choose.
  const canChoose = $derived(buildSeries(entries, 'kg').metric === 'kg');
  const series = $derived(buildSeries(entries, wanted));
  const kg = $derived(series.metric === 'kg');

  function choose(metric: Metric): void {
    wanted = metric;
    saveMetric(metric);
  }

  const format = (v: number): string => `${formatNumber(v)} ${kg ? 'kg' : 'reps'}`;
</script>

<LineChart
  title={kg ? 'Tyngsta set (kg)' : 'Totalt antal reps'}
  points={series.points}
  integer={!kg}
  {format}
  label={(p) => (kg ? `${format(p.value)} × ${p.reps}` : format(p.value))}
  noun="pass"
  choices={canChoose ? CHOICES : []}
  chosen={wanted}
  onchoose={choose}
  note={kg && series.omitted > 0 ? `${series.omitted} pass utan vikt visas inte` : undefined}
/>
