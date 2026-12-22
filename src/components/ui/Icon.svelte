<script module lang="ts">
  export type IconName = 'back' | 'close' | 'chevron' | 'plus' | 'trash' | 'pencil' | 'warn' | 'info' | 'more' | 'dumbbell';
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
