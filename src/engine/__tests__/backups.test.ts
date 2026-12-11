import { describe, expect, it } from 'vitest';
import { recommendBackups } from '../backups';
import { generateRoster } from '../generate';
import type { EngineContext } from '../types';
import { cellKey } from '../types';

describe('recommendBackups', () => {
  it('ranks Same Brand > Same Pod > Floater > Other Pod and excludes gap-creating candidates', () => {
    const ctx: EngineContext = {
      pods: [{ id: 'pod-a', name: 'Alpha', leadEmployeeId: 'e1' }, { id: 'pod-b', name: 'Beta', leadEmployeeId: 'e4' }],
      employees: [
        { id: 'e1', name: 'TargetOwner', podId: 'pod-a', role: 'SPECIALIST', preferredWeeklyOffDays: [0], active: true },
        { id: 'e2', name: 'SameBrandPeer', podId: 'pod-b', role: 'SPECIALIST', preferredWeeklyOffDays: [0], active: true },
        { id: 'e3', name: 'SamePodOff', podId: 'pod-a', role: 'SPECIALIST', preferredWeeklyOffDays: [0], active: true },
        { id: 'e4', name: 'BetaFloater', podId: 'pod-b', role: 'FLOATER', preferredWeeklyOffDays: [0], active: true },
        { id: 'e5', name: 'BusySpecialist', podId: 'pod-a', role: 'SPECIALIST', preferredWeeklyOffDays: [0], active: true },
        { id: 'e6', name: 'StretchedOff', podId: 'pod-a', role: 'SPECIALIST', preferredWeeklyOffDays: [2], active: true },
      ],
      brands: [{ id: 'b1', name: 'Kora' }, { id: 'b2', name: 'OtherBrand' }],
      processes: [
        { id: 'p1', brandId: 'b1', name: 'CS', calendarType: 'OFF_SUNDAY_AND_HOLIDAYS', minStaffDefault: 1, minStaffOverrides: {} },
        { id: 'p2', brandId: 'b1', name: 'NDR', calendarType: 'OFF_SUNDAY_AND_HOLIDAYS', minStaffDefault: 1, minStaffOverrides: {} },
        { id: 'p3', brandId: 'b2', name: 'CS', calendarType: 'OFF_SUNDAY_AND_HOLIDAYS', minStaffDefault: 1, minStaffOverrides: {} },
      ],
      assignments: [{ employeeId: 'e1', processId: 'p1' }, { employeeId: 'e2', processId: 'p2' }, { employeeId: 'e5', processId: 'p3' }],
      absences: [],
      holidays: [],
    };
    const { roster } = generateRoster('2026-03', ctx, { seed: 1 });
    roster.cells[cellKey('e1', '2026-03-10')] = 'L';
    roster.cells[cellKey('e2', '2026-03-10')] = 'O';
    roster.cells[cellKey('e3', '2026-03-10')] = 'O';
    roster.cells[cellKey('e4', '2026-03-10')] = 'O';
    roster.cells[cellKey('e5', '2026-03-10')] = 'W';
    roster.cells[cellKey('e6', '2026-03-10')] = 'O';
    const ranked = recommendBackups('p1', '2026-03-10', roster, ctx);
    const ids = ranked.map((r) => r.employeeId);
    expect(ids).not.toContain('e5');
    expect(ids).not.toContain('e6');
    expect(ids).toEqual(['e2', 'e3', 'e4']);
    expect(ranked[0].rankTier).toBe('SAME_BRAND');
    expect(ranked[1].rankTier).toBe('SAME_POD');
    expect(ranked[2].rankTier).toBe('FLOATER');
  });
});
