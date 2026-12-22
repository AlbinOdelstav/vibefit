import { describe, expect, it } from 'vitest';
import { isValidDay, isValidSet, MAX_SETS, parseReps, parseWeight, validateForm } from '../../../src/lib/log/validate';
import { isDirty } from '../../../src/lib/log/draft';

describe('parseReps', () => {
  it.each([['1', 1], ['999', 999], [' 12 ', 12], ['007', 7]])('accepts %j', (raw, value) => {
    expect(parseReps(raw)).toEqual({ ok: true, value });
  });
  it.each(['0', '1000', '-1', '1.5', '1,5', 'tolv', '1e2', '0x10'])('rejects %j', (raw) => {
    expect(parseReps(raw)).toEqual({ ok: false, message: 'reps ska vara ett heltal mellan 1 och 999.' });
  });
  it('says when it is empty', () => {
    expect(parseReps('  ')).toEqual({ ok: false, message: 'fyll i antal reps.' });
  });
});

describe('parseWeight', () => {
  it.each([['22,5', 22.5], ['22.5', 22.5], ['22,25', 22.25], ['1000', 1000], [' 40 ', 40], ['0,5', 0.5]])('accepts %j', (raw, value) => {
    expect(parseWeight(raw)).toEqual({ ok: true, value });
  });
  it.each(['', '  ', '0', '0,0'])('%j means no weight', (raw) => {
    expect(parseWeight(raw)).toEqual({ ok: true, value: undefined });
  });
  it.each(['-5', 'abc', '2,', ',5', '2,5,5', '1e3', 'Infinity'])('rejects %j as not a number', (raw) => {
    expect(parseWeight(raw)).toMatchObject({ ok: false, message: 'vikten ska vara ett tal, till exempel 22,5.' });
  });
  it('rejects three decimals and more than 1000 kg', () => {
    expect(parseWeight('1,234')).toMatchObject({ ok: false, message: 'ange högst två decimaler.' });
    expect(parseWeight('1000,5')).toMatchObject({ ok: false, message: 'vikten får vara högst 1000 kg.' });
    expect(parseWeight('10000')).toMatchObject({ ok: false, message: 'vikten får vara högst 1000 kg.' });
  });
});

describe('dates and stored sets', () => {
  it('knows real calendar dates', () => {
    expect(isValidDay('2028-02-29')).toBe(true);
    for (const bad of ['2026-02-29', '2026-13-01', '2026-04-31', '2026-1-1', '', '0002-01-01', '2026-01-01T00:00']) expect(isValidDay(bad)).toBe(false);
  });
  it('checks the limits of a set', () => {
    expect(isValidSet({ reps: 5 })).toBe(true);
    expect(isValidSet({ reps: 5, weightKg: 1.15 })).toBe(true);
    for (const bad of [{ reps: 0 }, { reps: 1.5 }, { reps: 1000 }, { reps: 5, weightKg: 0 }, { reps: 5, weightKg: -1 }, { reps: 5, weightKg: 1001 }, { reps: 5, weightKg: 1.234 }]) {
      expect(isValidSet(bad)).toBe(false);
    }
  });
});

describe('validateForm', () => {
  it('returns sets without a weight key when the weight is empty', () => {
    const res = validateForm({ date: '2026-12-22', rows: [{ weight: '', reps: '12' }, { weight: '22,5', reps: '8' }] });
    expect(res).toEqual({ ok: true, date: '2026-12-22', sets: [{ reps: 12 }, { reps: 8, weightKg: 22.5 }] });
    expect(res.ok && 'weightKg' in res.sets[0]).toBe(false);
  });
  it('lists errors in field order with set numbers', () => {
    const res = validateForm({ date: '', rows: [{ weight: '', reps: '5' }, { weight: 'x', reps: '' }] });
    expect(res.ok).toBe(false);
    if (res.ok) return;
    expect(res.errors.map((e) => [e.index, e.field])).toEqual([[-1, 'date'], [1, 'weight'], [1, 'reps']]);
    expect(res.errors[2].message).toBe('Set 2: fyll i antal reps.');
  });
  it('does not ignore a blank row or an empty form', () => {
    expect(validateForm({ date: '2026-12-22', rows: [{ weight: '', reps: '5' }, { weight: '', reps: '' }] }).ok).toBe(false);
    expect(validateForm({ date: '2026-12-22', rows: [] }).ok).toBe(false);
    expect(validateForm({ date: '2026-12-22', rows: Array.from({ length: MAX_SETS + 1 }, () => ({ weight: '', reps: '1' })) }).ok).toBe(false);
  });
});

describe('isDirty', () => {
  const base = { date: '2026-12-22', rows: [{ weight: '', reps: '' }] };
  it('compares trimmed raw strings, date and row count', () => {
    expect(isDirty(base, { date: '2026-12-22', rows: [{ weight: ' ', reps: '' }] })).toBe(false);
    expect(isDirty(base, { ...base, date: '2026-12-21' })).toBe(true);
    expect(isDirty(base, { ...base, rows: [...base.rows, ...base.rows] })).toBe(true);
    expect(isDirty(base, { ...base, rows: [{ weight: '0', reps: '' }] })).toBe(true);
  });
});
