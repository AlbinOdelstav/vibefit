<script lang="ts">
  import Sheet from './ui/Sheet.svelte';
  import Button from './ui/Button.svelte';
  import Chips from './ui/Chips.svelte';
  import { EQUIPMENT, EQUIPMENT_NAMES, type Equipment } from '../lib/muscles/equipment';

  interface Props {
    open?: boolean;
    equipment: readonly Equipment[];
    /** called for every tap */
    onchange: (equipment: Equipment[]) => void;
  }
  let { open = $bindable(false), equipment, onchange }: Props = $props();
</script>

<Sheet bind:open title="Dina redskap">
  <p>Övningarna som föreslås i dina pass anpassas efter det du har. Övningar utan redskap är alltid med.</p>
  <Chips
    label="Redskap"
    options={EQUIPMENT}
    names={EQUIPMENT_NAMES}
    selected={equipment}
    ontoggle={(e) => onchange(EQUIPMENT.filter((x) => (x === e) !== equipment.includes(x)))}
  />
  {#snippet actions()}
    <Button variant="primary" data-autofocus onclick={() => (open = false)}>Klar</Button>
  {/snippet}
</Sheet>
