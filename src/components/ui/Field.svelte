<script lang="ts">
  interface Props {
    label: string;
    value?: string;
    placeholder?: string;
    type?: string;
    inputmode?: 'text' | 'numeric' | 'decimal' | 'search' | 'none';
    error?: string;
    hideLabel?: boolean;
    enterkeyhint?: 'search' | 'done' | 'go' | 'next';
    autofocus?: boolean;
    onenter?: (e: KeyboardEvent) => void;
    /** red border + aria-invalid (also set by `error`) */
    invalid?: boolean;
    /** id of an element describing the input; `error` takes precedence */
    describedby?: string;
    selectOnFocus?: boolean;
    oninput?: () => void;
    maxlength?: number;
    el?: HTMLInputElement | undefined;
  }
  let {
    label,
    value = $bindable(''),
    placeholder = '',
    type = 'text',
    inputmode = 'text',
    error,
    hideLabel = false,
    enterkeyhint,
    autofocus = false,
    onenter,
    invalid = false,
    describedby,
    selectOnFocus = false,
    oninput,
    maxlength,
    el = $bindable(),
  }: Props = $props();
  const uid = `f${Math.random().toString(36).slice(2, 8)}`;

  const bad = $derived(invalid || !!error);
  const describes = $derived(error ? `${uid}-err` : describedby);

  function keydown(e: KeyboardEvent): void {
    if (e.key === 'Enter' && onenter) {
      e.preventDefault();
      onenter(e);
    }
  }
  function focused(): void {
    // Deferred: a select() during focus is undone by the click that caused it.
    if (selectOnFocus) setTimeout(() => el?.select(), 0);
  }
  function focusOnMount(node: HTMLElement): void {
    if (autofocus) node.focus();
  }
</script>

<div class="field">
  <label for={uid} class:sr-only={hideLabel}>{label}</label>
  <div class="box" class:err={bad}>
    <input
      id={uid}
      bind:value
      bind:this={el}
      {maxlength}
      {type}
      {inputmode}
      {placeholder}
      {enterkeyhint}
      use:focusOnMount
      onkeydown={keydown}
      onfocus={focused}
      {oninput}
      aria-invalid={bad ? 'true' : undefined}
      aria-describedby={describes}
      autocapitalize="none"
      autocomplete="off"
      autocorrect="off"
      spellcheck="false"
    />
  </div>
  {#if error}<p class="msg" id="{uid}-err">{error}</p>{/if}
</div>

<style>
  .field {
    display: flex;
    flex-direction: column;
    gap: var(--sp-1);
    min-width: 0;
  }
  label {
    font-size: var(--fs-sm);
    color: var(--text-2);
  }
  .box {
    display: flex;
    align-items: center;
    background: var(--surface);
    border: 1px solid var(--ctrl-border);
    border-radius: var(--r-sm);
  }
  .box:focus-within {
    border-color: var(--focus);
    box-shadow: 0 0 0 1px var(--focus);
  }
  .box.err {
    border-color: var(--danger);
  }
  input {
    flex: 1;
    min-width: 0;
    width: 100%;
    min-height: 3.25rem;
    border: 0;
    background: transparent;
    padding: 0 var(--sp-3);
    font-size: var(--fs-body);
    outline: none;
  }
  input::placeholder {
    color: var(--text-3);
  }
  .msg {
    font-size: var(--fs-sm);
    color: var(--danger);
  }
</style>
