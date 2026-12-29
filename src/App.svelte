<script lang="ts">
  import { onMount, tick } from 'svelte';
  import TabBar from './components/shell/TabBar.svelte';
  import ToastHost from './components/shell/ToastHost.svelte';
  import { router, navigate, TAB_ROUTES, type RouteName } from './router.svelte';
  import Exercises from './routes/Exercises.svelte';
  import Exercise from './routes/Exercise.svelte';
  import LogEntry from './routes/LogEntry.svelte';
  import Sessions from './routes/Sessions.svelte';
  import Runs from './routes/Runs.svelte';
  import LogRun from './routes/LogRun.svelte';
  import Settings from './routes/Settings.svelte';
  import EmptyState from './components/ui/EmptyState.svelte';

  const route = $derived(router.current);
  const showTabs = $derived(TAB_ROUTES.includes(route.name));
  const active = $derived(route.name === 'installningar' ? 'mer' : route.name === 'lopning' || route.name === 'pass' ? route.name : 'ovningar');

  let keyboardOpen = $state(false);

  const titles: Record<RouteName, string> = {
    ovningar: 'Övningar',
    ovning: 'Övning',
    logga: 'Logga pass',
    andra: 'Ändra pass',
    pass: 'Pass',
    lopning: 'Löpning',
    'logga-runda': 'Logga runda',
    'andra-runda': 'Ändra runda',
    installningar: 'Mer',
    okand: 'Hittades inte',
  };

  // Move focus to the page heading and set the document title after navigation
  $effect(() => {
    document.title = `${titles[route.name]} · VibeFit`;
    void route.path;
    window.scrollTo(0, 0);
    void tick().then(() => document.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true }));
  });

  onMount(() => {
    const onClick = (e: MouseEvent): void => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[href^="#/"]');
      if (!a) return;
      e.preventDefault();
      navigate(a.getAttribute('href')!.slice(1), { replace: a.hasAttribute('data-replace') });
    };
    document.addEventListener('click', onClick);

    const vv = window.visualViewport;
    const onResize = (): void => {
      if (vv) keyboardOpen = window.innerHeight - vv.height > 150;
    };
    vv?.addEventListener('resize', onResize);
    return () => {
      document.removeEventListener('click', onClick);
      vv?.removeEventListener('resize', onResize);
    };
  });
</script>

<div>
  {#key route.path}
    {#if route.name === 'ovningar'}
      <Exercises />
    {:else if route.name === 'ovning'}
      <Exercise id={route.id!} />
    {:else if route.name === 'logga'}
      <LogEntry exerciseId={route.id!} />
    {:else if route.name === 'andra'}
      <LogEntry entryId={route.id!} />
    {:else if route.name === 'pass'}
      <Sessions />
    {:else if route.name === 'lopning'}
      <Runs />
    {:else if route.name === 'logga-runda'}
      <LogRun />
    {:else if route.name === 'andra-runda'}
      <LogRun runId={route.id!} />
    {:else if route.name === 'installningar'}
      <Settings />
    {:else}
      <EmptyState title="Sidan finns inte" action={{ label: 'Till Övningar', onclick: () => navigate('/', { replace: true }) }} />
    {/if}
  {/key}
</div>

{#if showTabs && !keyboardOpen}
  <TabBar {active} />
{/if}
<ToastHost />
