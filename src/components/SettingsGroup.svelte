<script lang="ts">
  import type { Snippet } from 'svelte';

  let { title, help, children }: { title: string; help?: string; children: Snippet } = $props();
</script>

<section class="grp">
  <h2 class="section-title">{title}</h2>
  {#if help}<p class="prose-sm help">{help}</p>{/if}
  {@render children()}
</section>

<style>
  .help {
    margin-bottom: var(--sp-2);
  }
</style>
