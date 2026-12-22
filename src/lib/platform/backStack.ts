/** Stack of back-handlers: sheets, edit modes and selection modes register while active (top gets the press first). */
type Handler = () => void;

const stack: Handler[] = [];

export function pushBackHandler(fn: Handler): () => void {
  stack.push(fn);
  return () => {
    const i = stack.lastIndexOf(fn);
    if (i !== -1) stack.splice(i, 1);
  };
}

/** Returns true when a handler consumed the press. */
export function handleBackPress(): boolean {
  const top = stack[stack.length - 1];
  if (!top) return false;
  top();
  return true;
}
