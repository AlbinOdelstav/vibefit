<script lang="ts">
  import { untrack } from 'svelte';
  import Sheet from './ui/Sheet.svelte';
  import Button from './ui/Button.svelte';
  import Field from './ui/Field.svelte';
  import type { Exercise } from '../lib/db/schema';
  import { addExercise, cleanName, NAME_MAX, renameExercise, type NameError } from '../lib/db/exercises';
  import { toasts } from '../lib/state/toasts.svelte';

  interface Props {
    open?: boolean;
    /** the exercise to rename; undefined = create a new one */
    exercise?: Exercise;
    onsaved: (exercise: Exercise) => void;
    ondelete?: () => void;
  }
  let { open = $bindable(false), exercise, onsaved, ondelete }: Props = $props();

  let name = $state('');
  let error = $state('');
  let busy = $state(false);
  let input = $state<HTMLInputElement>();
  const errorId = 'name-error';

  $effect.pre(() => {
    if (!open) return;
    // Only opening resets the field: a reload behind the sheet must not overwrite what is being typed.
    name = untrack(() => exercise?.name) ?? '';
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
      const res = exercise ? await renameExercise(exercise.id, name) : await addExercise(name);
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
  .err {
    color: var(--danger);
    font-size: var(--fs-sm);
    margin-top: var(--sp-1);
  }
</style>
