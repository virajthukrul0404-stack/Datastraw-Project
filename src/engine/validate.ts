import { recommendBackups } from './backups';
import { chunkIntoSevenDayWindows, formatShortDate, getDayName, getDayOfWeek, getMonthDates, getProcessMinStaff, isProcessOperatingDay } from './calendar';
import type { EngineContext, ProcessCoverageSummary, Roster, RosterIssue, SuggestedResolution, ValidationDelta, ValidationResult } from './types';
import { cellKey, coverageKey } from './types';

export const MAX_CONSECUTIVE_WORK_DAYS = 6;
export const MAX_OPERATING_PROCESSES_PER_DAY = 3;

function issueSignature(issue: RosterIssue): string {
  return `${issue.code}::${issue.date ?? ''}::${issue.processId ?? ''}::${issue.employeeId ?? ''}`;
}

export function validateRoster(roster: Roster, context: EngineContext): ValidationResult {
  const dates = getMonthDates(roster.month);
  const issues: RosterIssue[] = [];
  const processCoverage: Record<string, ProcessCoverageSummary> = {};
  const brandById = new Map(context.brands.map((b) => [b.id, b]));
  const employeeById = new Map(context.employees.map((e) => [e.id, e]));
  const assignmentsByProcess = new Map<string, string[]>();
  const assignmentsByEmployee = new Map<string, string[]>();

  for (const a of context.assignments) {
    const pList = assignmentsByProcess.get(a.processId) ?? [];
    pList.push(a.employeeId);
    assignmentsByProcess.set(a.processId, pList);
    const eList = assignmentsByEmployee.get(a.employeeId) ?? [];
    eList.push(a.processId);
    assignmentsByEmployee.set(a.employeeId, eList);
  }

  let totalRequired = 0;
  let totalCovered = 0;

  for (const proc of context.processes) {
    const brandName = brandById.get(proc.brandId)?.name ?? proc.brandId;
    const assignedEmpIds = assignmentsByProcess.get(proc.id) ?? [];
    for (const date of dates) {
      const isOperating = isProcessOperatingDay(proc, date, context.holidays);
      const required = isOperating ? getProcessMinStaff(proc, date) : 0;
      const workingIds: string[] = [];
      for (const empId of assignedEmpIds) {
        const emp = employeeById.get(empId);
        if (emp && emp.active && (roster.cells[cellKey(empId, date)] ?? 'W') === 'W') workingIds.push(empId);
      }
      const actual = workingIds.length;
      processCoverage[coverageKey(proc.id, date)] = { processId: proc.id, brandId: proc.brandId, date, isOperating, required, actual, assignedWorkingIds: workingIds };
      if (!isOperating || required <= 0) continue;
      totalRequired += required;
      totalCovered += Math.min(actual, required);

      if (actual === 0 || actual < required) {
        const suggestions: SuggestedResolution[] = [];
        for (const empId of assignedEmpIds) {
          const emp = employeeById.get(empId);
          if (!emp || !emp.active) continue;
          const status = roster.cells[cellKey(empId, date)] ?? 'W';
          if (status === 'O' || status === 'H' || status === 'C') {
            suggestions.push({ id: `res-work-${proc.id}-${empId}-${date}`, label: `Set ${emp.name} to Working on ${formatShortDate(date)}`, actionType: 'CONVERT_TO_WORK', employeeId: empId, processId: proc.id, date, targetStatus: 'W' });
          }
        }
        for (const cand of recommendBackups(proc.id, date, roster, context).slice(0, 2)) {
          suggestions.push({ id: `res-backup-${proc.id}-${cand.employeeId}-${date}`, label: `Assign backup ${cand.name} (${cand.rankTier.replace('_', ' ').toLowerCase()})`, actionType: 'ASSIGN_BACKUP', employeeId: cand.employeeId, processId: proc.id, date, targetStatus: 'W' });
        }
        issues.push({
          id: `${actual === 0 ? 'err-zero' : 'err-below'}-${proc.id}-${date}`,
          severity: 'ERROR', code: actual === 0 ? 'ZERO_COVERAGE' : 'BELOW_MINIMUM', date, processId: proc.id, brandId: proc.brandId,
          message: actual === 0 ? `${brandName} · ${proc.name} has zero coverage on ${formatShortDate(date)} (${required} required).` : `${brandName} · ${proc.name} is below minimum on ${formatShortDate(date)} (${actual}/${required} staffed).`,
          suggestedResolutions: suggestions,
        });
      }
    }
  }

  const windows = chunkIntoSevenDayWindows(dates);
  const processById = new Map(context.processes.map((p) => [p.id, p]));

  for (const emp of context.employees) {
    if (!emp.active) {
      for (const date of dates) {
        if (roster.cells[cellKey(emp.id, date)] === 'W') {
          issues.push({
            id: `err-inactive-${emp.id}-${date}`, severity: 'ERROR', code: 'INACTIVE_SCHEDULED', date, employeeId: emp.id,
            message: `Inactive employee ${emp.name} is scheduled as Working on ${formatShortDate(date)}.`,
            suggestedResolutions: [{ id: `res-off-${emp.id}-${date}`, label: `Clear shift (set to Off) for ${emp.name}`, actionType: 'MOVE_OFF', employeeId: emp.id, date, targetStatus: 'O' }],
          });
        }
      }
      continue;
    }

    const empProcessIds = assignmentsByEmployee.get(emp.id) ?? [];
    let streak = 0;
    let streakStart = '';
    for (let i = 0; i < dates.length; i++) {
      const date = dates[i];
      if ((roster.cells[cellKey(emp.id, date)] ?? 'W') === 'W') {
        if (streak === 0) streakStart = date;
        streak++;
        const isLastDay = i === dates.length - 1;
        const nextIsOff = !isLastDay && (roster.cells[cellKey(emp.id, dates[i + 1])] ?? 'W') !== 'W';
        if (streak > MAX_CONSECUTIVE_WORK_DAYS && (isLastDay || nextIsOff)) {
          issues.push({
            id: `err-consec-${emp.id}-${date}`, severity: 'ERROR', code: 'MAX_CONSECUTIVE_DAYS', date, employeeId: emp.id, processId: empProcessIds[0],
            message: `${emp.name} is scheduled ${streak} consecutive working days (${formatShortDate(streakStart)}–${formatShortDate(date)}, max ${MAX_CONSECUTIVE_WORK_DAYS}).`,
            suggestedResolutions: buildReliefSuggestions(emp.id, dates.slice(i - streak + 1, i + 1), empProcessIds, roster, context),
          });
        }
      } else streak = 0;
    }

    for (const date of dates) {
      if ((roster.cells[cellKey(emp.id, date)] ?? 'W') !== 'W') continue;
      const activeProcs = empProcessIds.filter((pid) => { const proc = processById.get(pid); return proc ? isProcessOperatingDay(proc, date, context.holidays) : false; });
      if (activeProcs.length > MAX_OPERATING_PROCESSES_PER_DAY) {
        issues.push({
          id: `err-over-${emp.id}-${date}`, severity: 'ERROR', code: 'OVER_ASSIGNED', date, employeeId: emp.id, processId: activeProcs[0],
          message: `${emp.name} is assigned to ${activeProcs.length} active operating processes on ${formatShortDate(date)} (limit ${MAX_OPERATING_PROCESSES_PER_DAY}).`,
          suggestedResolutions: [],
        });
      }
    }

    let totalOffs = 0;
    let prevOffIndex = -99;
    let hasCloseOffs = false;
    for (let i = 0; i < dates.length; i++) {
      if (roster.cells[cellKey(emp.id, dates[i])] === 'O') { totalOffs++; if (i - prevOffIndex <= 2) hasCloseOffs = true; prevOffIndex = i; }
    }
    const expectedMinOffs = Math.floor(dates.length / 7);
    if (totalOffs < expectedMinOffs) {
      issues.push({ id: `warn-unfair-count-${emp.id}`, severity: 'WARNING', code: 'UNFAIR_OFF_DISTRIBUTION', employeeId: emp.id, date: dates[dates.length - 1], message: `${emp.name} has only ${totalOffs} weekly off(s) in ${roster.month} (expected ${expectedMinOffs}).`, suggestedResolutions: [] });
    } else if (hasCloseOffs) {
      issues.push({ id: `warn-unfair-bunch-${emp.id}`, severity: 'WARNING', code: 'UNFAIR_OFF_DISTRIBUTION', employeeId: emp.id, date: dates[prevOffIndex >= 0 ? prevOffIndex : 0], message: `${emp.name} has weekly offs bunched within 2 days of each other.`, suggestedResolutions: [] });
    }

    if (emp.preferredWeeklyOffDays.length > 0) {
      for (const win of windows) {
        if (win.length < 5) continue;
        const offsInWindow = win.filter((d) => roster.cells[cellKey(emp.id, d)] === 'O');
        if (offsInWindow.length === 0) continue;
        const prefDaysInWindow = win.filter((d) => emp.preferredWeeklyOffDays.includes(getDayOfWeek(d)));
        const matchesPreference = offsInWindow.some((d) => emp.preferredWeeklyOffDays.includes(getDayOfWeek(d)));
        if (prefDaysInWindow.length > 0 && !matchesPreference) {
          const actualOff = offsInWindow[0];
          issues.push({
            id: `warn-pref-${emp.id}-${actualOff}`, severity: 'WARNING', code: 'PREFERENCE_VIOLATED', date: actualOff, employeeId: emp.id,
            message: `${emp.name}'s off is on ${getDayName(getDayOfWeek(actualOff))} ${formatShortDate(actualOff)} instead of preferred ${emp.preferredWeeklyOffDays.map(getDayName).join('/')}.`,
            suggestedResolutions: [],
          });
        }
      }
    }

    const pendingLeaves = context.absences.filter((a) => a.employeeId === emp.id && a.type === 'LEAVE' && a.status === 'pending' && a.date.startsWith(roster.month));
    for (const leave of pendingLeaves) {
      const wouldCauseGap = empProcessIds.some((pid) => {
        const cov = processCoverage[coverageKey(pid, leave.date)];
        if (!cov || !cov.isOperating) return false;
        const currentIsWorking = (roster.cells[cellKey(emp.id, leave.date)] ?? 'W') === 'W';
        return (currentIsWorking ? cov.actual - 1 : cov.actual) < cov.required;
      });
      if (wouldCauseGap) {
        issues.push({
          id: `warn-pending-${emp.id}-${leave.date}`, severity: 'WARNING', code: 'PENDING_LEAVE_CRITICAL', date: leave.date, employeeId: emp.id, processId: empProcessIds[0],
          message: `${emp.name} has a pending leave request on ${formatShortDate(leave.date)}, which is a critical coverage day.`,
          suggestedResolutions: [{ id: `res-clear-pending-${emp.id}-${leave.date}`, label: `Keep ${emp.name} working (decline pending leave)`, actionType: 'CLEAR_PENDING_LEAVE', employeeId: emp.id, date: leave.date }],
        });
      }
    }
  }

  issues.sort((a, b) => (a.severity !== b.severity ? (a.severity === 'ERROR' ? -1 : 1) : (a.date ?? '').localeCompare(b.date ?? '')));
  const errorCount = issues.filter((i) => i.severity === 'ERROR').length;
  const warningCount = issues.filter((i) => i.severity === 'WARNING').length;
  const coveragePct = totalRequired === 0 ? 100 : Math.round((totalCovered / totalRequired) * 1000) / 10;
  return { issues, coveragePct, errorCount, warningCount, processCoverage };
}

