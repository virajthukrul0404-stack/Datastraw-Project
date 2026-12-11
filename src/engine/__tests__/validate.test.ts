import { describe, expect, it } from 'vitest';
import { generateRoster } from '../generate';
import type { EngineContext } from '../types';
import { cellKey } from '../types';
import { revalidateIncremental, validateRoster } from '../validate';

function makeContext(): EngineContext {
  return {
    pods: [{ id: 'pod-1', name: 'Alpha', leadEmployeeId: 'e1' }],
    employees: [
      { id: 'e1', name: 'Diya', podId: 'pod-1', role: 'LEAD', preferredWeeklyOffDays: [0], active: true },
      { id: 'e2', name: 'Vikram', podId: 'pod-1', role: 'FLOATER', preferredWeeklyOffDays: [6], active: true },
    ],
    brands: [{ id: 'b1', name: 'Kora' }],
    processes: [{ id: 'p1', brandId: 'b1', name: 'CS', calendarType: 'OFF_SUNDAY_AND_HOLIDAYS', minStaffDefault: 1, minStaffOverrides: {} }],
    assignments: [{ employeeId: 'e1', processId: 'p1' }],
    absences: [{ id: 'pending-1', employeeId: 'e1', date: '2026-03-17', type: 'LEAVE', status: 'pending' }],
    holidays: [],
  };
}

describe('validateRoster and revalidateIncremental', () => {
  it('flags pending leave on a critical day as WARNING', () => {
    const ctx = makeContext();
    const { roster, issues } = generateRoster('2026-03', ctx, { seed: 7 });
    const pendingWarn = issues.find((i) => i.code === 'PENDING_LEAVE_CRITICAL' && i.employeeId === 'e1' && i.date === '2026-03-17');
    expect(pendingWarn?.severity).toBe('WARNING');
    expect(roster.cells[cellKey('e1', '2026-03-17')]).toBe('W');
  });
  it('computes exact created/resolved deltas on incremental revalidation', () => {
    const ctx = makeContext();
    const { roster: prevRoster } = generateRoster('2026-03', ctx, { seed: 7 });
    const key = cellKey('e1', '2026-03-10');
    const nextRoster = { ...prevRoster, cells: { ...prevRoster.cells, [key]: 'L' as const } };
    const delta = revalidateIncremental(prevRoster, nextRoster, [key], ctx);
    expect(delta.created.some((i) => i.code === 'ZERO_COVERAGE' && i.date === '2026-03-10')).toBe(true);
    expect(delta.affectedProcessIds).toContain('p1');
    expect(delta.affectedBrandIds).toContain('b1');
    const revertDelta = revalidateIncremental(nextRoster, prevRoster, [key], ctx);
    expect(revertDelta.resolved.some((i) => i.code === 'ZERO_COVERAGE' && i.date === '2026-03-10')).toBe(true);
  });
  it('detects >6 consecutive working days error', () => {
    const ctx = makeContext();
    const { roster } = generateRoster('2026-03', ctx, { seed: 7 });
    const overworked = { ...roster, cells: { ...roster.cells } };
    for (let d = 1; d <= 10; d++) overworked.cells[cellKey('e1', `2026-03-${String(d).padStart(2, '0')}`)] = 'W';
    expect(validateRoster(overworked, ctx).issues.some((i) => i.code === 'MAX_CONSECUTIVE_DAYS' && i.employeeId === 'e1')).toBe(true);
  });
});
