<script lang="ts">
  import Icon from './ui/Icon.svelte';
  import type { Exercise } from '../lib/db/schema';
  import { exercisePath } from '../router.svelte';
  import { formatMuscles, MUSCLES, type Muscle } from '../lib/muscles/muscles';

  interface Props {
    trained: Muscle[];
    /** exercises missing from the map because their muscles are not known */
    unknown?: Exercise[];
    /** one exercise: smaller, and without the list of everything it does not train */
    single?: boolean;
  }
  let { trained, unknown = [], single = false }: Props = $props();
  const rest = $derived(MUSCLES.filter((m) => !trained.includes(m)));

  // One half of a body 100 wide and 220 tall; the other half is the same paths mirrored around x = 50.
  const BODY =
    'M50 24H55.5C55.5 31 57 34 63 36.5C72 37.5 78 41 80.5 49C82 57 82 64 83 71C87 81 90 92 91.5 106C94 110 95 116 93 121C91 124.5 87.5 122.5 87 117L85.5 108C81 98 78 90 76 80C74 72 72 64 70.8 57C70.5 68 67 78 66.3 88C66.3 96 69 101 70.3 108C72.5 124 71 140 67 154C69 166 68.5 176 65 190L63.5 203C64 206 68 210 67 213H56.5C56 209 57 206 57 203C55 188 54 176 55.5 160C55 150 53 135 51 116L50 114Z';
  const SHOULDER = 'M68.5 39C75.5 39.5 79 44 80 52C80.3 56 80 59 79.3 62C77 57.5 73.5 54.5 70.5 51.5C68.5 47.5 67.8 43 68.5 39Z';
  const UPPER_ARM = 'M71.3 54.5C74.5 57 77.5 60.5 79.5 64.5C81 69 81.5 73 81.3 77.5C79.5 79 78.3 79 77 78.5C75.5 74 74.5 70 73.5 66C72.3 62 71.5 58 71.3 54.5Z';
  const FOREARM = 'M77.3 81C79 81 80.5 80.5 82.3 79.5C86.5 87 89 97 90 106L86.8 107C82.5 98 79.3 90 77.3 81Z';

  const FRONT: [Muscle, string][] = [
    ['traps', 'M56.2 31C57.5 34.8 61.5 36.8 67 37.8C63 39 58 39 53.5 38.8C55 36.5 56 34 56.2 31Z'],
    ['shoulders', SHOULDER],
    ['chest', 'M50.8 42C56 40 62 40 67 40.5C67 45.5 68 49.5 70 53C68 60.5 59 63 50.8 59.5Z'],
    ['biceps', UPPER_ARM],
    ['forearms', FOREARM],
    ['abs', 'M50.8 62L58.5 64Q60 64.4 60 66V71H50.8ZM50.8 72.5H60V80.5H50.8ZM50.8 82H60V90H50.8ZM50.8 91.5H60C60 99 56 106 50.8 111Z'],
    ['obliques', 'M61.5 64.5C64.5 63.5 67.3 61.5 69.5 58.5C69 69 65.5 78 65 88C65 94 66.5 98 67.7 102C64 100.5 61.5 97.5 61.5 92Z'],
    ['quads', 'M60.3 111C62.5 106.5 65.5 104 68.6 104C71.3 118 70 136 66.3 150C64 153.5 59 153.5 57.5 149C57.8 140 60.5 130 60.3 111Z'],
    ['adductors', 'M51.8 113.5C54.5 110.5 57.5 110 58.8 112.5C59.3 122 58.5 133 56.5 142C54 133 52.5 123 51.8 113.5Z'],
    ['calves', 'M64.3 159C68 167 67.5 178 63.5 191C62.3 180 62.3 169 64.3 159ZM57 159C59.3 168 59.5 178 58.8 189C56 178 55.3 168 57 159Z'],
  ];
  const BACK: [Muscle, string][] = [
    ['traps', 'M50.7 27H55C55.5 33.5 60 36.8 67.3 38.2C62 42 58.5 50 56.5 61L50.7 74Z'],
    ['shoulders', SHOULDER],
    ['back', 'M58.6 58C59.5 51 62.5 45.5 67.2 42C67.5 47 69 51 70 54.5C69.8 66 66.8 76 65.5 84.5C60 83 55 80 51.8 75.8L57.5 63Z'],
    ['triceps', UPPER_ARM],
    ['forearms', FOREARM],
    ['lowerBack', 'M50.7 77.5C55 82 60 85 65 86.3C65 91.5 65.8 95.5 67 98.8C61 97.8 55 100.5 50.7 105Z'],
    ['glutes', 'M50.7 108C55 101.5 62.5 99.5 68 100.8C70.8 108 71.3 115 69.8 121C64 126.5 54.5 126.5 50.7 120Z'],
    ['hamstrings', 'M52.3 125C58 128.5 65 128 69.7 124C70 134 68.7 144 66 153C63.5 149.5 60 149.5 57 154C55.8 144 53.7 134 52.3 125Z'],
    ['calves', 'M57 158C58.5 155 60 155 60.8 158C61.5 167 60.5 178 58.8 187C55.5 178 55 167 57 158ZM62.2 158C63 155 65 155 66 158C68.3 167 67.3 178 63.7 187C61.8 178 61.3 167 62.2 158Z'],
  ];
