<script module lang="ts">
  export type IconName = 'back' | 'close' | 'chevron' | 'plus' | 'trash' | 'pencil' | 'warn' | 'info' | 'more' | 'dumbbell' | 'calendar' | 'run' | 'swap';
</script>

<script lang="ts">
  interface Props {
    name: IconName;
    size?: number;
    label?: string;
    filled?: boolean;
  }
  let { name, size = 24, label, filled = false }: Props = $props();

  const paths: Record<IconName, string> = {
    swap: 'M4 8.5h15M15.5 5l3.5 3.5-3.5 3.5M20 15.5H5M8.5 12 5 15.5 8.5 19',
    more: 'M5 12h.01M12 12h.01M19 12h.01',
    back: 'M15 5l-7 7 7 7',
    close: 'M6 6l12 12M18 6 6 18',
    chevron: 'M9 5l7 7-7 7',
    plus: 'M12 5v14M5 12h14',
    trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6',
    pencil: 'M4 20l1-5L16 4l4 4L9 19l-5 1Z',
    warn: 'M12 4 3 20h18L12 4Zm0 6v5m0 3h.01',
    info: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 8v5m0-8h.01',
    dumbbell: 'M6.5 6.5v11M3.5 9v6M17.5 6.5v11M20.5 9v6M6.5 12h11',
    calendar: 'M4 6h16v14H4ZM4 10.5h16M8 3.5V6M16 3.5V6',
    run: 'M16 3a1.75 1.75 0 1 0 0 3.5A1.75 1.75 0 0 0 16 3ZM13.5 8.5 10.5 14l4 2.5-1 5M10.5 14l-2 3.5h-4M6.5 11.5 9 8l4.5.5 2.5 3h3',
  };
</script>

<svg
  width={size}
  height={size}
  viewBox="0 0 24 24"
  fill={filled ? 'currentColor' : 'none'}
  fill-opacity={filled ? 0.14 : 0}
  stroke="currentColor"
  stroke-width="1.75"
  stroke-linecap="round"
  stroke-linejoin="round"
  role={label ? 'img' : undefined}
  aria-label={label}
  aria-hidden={label ? undefined : 'true'}
  focusable="false"
>
  <path d={paths[name]} />
</svg>

<style>
  svg {
    flex: none;
    display: block;
  }
</style>
