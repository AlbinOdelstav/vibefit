<script lang="ts">
  import Icon, { type IconName } from './Icon.svelte';

  interface Props {
    label: string;
    icon: IconName;
    onclick?: (e: MouseEvent) => void;
    size?: number;
    disabled?: boolean;
    [key: string]: unknown;
  }
  let { label, icon, onclick, size = 48, disabled = false, ...rest }: Props = $props();
</script>

<button class="ib" type="button" aria-label={label} {disabled} {onclick} style:width="{size / 16}rem" style:height="{size / 16}rem" {...rest}>
  <Icon name={icon} />
</button>

<style>
  .ib {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: none;
    min-height: 0;
    padding: 0;
    border: 0;
    border-radius: var(--r-pill);
    background: transparent;
    color: var(--text);
  }
  .ib:active:not(:disabled) {
    background: var(--surface-2);
  }
  .ib:disabled {
    color: var(--decor);
  }
</style>