</script>

{#snippet half(muscles: [Muscle, string][])}
  <path class="body" d={BODY} />
  {#each muscles as [m, d] (m)}<path class={['muscle', { on: trained.includes(m) }]} data-muscle={m} {d} />{/each}
{/snippet}

{#snippet figure(muscles: [Muscle, string][], label: string)}
  <figure>
    <!-- The lists below say the same in words. -->
    <svg viewBox="4 2 92 214" aria-hidden="true" focusable="false">
      <ellipse class="body" cx="50" cy="15.5" rx="8.8" ry="11.5" />
      <g>{@render half(muscles)}</g>
      <g transform="translate(100 0) scale(-1 1)">{@render half(muscles)}</g>
    </svg>
    <figcaption>{label}</figcaption>
  </figure>
{/snippet}

<div class={['map', { single }]}>
  <div class="figures">
    {@render figure(FRONT, 'Fram')}
    {@render figure(BACK, 'Bak')}
  </div>
  <dl>
    {#if trained.length}
      <div><dt><span class="dot on"></span>{single ? 'Tränar' : 'Tränat'}</dt> <dd>{formatMuscles(trained)}</dd></div>
    {:else if single}
      <div><dt><span class="dot"></span>Inga muskler valda</dt></div>
    {/if}
    {#if rest.length && !single}
      <div><dt><span class="dot"></span>Inte tränat</dt> <dd>{formatMuscles(rest)}</dd></div>
    {/if}
  </dl>
</div>
{#each unknown as e (e.id)}
  <a href="#{exercisePath(e.id)}">
    <span>Välj muskler för {e.name}</span>
    <Icon name="chevron" size={20} />
  </a>
{/each}

<style>
  .map {
    border-top: 1px solid var(--hairline);
    padding: var(--sp-4);
  }
  a {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--sp-3);
    min-height: var(--tap);
    padding: var(--sp-3) var(--sp-4);
    border-top: 1px solid var(--hairline);
    color: var(--text-2);
    font-size: var(--fs-sm);
    text-decoration: none;
    overflow-wrap: anywhere;
  }
  a:active {
    background: var(--surface-2);
  }
  a:focus-visible {
    outline-offset: -2px;
  }
  .figures {
    display: flex;
    justify-content: center;
    gap: var(--sp-5);
  }
  figure {
    margin: 0;
    text-align: center;
  }
  svg {
    display: block;
    height: 15rem;
  }
  figcaption {
    margin-top: var(--sp-1);
    color: var(--text-3);
    font-size: var(--fs-caption);
  }
  .single {
    display: flex;
    align-items: center;
    gap: var(--sp-4);
    border-top: 0;
  }
  .single .figures {
    flex: none;
    gap: var(--sp-3);
  }
  .single svg {
    height: 10rem;
  }
  .single dl {
    flex: 1;
    min-width: 0;
    margin: 0;
  }
  .body {
    fill: var(--surface-2);
  }
  .muscle {
    fill: var(--muscle-off);
  }
  .muscle.on {
    fill: var(--accent);
  }
  dl {
    display: flex;
    flex-direction: column;
    gap: var(--sp-2);
    margin: var(--sp-4) 0 0;
    font-size: var(--fs-sm);
  }
  dt {
    display: flex;
    align-items: center;
    gap: var(--sp-2);
    font-weight: var(--fw-medium);
  }
  dd {
    margin: 0;
    color: var(--text-2);
  }
  .dot {
    width: 0.625rem;
    height: 0.625rem;
    border-radius: var(--r-pill);
    background: var(--muscle-off);
  }
  .dot.on {
    background: var(--accent);
  }
</style>
