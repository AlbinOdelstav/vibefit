/**
 * Deep-copies JSON-like data (objects, arrays, primitives, Dates) into plain values.
 * Works on Svelte $state proxies, which IndexedDB's structured clone (and structuredClone) reject.
 * Throws on anything that cannot be stored (functions, symbols, Sets/Maps, class instances).
 */
export function toPlain<T>(value: T): T {
  return copy(value, 0) as T;
}

function copy(v: unknown, depth: number): unknown {
  if (depth > 50) throw new TypeError('toPlain: structure too deep');
  if (v === null || v === undefined) return v;
  switch (typeof v) {
    case 'string':
    case 'number':
    case 'boolean':
    case 'bigint':
      return v;
    case 'object':
      break;
    default:
      throw new TypeError(`toPlain: cannot store a ${typeof v}`);
  }
  if (Array.isArray(v)) return v.map((x) => copy(x, depth + 1));
  if (v instanceof Date) return new Date(v.getTime());
  const proto = Object.getPrototypeOf(v) as unknown;
  if (proto !== Object.prototype && proto !== null) throw new TypeError('toPlain: unsupported object type');
  const out: Record<string, unknown> = {};
  for (const [k, x] of Object.entries(v as Record<string, unknown>)) out[k] = copy(x, depth + 1);
  return out;
}
