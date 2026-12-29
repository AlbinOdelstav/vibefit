<script lang="ts">
  import Icon, { type IconName } from '../ui/Icon.svelte';
  import { sv } from '../../lib/i18n/sv';

  type Tab = 'ovningar' | 'pass' | 'lopning' | 'mer';
  let { active }: { active: Tab } = $props();

  const tabs: { id: Tab; href: string; label: string; icon: IconName }[] = [
    { id: 'ovningar', href: '#/', label: sv.tabs.ovningar, icon: 'dumbbell' },
    { id: 'pass', href: '#/pass', label: sv.tabs.pass, icon: 'calendar' },
    { id: 'lopning', href: '#/lopning', label: sv.tabs.lopning, icon: 'run' },
    { id: 'mer', href: '#/installningar', label: sv.tabs.mer, icon: 'more' },
  ];

  function arrow(e: KeyboardEvent): void {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    const links = [...(e.currentTarget as HTMLElement).querySelectorAll<HTMLElement>('a')];
    const i = links.indexOf(document.activeElement as HTMLElement);
    if (i === -1) return;
    e.preventDefault();
    links[(i + (e.key === 'ArrowRight' ? 1 : links.length - 1)) % links.length].focus();
  }

  // Reserve space for content/docks above the bar
  $effect(() => {
    document.documentElement.style.setProperty('--tab-h', 'calc(var(--tabbar-h) + var(--safe-bottom))');
    return () => document.documentElement.style.setProperty('--tab-h', '0px');
  });
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<nav aria-label="Huvudmeny" onkeydown={arrow}>
  {#each tabs as t (t.id)}
    <a href={t.href} data-replace aria-current={active === t.id ? 'page' : undefined} class:active={active === t.id}>
      <Icon name={t.icon} filled={active === t.id} />
      <span>{t.label}</span>
    </a>
  {/each}
</nav>

<style>
  nav {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 20;
    display: flex;
    height: calc(var(--tabbar-h) + var(--safe-bottom));
    padding: 0 var(--safe-right) var(--safe-bottom) var(--safe-left);
    background: var(--bg);
    border-top: 1px solid var(--hairline);
  }
  a {
    position: relative;
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 2px;
    text-decoration: none;
    color: var(--text-2);
    font-size: var(--fs-caption);
    white-space: nowrap;
  }
  a.active {
    color: var(--accent);
    font-weight: var(--fw-semibold);
  }
  a.active::before {
    content: '';
    position: absolute;
    top: -1px;
    left: 25%;
    right: 25%;
    height: 2px;
    background: var(--accent);
  }
</style>
