import { afterEach, describe, expect, it } from 'vitest';
import { addDays, dayDiff, localDay } from '../../../src/lib/time/clock';
import { formatDay, formatFull, formatSet, formatShort } from '../../../src/lib/i18n/sv';
import { backupFileName } from '../../../src/lib/backup/export';
import { freezeClock, unfreezeClock } from '../helpers';

afterEach(unfreezeClock);

describe('local days', () => {
  it('starts the day at midnight local time', () => {
    expect(localDay(new Date(2026, 11, 22, 0, 30))).toBe('2026-12-22');
    expect(localDay(new Date(2026, 11, 22, 23, 59))).toBe('2026-12-22');
    expect(localDay(new Date(2027, 0, 1, 0, 0))).toBe('2027-01-01');
  });
  it('adds and compares days across months and DST', () => {
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
    expect(dayDiff('2026-03-28', '2026-03-30')).toBe(2);
  });
  it('formats dates relative to the local today, also just after midnight', () => {
    freezeClock(new Date(2026, 11, 22, 0, 30));
    expect(formatDay('2026-12-22')).toBe('I dag');
    expect(formatDay('2026-12-21')).toBe('I går');
    expect(formatDay('2026-12-15')).toBe('15 dec');
    expect(formatDay('2026-12-15', true)).toBe('tis 15 dec');
    expect(formatShort('2025-12-15')).toBe('15 dec 2025');
    expect(formatFull(new Date(2026, 11, 15))).toBe('15 dec 2026');
  });
  it('formats sets with decimal comma, weight first', () => {
    expect(formatSet({ reps: 8, weightKg: 22.5 })).toBe('22,5 kg × 8');
    expect(formatSet({ reps: 8, weightKg: 50 })).toBe('50 kg × 8');
    expect(formatSet({ reps: 8 })).toBe('8 reps');
  });
  it('names backup files by local date and time', () => {
    expect(backupFileName(new Date(2026, 11, 22, 0, 5))).toBe('vibefit-backup-2026-12-22-0005.json');
  });
});
