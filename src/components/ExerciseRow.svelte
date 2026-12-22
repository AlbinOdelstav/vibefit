<script lang="ts">
  import Icon from './ui/Icon.svelte';
  import type { Entry, Exercise } from '../lib/db/schema';
  import { exercisePath } from '../router.svelte';
  import { formatDay, formatSet } from '../lib/i18n/sv';

  let { exercise, last }: { exercise: Exercise; last?: Entry } = $props();
  const summary = $derived(last ? [formatDay(last.date), ...last.sets.map(formatSet)].join(' · ') : 'Inga pass än');
</script>

<a class="row" href="#{exercisePath(exercise.id)}">
  <span class="main">
    <span class="name">{exercise.name}</span>
    <span class="sub num">{summary}</span>
  </span>
  <Icon name="chevron" size={20} />
</a>

<style>
  .row {
    display: flex;
    align-items: center;
    gap: var(--sp-3);
    min-height: 4rem;
    padding: var(--sp-2) 0;
    text-decoration: none;
    border-bottom: 1px solid var(--hairline);
  }
  .main {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
  }
  .name {
    font-size: var(--fs-lead);
    font-weight: var(--fw-medium);
    overflow-wrap: anywhere;
  }
  .sub {
    color: var(--text-2);
    font-size: var(--fs-sm);
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
</style>
