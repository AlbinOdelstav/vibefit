export type RouteName = 'ovningar' | 'ovning' | 'logga' | 'andra' | 'pass' | 'lopning' | 'logga-runda' | 'andra-runda' | 'installningar' | 'okand';

export interface Route {
  name: RouteName;
  /** exercise id (ovning, logga) entry id (andra) or run id (andra-runda) */
  id?: string;
  /** hash without '#', e.g. "/ovning/abc" */
  path: string;
}

export const TAB_ROUTES: RouteName[] = ['ovningar', 'ovning', 'pass', 'lopning', 'installningar'];

function decode(s: string): string {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}

export function parseRoute(hash: string): Route {
  const raw = hash.replace(/^#/, '') || '/';
  const segs = raw.split('?')[0].split('/').filter(Boolean);
  const path = raw.startsWith('/') ? raw : `/${raw}`;
  const [first, second, third] = segs;
  if (!first) return { name: 'ovningar', path };
  if (first === 'installningar' && segs.length === 1) return { name: 'installningar', path };
  if (first === 'ovning' && segs.length === 2) return { name: 'ovning', id: decode(second), path };
  if (first === 'ovning' && segs.length === 3 && third === 'logga') return { name: 'logga', id: decode(second), path };
  if (first === 'logg' && segs.length === 2) return { name: 'andra', id: decode(second), path };
  if (first === 'pass' && segs.length === 1) return { name: 'pass', path };
  if (first === 'lopning' && segs.length === 1) return { name: 'lopning', path };
  if (first === 'lopning' && segs.length === 2 && second === 'logga') return { name: 'logga-runda', path };
  if (first === 'runda' && segs.length === 2) return { name: 'andra-runda', id: decode(second), path };
  return { name: 'okand', path };
}

function currentDepth(): number {
  const d = (history.state as { d?: number } | null)?.d;
  return typeof d === 'number' ? d : 0;
}

class Router {
  current = $state<Route>(parseRoute(typeof location === 'undefined' ? '' : location.hash));
  /** number of pushed entries above the entry the app started on; > 0 means history.back() stays in the app */
  depth = $state(0);

  init(): void {
    if (history.state === null) history.replaceState({ d: 0 }, '');
    this.sync();
    const onChange = (): void => this.sync();
    window.addEventListener('popstate', onChange);
    window.addEventListener('hashchange', onChange);
  }

  sync(): void {
    this.current = parseRoute(location.hash);
    this.depth = currentDepth();
  }

  go(path: string, opts: { replace?: boolean } = {}): void {
    const target = path.startsWith('#') ? path.slice(1) : path;
    if (target === this.current.path && !opts.replace) return;
    if (opts.replace) history.replaceState({ d: this.depth }, '', `#${target}`);
    else history.pushState({ d: this.depth + 1 }, '', `#${target}`);
    this.sync();
  }

  back(): void {
    if (this.depth > 0) history.back();
    else this.go('/', { replace: true });
  }
}

export const router = new Router();
export const navigate = (path: string, opts?: { replace?: boolean }): void => router.go(path, opts);

export const exercisePath = (id: string): string => `/ovning/${encodeURIComponent(id)}`;
export const logPath = (exerciseId: string): string => `${exercisePath(exerciseId)}/logga`;
export const entryPath = (id: string): string => `/logg/${encodeURIComponent(id)}`;

export const RUNS_PATH = '/lopning';
export const NEW_RUN_PATH = '/lopning/logga';
export const runPath = (id: string): string => `/runda/${encodeURIComponent(id)}`;

/** Back to the previous page, or to `fallback` when the app was opened right here. */
export function leaveTo(fallback: string): void {
  if (router.depth > 0) router.back();
  else router.go(fallback, { replace: true });
}
