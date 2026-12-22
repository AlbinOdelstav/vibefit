/** Runs `fn` each time the app comes back to the foreground. Returns the unsubscribe function. */
export function onVisible(fn: () => void): () => void {
  const handler = (): void => {
    if (document.visibilityState === 'visible') fn();
  };
  document.addEventListener('visibilitychange', handler);
  return () => document.removeEventListener('visibilitychange', handler);
}
