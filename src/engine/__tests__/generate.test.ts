import { describe, expect, it } from 'vitest';
import { createSampleContext, DEMO_MONTH } from '../../data/sampleData';
import { generateRoster } from '../generate';
import type { EngineContext } from '../types';
import { cellKey } from '../types';

function makeBaseContext(): EngineContext {
  return {
    pods: [{ id: 'pod-1', name: 'Alpha', leadEmployeeId: 'e1' }],
    employees: [
      { id: 'e1', name: 'Diya', podId: 'pod-1', role: 'LEAD', preferredWeeklyOffDays: [0], active: true },
      { id: 'e2', name: 'Aarav', podId: 'pod-1', role: 'SPECIALIST', preferredWeeklyOffDays: [0], active: true },
      { id: 'e3', name: 'Kabir', podId: 'pod-1', role: 'SPECIALIST', preferredWeeklyOffDays: [2], active: true },
      { id: 'e4', name: 'Meera', podId: 'pod-1', role: 'SPECIALIST', preferredWeeklyOffDays: [4], active: true },
      { id: 'e5', name: 'Vikram', podId: 'pod-1', role: 'FLOATER', preferredWeeklyOffDays: [2], active: true },
    ],
    brands: [{ id: 'b-sole', name: 'Kora' }, { id: 'b-multi', name: 'Nyra' }, { id: 'b-365', name: 'Zest' }],
    processes: [
      { id: 'p-sole', brandId: 'b-sole', name: 'CS', calendarType: 'OFF_SUNDAY_AND_HOLIDAYS', minStaffDefault: 1, minStaffOverrides: {} },
      { id: 'p-multi', brandId: 'b-multi', name: 'CS', calendarType: 'ALL_365', minStaffDefault: 2, minStaffOverrides: {} },
      { id: 'p-365-sole', brandId: 'b-365', name: 'CS', calendarType: 'ALL_365', minStaffDefault: 1, minStaffOverrides: {} },
    ],
    assignments: [
      { employeeId: 'e1', processId: 'p-sole' }, { employeeId: 'e2', processId: 'p-multi' },
      { employeeId: 'e3', processId: 'p-multi' }, { employeeId: 'e4', processId: 'p-multi' },
    ],
    absences: [],
    holidays: [{ date: '2026-03-04', name: 'Holi' }],
  };
}

describe('generateRoster', () => {
  it('is deterministic for a given seed', () => {
    const ctx = makeBaseContext();
    const r1 = generateRoster('2026-03', ctx, { seed: 99 });
    const r2 = generateRoster('2026-03', ctx, { seed: 99 });
    expect(r1.roster.cells).toEqual(r2.roster.cells);
    expect(r1.issues).toEqual(r2.issues);
  });
  it('detects zero coverage and offers backups when sole-resource employee takes approved leave', () => {
    const ctx = makeBaseContext();
    ctx.absences.push({ id: 'abs-1', employeeId: 'e1', date: '2026-03-14', type: 'LEAVE', status: 'approved' });
    const res = generateRoster('2026-03', ctx, { seed: 42 });
    expect(res.roster.cells[cellKey('e1', '2026-03-14')]).toBe('L');
    const zeroErr = res.issues.find((i) => i.code === 'ZERO_COVERAGE' && i.processId === 'p-sole' && i.date === '2026-03-14');
    expect(zeroErr).toBeDefined();
    expect(zeroErr?.severity).toBe('ERROR');
    expect(zeroErr?.suggestedResolutions.some((r) => r.employeeId === 'e5')).toBe(true);
  });
  it('keeps multi-employee brand covered when 1 of 3 employees is absent (minStaff=2)', () => {
    const ctx = makeBaseContext();
    ctx.absences.push({ id: 'abs-2', employeeId: 'e2', date: '2026-03-10', type: 'LEAVE', status: 'approved' });
    const res = generateRoster('2026-03', ctx, { seed: 42 });
    const multiGap = res.issues.find((i) => i.processId === 'p-multi' && i.date === '2026-03-10' && (i.code === 'ZERO_COVERAGE' || i.code === 'BELOW_MINIMUM'));
    expect(multiGap).toBeUndefined();
  });
  it('applies public holidays only to processes that observe them', () => {
    const ctx = makeBaseContext();
    ctx.processes.push({ id: 'p-hol', brandId: 'b-sole', name: 'NDR', calendarType: 'ALL_EXCEPT_HOLIDAYS', minStaffDefault: 1, minStaffOverrides: {} });
    ctx.assignments.push({ employeeId: 'e5', processId: 'p-hol' });
    const res = generateRoster('2026-03', ctx, { seed: 42 });
    expect(res.roster.cells[cellKey('e1', '2026-03-04')]).toBe('H');
    expect(res.roster.cells[cellKey('e5', '2026-03-04')]).toBe('H');
    expect(res.roster.cells[cellKey('e2', '2026-03-04')]).not.toBe('H');
  });
  it('surfaces impossible-constraint conflict explicitly without failing silently', () => {
    const ctx = makeBaseContext();
    ctx.assignments.push({ employeeId: 'e5', processId: 'p-365-sole' });
    const res = generateRoster('2026-03', ctx, { seed: 42 });
    expect(res.decisionLog.find((d) => d.employeeId === 'e5' && d.category === 'CONFLICT')).toBeDefined();
    expect(res.issues.find((i) => i.employeeId === 'e5' && i.code === 'MAX_CONSECUTIVE_DAYS')?.severity).toBe('ERROR');
  });
  it('generates a valid explainable draft on the full 34-employee sample dataset', () => {
    const ctx = createSampleContext();
    const res = generateRoster(DEMO_MONTH, ctx, { seed: 42 });
    expect(ctx.employees.length).toBeGreaterThanOrEqual(32);
    expect(ctx.pods.length).toBe(5);
    expect(ctx.brands.length).toBe(20);
    expect(res.decisionLog.length).toBeGreaterThan(50);
    expect(res.coveragePct).toBeGreaterThan(90);
    expect(res.issues.some((i) => i.code === 'ZERO_COVERAGE' && i.brandId === 'brand-kora' && i.date === '2026-03-14')).toBe(true);
  });
});
