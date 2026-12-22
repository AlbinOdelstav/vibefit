import type { Metric } from './series';

const KEY = 'chart-metric';

/** What the graph last showed, so the choice is kept between exercises and restarts. */
export function loadMetric(): Metric {
  try {
    return localStorage.getItem(KEY) === 'reps' ? 'reps' : 'kg';
  } catch {
    return 'kg';
  }
}

export function saveMetric(metric: Metric): void {
  try {
    localStorage.setItem(KEY, metric);
  } catch {
    /* only a convenience */
  }
}
