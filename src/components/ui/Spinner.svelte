<script lang="ts">
  let { label = '', size = 20 }: { label?: string; size?: number } = $props();
</script>

<span class="spin" role={label ? 'status' : undefined} aria-label={label || undefined} style:width="{size}px" style:height="{size}px"></span>

<style>
  .spin {
    display: inline-block;
    flex: none;
    border: 2px solid var(--hairline);
    border-top-color: var(--text);
    border-radius: 50%;
    animation: spin 0.8s linear infinite;
  }
  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .spin {
      animation-duration: 2.4s;
    }
  }
</style>
