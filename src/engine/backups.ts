import { getMonthDates, getProcessMinStaff, isProcessOperatingDay } from './calendar';
import type { BackupCandidate, BackupRankTier, CellStatus, EngineContext, Roster } from './types';
import { cellKey } from './types';

function consecutiveWorkDaysIfWorking(employeeId: string, targetDate: string, roster: Roster, monthDates: string[]): number {
  const idx = monthDates.indexOf(targetDate);
  if (idx === -1) return 1;
  let streak = 1;
  for (let i = idx - 1; i >= 0; i--) {
    if ((roster.cells[cellKey(employeeId, monthDates[i])] ?? 'W') === 'W') streak++;
    else break;
  }
  for (let i = idx + 1; i < monthDates.length; i++) {
    if ((roster.cells[cellKey(employeeId, monthDates[i])] ?? 'W') === 'W') streak++;
    else break;
  }
  return streak;
}

export function recommendBackups(processId: string, date: string, roster: Roster, context: EngineContext): BackupCandidate[] {
  const targetProcess = context.processes.find((p) => p.id === processId);
  if (!targetProcess) return [];

  const monthDates = getMonthDates(roster.month);
  const processById = new Map(context.processes.map((p) => [p.id, p]));
  const targetAssignments = context.assignments.filter((a) => a.processId === processId);
  const targetAssigneeIds = new Set(targetAssignments.map((a) => a.employeeId));
  const targetPodIds = new Set(context.employees.filter((e) => targetAssigneeIds.has(e.id)).map((e) => e.podId));
  const sameBrandProcessIds = new Set(context.processes.filter((p) => p.brandId === targetProcess.brandId && p.id !== processId).map((p) => p.id));

  const actualCountByProcess = new Map<string, number>();
  for (const proc of context.processes) {
    let count = 0;
    for (const a of context.assignments) {
      if (a.processId !== proc.id) continue;
      const emp = context.employees.find((e) => e.id === a.employeeId);
      if (emp && emp.active && (roster.cells[cellKey(emp.id, date)] ?? 'W') === 'W') count++;
    }
    actualCountByProcess.set(proc.id, count);
  }

  const candidates: BackupCandidate[] = [];
  for (const emp of context.employees) {
    if (!emp.active) continue;
    const currentStatus: CellStatus = roster.cells[cellKey(emp.id, date)] ?? 'W';
    if (targetAssigneeIds.has(emp.id) && currentStatus === 'W') continue;

    const hasFixedAbsence = context.absences.some(
      (a) => a.employeeId === emp.id && a.date === date && a.status === 'approved' && (a.type === 'LEAVE' || a.type === 'COMP_OFF'),
    );
    if (hasFixedAbsence || currentStatus === 'L' || currentStatus === 'C') continue;
    if (currentStatus !== 'W' && consecutiveWorkDaysIfWorking(emp.id, date, roster, monthDates) > 6) continue;

    const empAssignments = context.assignments.filter((a) => a.employeeId === emp.id);
    let createsGap = false;
    for (const assign of empAssignments) {
      if (assign.processId === processId) continue;
      const proc = processById.get(assign.processId);
      if (!proc || !isProcessOperatingDay(proc, date, context.holidays)) continue;
      const required = getProcessMinStaff(proc, date);
      const actual = actualCountByProcess.get(proc.id) ?? 0;
      if (currentStatus === 'W' && actual - 1 < required) { createsGap = true; break; }
    }
    if (createsGap) continue;

    const worksSameBrand = empAssignments.some((a) => sameBrandProcessIds.has(a.processId));
    const inSamePod = targetPodIds.has(emp.podId);
    const isFloater = emp.role === 'FLOATER';

    let rankTier: BackupRankTier = 'OTHER_POD';
    let baseScore = 25;
    let tierReason = 'Available cross-pod capacity without creating gaps';
    if (worksSameBrand) { rankTier = 'SAME_BRAND'; baseScore = 100; tierReason = 'Same brand familiarity, zero gap impact'; }
    else if (inSamePod) { rankTier = 'SAME_POD'; baseScore = 75; tierReason = 'Same pod, available without impacting own coverage'; }
    else if (isFloater) { rankTier = 'FLOATER'; baseScore = 50; tierReason = 'Dedicated floater with free capacity'; }

    candidates.push({
      employeeId: emp.id, name: emp.name, podId: emp.podId, role: emp.role, rankTier,
      rankScore: baseScore + (currentStatus === 'H' || currentStatus === 'O' ? 5 : 0) + (isFloater ? 3 : 0),
      currentStatus, reason: `${tierReason} (currently ${currentStatus})`,
    });
  }
  candidates.sort((a, b) => (b.rankScore !== a.rankScore ? b.rankScore - a.rankScore : a.name.localeCompare(b.name)));
  return candidates;
}
