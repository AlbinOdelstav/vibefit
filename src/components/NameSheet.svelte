<script lang="ts">
  import { untrack } from 'svelte';
  import Sheet from './ui/Sheet.svelte';
  import Button from './ui/Button.svelte';
  import Icon from './ui/Icon.svelte';
  import Chips from './ui/Chips.svelte';
  import Field from './ui/Field.svelte';
  import type { Exercise } from '../lib/db/schema';
  import { addExercise, cleanName, NAME_MAX, updateExercise, type NameError } from '../lib/db/exercises';
  import { formatMuscles, MUSCLE_NAMES, MUSCLES, type Muscle } from '../lib/muscles/muscles';
  import { guessMuscles } from '../lib/muscles/guess';
  import { toasts } from '../lib/state/toasts.svelte';

  interface Props {
    open?: boolean;
    /** the exercise to change; undefined = create a new one */
    exercise?: Exercise;
    /** filled in for a new one */
    initialName?: string;
    onsaved: (exercise: Exercise) => void;
    ondelete?: () => void;
  }
  let { open = $bindable(false), exercise, initialName = '', onsaved, ondelete }: Props = $props();

  let name = $state('');
  let error = $state('');
  /** undefined = follows the name as it is typed */
  let chosen = $state.raw<Muscle[] | undefined>();
  let choosing = $state(false);
  let busy = $state(false);
  let input = $state<HTMLInputElement>();
  const errorId = 'name-error';
  const uid = $props.id();
  const muscles = $derived(chosen ?? guessMuscles(name) ?? []);

  function toggle(m: Muscle): void {
    chosen = muscles.includes(m) ? muscles.filter((x) => x !== m) : [...muscles, m];
  }

  $effect.pre(() => {
    if (!open) return;
    // Only opening resets the field: a reload behind the sheet must not overwrite what is being typed.
    name = untrack(() => exercise?.name ?? initialName);
    chosen = untrack(() => exercise?.muscles);
    choosing = false;
    error = '';
  });

  const message = (reason: NameError): string =>
    reason === 'empty'
      ? 'Skriv ett namn på övningen.'
      : reason === 'tooLong'
        ? `Namnet får vara högst ${NAME_MAX} tecken.`
        : `Du har redan en övning som heter ”${cleanName(name)}”.`;

  async function save(): Promise<void> {
    if (busy) return;
    busy = true;
    error = '';
    try {
      const res = exercise ? await updateExercise(exercise.id, name, chosen) : await addExercise(name, chosen);
      if (!res.ok) {
        error = message(res.reason);
        input?.focus();
        return;
      }
      open = false;
      toasts.show({ text: exercise ? 'Sparat' : `”${res.exercise.name}” är tillagd` });
      onsaved(res.exercise);
    } catch (e) {
      console.error(e);
      error = 'Kunde inte spara. Försök igen.';
      input?.focus();
    } finally {
      busy = false;
    }
  }
</script>

<Sheet bind:open title={exercise ? 'Ändra övning' : 'Ny övning'}>
  <div class="form">
    <div>
      <Field
        label="Namn"
        bind:value={name}
        bind:el={input}
        maxlength={NAME_MAX}
        autofocus
        enterkeyhint="done"
        placeholder="Till exempel Bänkpress"
        invalid={!!error}
        describedby={error ? errorId : undefined}
        oninput={() => (error = '')}
        onenter={save}
      />
      {#if error}<p class="err" id={errorId} role="alert">{error}</p>{/if}
    </div>
    <div>
      <button type="button" class="muscles" aria-expanded={choosing} aria-controls={choosing ? `${uid}-muscles` : undefined} onclick={() => (choosing = !choosing)}>
        <span class="what">
          <span class="lbl">Muskler</span>
          <span>{muscles.length ? formatMuscles(muscles) : 'Inga valda'}</span>
        </span>
        <span class={['arrow', { open: choosing }]}><Icon name="chevron" size={20} /></span>
      </button>
      {#if choosing}
        <Chips id="{uid}-muscles" label="Muskler" options={MUSCLES} names={MUSCLE_NAMES} selected={muscles} ontoggle={toggle} />
      {/if}
    </div>
    {#if exercise}
      <Button variant="danger" onclick={() => { open = false; ondelete?.(); }}>Ta bort övningen</Button>
    {/if}
  </div>
  {#snippet actions()}
    <Button variant="primary" disabled={busy} onclick={save}>{exercise ? 'Spara' : 'Lägg till'}</Button>
    <Button variant="text" onclick={() => (open = false)}>Avbryt</Button>
  {/snippet}
</Sheet>

<style>
  .form {
    display: flex;
    flex-direction: column;
    gap: var(--sp-4);
  }
  .muscles {
    display: flex;
    align-items: center;
    gap: var(--sp-3);
    width: 100%;
    padding: 0;
    border: 0;
    background: none;
    text-align: left;
  }
  .what {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
  }
  .lbl {
    font-size: var(--fs-sm);
    color: var(--text-2);
  }
  .arrow {
    transform: rotate(90deg);
    transition: transform var(--t-base) var(--ease);
  }
  .arrow.open {
    transform: rotate(-90deg);
  }
  .err {
    color: var(--danger);
    font-size: var(--fs-sm);
    margin-top: var(--sp-1);
  }
</style>