function buildReliefSuggestions(employeeId: string, streakDates: string[], processIds: string[], roster: Roster, context: EngineContext): SuggestedResolution[] {
  const emp = context.employees.find((e) => e.id === employeeId);
  if (!emp || streakDates.length === 0 || processIds.length === 0) return [];
  const midDate = streakDates[Math.floor(streakDates.length / 2)];
  return recommendBackups(processIds[0], midDate, roster, context).slice(0, 1).map((cand) => ({
    id: `res-relief-${employeeId}-${cand.employeeId}-${midDate}`,
    label: `Assign ${cand.name} on ${formatShortDate(midDate)} so ${emp.name} can take an off`,
    actionType: 'ASSIGN_BACKUP', employeeId: cand.employeeId, processId: processIds[0], date: midDate, targetStatus: 'W',
  }));
}

export function revalidateIncremental(prevRoster: Roster, nextRoster: Roster, changedKeys: string[], context: EngineContext): ValidationDelta {
  const prevValidation = validateRoster(prevRoster, context);
  const nextValidation = validateRoster(nextRoster, context);
  const prevBySig = new Map(prevValidation.issues.map((i) => [issueSignature(i), i]));
  const nextBySig = new Map(nextValidation.issues.map((i) => [issueSignature(i), i]));
  const resolved: RosterIssue[] = [];
  const created: RosterIssue[] = [];
  for (const [sig, issue] of prevBySig) if (!nextBySig.has(sig)) resolved.push(issue);
  for (const [sig, issue] of nextBySig) if (!prevBySig.has(sig)) created.push(issue);
  const affectedProcessSet = new Set<string>();
  const affectedBrandSet = new Set<string>();
  const processById = new Map(context.processes.map((p) => [p.id, p]));
  for (const key of changedKeys) {
    const [empId] = key.split('::');
    for (const a of context.assignments) {
      if (a.employeeId === empId) {
        affectedProcessSet.add(a.processId);
        const proc = processById.get(a.processId);
        if (proc) affectedBrandSet.add(proc.brandId);
      }
    }
  }
  return { validation: nextValidation, resolved, created, affectedProcessIds: Array.from(affectedProcessSet), affectedBrandIds: Array.from(affectedBrandSet) };
}
