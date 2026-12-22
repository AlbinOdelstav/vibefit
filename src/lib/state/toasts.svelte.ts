export interface ToastAction {
  label: string;
  onclick: () => void;
}
export interface ToastOptions {
  text: string;
  action?: ToastAction;
  duration?: number;
  tone?: 'default' | 'danger';
}

class Toasts {
  current = $state<(ToastOptions & { id: number }) | null>(null);
  private timer: ReturnType<typeof setTimeout> | undefined;
  private seq = 0;

  /** Max one toast at a time; a new one replaces the old. 4 s (6 s with an action). */
  show(opts: ToastOptions): void {
    clearTimeout(this.timer);
    const id = ++this.seq;
    this.current = { ...opts, id };
    this.timer = setTimeout(() => this.dismiss(id), opts.duration ?? (opts.action ? 6000 : 4000));
  }

  dismiss(id?: number): void {
    if (id !== undefined && this.current?.id !== id) return;
    clearTimeout(this.timer);
    this.current = null;
  }
}

export const toasts = new Toasts();
