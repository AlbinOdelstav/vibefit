import { describe, expect, it } from 'vitest';
import { formatTotals } from '../../src/lib/i18n/sv';

describe('formatTotals', () => {
  it.each([
    [[{ reps: 10, weightKg: 50 }, { reps: 10, weightKg: 50 }, { reps: 10, weightKg: 50 }], 'Totalt 3 set · 30 reps · 1\u00a0500 kg'],
    [[{ reps: 12 }, { reps: 8 }], 'Totalt 2 set · 20 reps'],
    [[{ reps: 5, weightKg: 22.5 }, { reps: 9 }], 'Totalt 2 set · 14 reps · 112,5 kg'],
    [[{ reps: 999, weightKg: 1000 }, { reps: 999, weightKg: 1000 }], 'Totalt 2 set · 1998 reps · 1\u00a0998\u00a0000 kg'],
    [[{ reps: 11, weightKg: 112.25 }], 'Totalt 1 set · 11 reps · 1\u00a0234,75 kg'],
    [[{ reps: 1, weightKg: 0.1 }, { reps: 1, weightKg: 0.2 }], 'Totalt 2 set · 2 reps · 0,3 kg'],
  ])('%j', (sets, expected) => expect(formatTotals(sets)).toBe(expected));
});
