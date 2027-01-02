import Dexie, { type DBCore, type EntityTable } from 'dexie';
import { toPlain } from './plain';
import type { Equipment } from '../muscles/equipment';
import type { Muscle } from '../muscles/muscles';

export interface Exercise {
  id: string;
  name: string;
  /** normalised name, unique: see nameKeyOf */
  nameKey: string;
  /** chosen by the user; absent = guessed from the name, see musclesOf */
  muscles?: Muscle[];
  createdAt: string;
  updatedAt: string;
}

export interface WorkSet {
  reps: number;
  /** absent = no weight */
  weightKg?: number;
}

export interface Entry {
  id: string;
  exerciseId: string;
  /** local calendar day, YYYY-MM-DD */
  date: string;
  sets: WorkSet[];
  createdAt: string;
  updatedAt: string;
}

export interface Run {
  id: string;
  /** local calendar day, YYYY-MM-DD */
  date: string;
  /** whole metres */
  distanceM: number;
  /** whole seconds */
  durationS: number;
  createdAt: string;
  updatedAt: string;
}

export interface Settings {
  id: 'singleton';
  lastBackupAt?: string;
  /** what the user has to train with; absent = not chosen, so anything goes */
  equipment?: Equipment[];
  schemaVersion: 1;
}

export class VibeFitDB extends Dexie {
  exercises!: EntityTable<Exercise, 'id'>;
  entries!: EntityTable<Entry, 'id'>;
  runs!: EntityTable<Run, 'id'>;
  settings!: EntityTable<Settings, 'id'>;

  constructor(name = 'vibefit') {
    super(name);
    this.version(1).stores({
      exercises: 'id, &nameKey',
      entries: 'id, exerciseId, [exerciseId+date]',
      settings: 'id',
    });
    // Tables that are not listed are kept as they are.
    this.version(2).stores({ runs: 'id' });
    // Last line of defence: IndexedDB cannot clone Svelte $state proxies (DataCloneError), so every
    // written value is deep-copied to plain data first.
    this.use({
      stack: 'dbcore',
      name: 'toPlain',
      create: (down: DBCore): DBCore => ({
        ...down,
        table: (name) => {
          const table = down.table(name);
          return {
            ...table,
            mutate: (req) => {
              if ((req.type === 'add' || req.type === 'put') && req.values) {
                return table.mutate({ ...req, values: req.values.map(toPlain) });
              }
              return table.mutate(req);
            },
          };
        },
      }),
    });
  }
}

export const db = new VibeFitDB();

export function newId(): string {
  return crypto.randomUUID();
}
