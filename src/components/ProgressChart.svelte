<script lang="ts">
  import type { Entry } from '../lib/db/schema';
  import { loadMetric, saveMetric } from '../lib/history/metric';
  import { buildSeries, yAxis, type Metric, type Point } from '../lib/history/series';
  import { formatNumber, formatShort } from '../lib/i18n/sv';

  let { entries }: { entries: Entry[] } = $props();

  const CHOICES: { metric: Metric; label: string }[] = [
    { metric: 'kg', label: 'Vikt' },
    { metric: 'reps', label: 'Reps' },
  ];
  let wanted = $state<Metric>(loadMetric());
  // Without weights there is only one graph, so there is nothing to choose.
  const canChoose = $derived(buildSeries(entries, 'kg').metric === 'kg');
  const series = $derived(buildSeries(entries, wanted));

  function choose(metric: Metric): void {
    wanted = metric;
    saveMetric(metric);
  }

  const uid = `c${Math.random().toString(36).slice(2, 8)}`;
  let measured = $state(0);
  const W = $derived(measured || 328);

  const kg = $derived(series.metric === 'kg');
  const title = $derived(kg ? 'Tyngsta set (kg)' : 'Totalt antal reps');
  const points = $derived(series.points);
  const n = $derived(points.length);
  const axis = $derived(yAxis(points.map((p) => p.value), !kg));

  const x = (i: number): number => (n < 2 ? (44 + W - 8) / 2 : 50 + (i * (W - 8 - 44 - 12)) / (n - 1));
  const y = (v: number): number => 168 - ((v - axis.min) / (axis.max - axis.min)) * 136;

  const value = (v: number): string => `${formatNumber(v)} ${kg ? 'kg' : 'reps'}`;
  const label = (p: Point): string => (kg ? `${value(p.value)} × ${p.reps}` : value(p.value));

  const latest = $derived(points[n - 1]);
  const labelY = $derived.by(() => {
    const last = y(latest.value);
    // Line arriving from above: put the label under the point, if there is room.
    const fromAbove = n > 1 && last - y(points[n - 2].value) > 4;
    return fromAbove && last + 20 <= 164 ? last + 20 : last - 10;
  });
  const firstDate = $derived(formatShort(points[0].date));
  const lastDate = $derived(formatShort(latest.date));
  const desc = $derived(
    `${n} pass från ${firstDate} till ${lastDate}. Först ${value(points[0].value)}, senast ${value(latest.value)}, högst ${value(Math.max(...points.map((p) => p.value)))}.`,
  );
</script>

<section class="chart">
  <div class="head">
    <h2 class="section-title">{title}</h2>
    {#if canChoose}
      <div class="choice" role="group" aria-label="Visa i grafen">
        {#each CHOICES as c (c.metric)}
          <button type="button" aria-pressed={wanted === c.metric} onclick={() => choose(c.metric)}>{c.label}</button>
        {/each}
      </div>
    {/if}
  </div>
  <div bind:clientWidth={measured}>
    <svg width={W} height="200" viewBox="0 0 {W} 200" role="img" aria-labelledby="{uid}-t {uid}-d">
      <title id="{uid}-t">{title}</title>
      <desc id="{uid}-d">{desc}</desc>
      {#each axis.ticks as t (t)}
        <line class="grid" x1="44" x2={W - 8} y1={y(t)} y2={y(t)} />
        <text class="axis" x="38" y={y(t)} text-anchor="end" dominant-baseline="middle">{formatNumber(t)}</text>
      {/each}
      {#if firstDate === lastDate}
        <text class="axis" x={(44 + W - 8) / 2} y="190" text-anchor="middle">{firstDate}</text>
      {:else}
        <text class="axis" x="44" y="190" text-anchor="start">{firstDate}</text>
        <text class="axis" x={W - 8} y="190" text-anchor="end">{lastDate}</text>
      {/if}
      <polyline class="line" points={points.map((p, i) => `${x(i)},${y(p.value)}`).join(' ')} />
      {#if n <= 30}
        {#each points as p, i (p.id)}<circle class="dot" cx={x(i)} cy={y(p.value)} r="4" />{/each}
      {:else}
        <circle class="dot" cx={x(n - 1)} cy={y(latest.value)} r="5" />
      {/if}
      <text class="latest" x={Math.min(x(n - 1) + 4, W - 2)} y={labelY} text-anchor="end">{label(latest)}</text>
    </svg>
  </div>
  {#if kg && series.omitted > 0}<p class="prose-sm">{series.omitted} pass utan vikt visas inte</p>{/if}
</section>

<style>
  .chart {
    margin-bottom: var(--sp-4);
  }
  .head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--sp-3);
    margin: var(--sp-4) 0 var(--sp-2);
  }
  .head .section-title {
    margin: 0;
  }
  .choice {
    display: flex;
    flex: none;
    border: 1px solid var(--ctrl-border);
    border-radius: var(--r-md);
    overflow: hidden;
  }
  .choice button {
    min-width: 4rem;
    min-height: 2.75rem;
    padding: 0 var(--sp-3);
    border: 0;
    background: transparent;
    color: var(--text-2);
    font: inherit;
    font-size: var(--fs-sm);
    font-weight: var(--fw-medium);
  }
  .choice button[aria-pressed='true'] {
    background: var(--primary);
    color: var(--on-primary);
  }
  .choice button:focus-visible {
    outline: 2px solid var(--focus);
    outline-offset: -4px;
  }
  .choice button[aria-pressed='true']:focus-visible {
    outline-color: var(--on-primary);
  }
  svg {
    display: block;
    font-variant-numeric: tabular-nums;
  }
  .grid {
    stroke: var(--hairline);
    stroke-width: 1;
  }
  .axis {
    fill: var(--text-3);
    font-size: 13px;
  }
  .line {
    fill: none;
    stroke: var(--accent);
    stroke-width: 2.5;
    stroke-linejoin: round;
    stroke-linecap: round;
  }
  .dot {
    fill: var(--accent);
    stroke: var(--bg);
    stroke-width: 1.5;
  }
  .latest {
    fill: var(--text);
    font-size: 14px;
    font-weight: var(--fw-semibold);
    paint-order: stroke;
    stroke: var(--bg);
    stroke-width: 4;
  }
</style>
