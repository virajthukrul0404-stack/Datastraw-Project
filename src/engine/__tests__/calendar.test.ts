import { describe, expect, it } from 'vitest';
import { getDayOfWeek, getMonthDates, isProcessOperatingDay } from '../calendar';
import type { Process, PublicHoliday } from '../types';

const HOLIDAYS: PublicHoliday[] = [{ date: '2026-03-04', name: 'Holi' }];
const makeProcess = (calendarType: Process['calendarType']): Process => ({
  id: 'p1', brandId: 'b1', name: 'CS', calendarType, minStaffDefault: 1, minStaffOverrides: {},
});

describe('calendar helpers', () => {
  it('generates all dates in a month', () => {
    const dates = getMonthDates('2026-03');
    expect(dates).toHaveLength(31);
    expect(dates[0]).toBe('2026-03-01');
    expect(dates[30]).toBe('2026-03-31');
  });
  it('computes UTC-safe day of week (2026-03-01 is Sunday)', () => {
    expect(getDayOfWeek('2026-03-01')).toBe(0);
    expect(getDayOfWeek('2026-03-04')).toBe(3);
  });
  it('handles all three process calendar types on weekdays, Sundays, and holidays', () => {
    const p365 = makeProcess('ALL_365');
    const pExceptHol = makeProcess('ALL_EXCEPT_HOLIDAYS');
    const pOffSunHol = makeProcess('OFF_SUNDAY_AND_HOLIDAYS');
    expect(isProcessOperatingDay(p365, '2026-03-02', HOLIDAYS)).toBe(true);
    expect(isProcessOperatingDay(pExceptHol, '2026-03-02', HOLIDAYS)).toBe(true);
    expect(isProcessOperatingDay(pOffSunHol, '2026-03-02', HOLIDAYS)).toBe(true);
    expect(isProcessOperatingDay(p365, '2026-03-01', HOLIDAYS)).toBe(true);
    expect(isProcessOperatingDay(pExceptHol, '2026-03-01', HOLIDAYS)).toBe(true);
    expect(isProcessOperatingDay(pOffSunHol, '2026-03-01', HOLIDAYS)).toBe(false);
    expect(isProcessOperatingDay(p365, '2026-03-04', HOLIDAYS)).toBe(true);
    expect(isProcessOperatingDay(pExceptHol, '2026-03-04', HOLIDAYS)).toBe(false);
    expect(isProcessOperatingDay(pOffSunHol, '2026-03-04', HOLIDAYS)).toBe(false);
  });
});
