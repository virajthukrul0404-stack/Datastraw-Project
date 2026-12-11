import { chunkIntoSevenDayWindows, formatShortDate, getDayName, getDayOfWeek, getMonthDates, getProcessMinStaff, isProcessOperatingDay, isPublicHoliday } from './calendar';
import { createRng } from './prng';
import type { CellStatus, DecisionLogEntry, EngineContext, GenerateResult, Roster, RosterStatus } from './types';
import { cellKey } from './types';
import { MAX_CONSECUTIVE_WORK_DAYS, validateRoster } from './validate';

export interface GenerateOptions { seed?: number; status?: RosterStatus; }

export function generateRoster(month: string, context: EngineContext, options: GenerateOptions = {}): GenerateResult {
  const seed = options.seed ?? 42;
  const rng = createRng(seed);
  const dates = getMonthDates(month);
  const cells: Record<string, CellStatus> = {};
  const decisionLog: DecisionLogEntry[] = [];
  let logSeq = 0;
  const logDecision = (entry: Omit<DecisionLogEntry, 'id'>) => { logSeq++; decisionLog.push({ id: `dec-${logSeq}`, ...entry }); };

  const brandById = new Map(context.brands.map((b) => [b.id, b]));
  const processById = new Map(context.processes.map((p) => [p.id, p]));
  const activeEmployees = context.employees.filter((e) => e.active);
  const assignmentsByEmployee = new Map<string, string[]>();
  const activeCountByProcess = new Map<string, number>();

  for (const a of context.assignments) {
    const emp = context.employees.find((e) => e.id === a.employeeId);
    if (!emp || !emp.active) continue;
    const list = assignmentsByEmployee.get(a.employeeId) ?? [];
    list.push(a.processId);
    assignmentsByEmployee.set(a.employeeId, list);
    activeCountByProcess.set(a.processId, (activeCountByProcess.get(a.processId) ?? 0) + 1);
  }

  for (const emp of context.employees) {
    const initial: CellStatus = emp.active ? 'W' : 'O';
    for (const date of dates) cells[cellKey(emp.id, date)] = initial;
  }

  for (const date of dates) {
    const holiday = isPublicHoliday(date, context.holidays);
    if (!holiday) continue;
    for (const emp of activeEmployees) {
      const empProcIds = assignmentsByEmployee.get(emp.id) ?? [];
      const operatingProcs = empProcIds
        .map((pid) => processById.get(pid))
        .filter((p): p is NonNullable<typeof p> => Boolean(p && isProcessOperatingDay(p, date, context.holidays)));

      if (operatingProcs.length === 0) {
        cells[cellKey(emp.id, date)] = 'H';
        logDecision({ employeeId: emp.id, date, category: 'HOLIDAY', reason: `${emp.name} is on Holiday for ${holiday.name} (${formatShortDate(date)}): assigned processes do not operate on holidays.` });
      } else {
        const firstProc = operatingProcs[0];
        const brandName = brandById.get(firstProc.brandId)?.name ?? firstProc.brandId;
        logDecision({ employeeId: emp.id, processId: firstProc.id, date, category: 'HOLIDAY', reason: `${emp.name} remains Working on ${holiday.name} (${formatShortDate(date)}): ${brandName} · ${firstProc.name} operates on public holidays.` });
      }
    }
  }

  for (const absence of context.absences) {
    if (absence.status !== 'approved' || !absence.date.startsWith(month)) continue;
    const emp = activeEmployees.find((e) => e.id === absence.employeeId);
    if (!emp) continue;
    if (absence.type === 'LEAVE') {
      cells[cellKey(emp.id, absence.date)] = 'L';
      logDecision({ employeeId: emp.id, date: absence.date, category: 'LEAVE', reason: `${emp.name} has an approved Leave on ${formatShortDate(absence.date)}${absence.note ? ` (${absence.note})` : ''}.` });
    } else if (absence.type === 'COMP_OFF') {
      cells[cellKey(emp.id, absence.date)] = 'C';
      logDecision({ employeeId: emp.id, date: absence.date, category: 'LEAVE', reason: `${emp.name} has an approved Comp-Off on ${formatShortDate(absence.date)}${absence.note ? ` (${absence.note})` : ''}.` });
    }
  }

  const employeeDifficulty = new Map<string, { score: number; tie: number }>();
  for (const emp of activeEmployees) {
    const procIds = assignmentsByEmployee.get(emp.id) ?? [];
    let score = 0;
    for (const pid of procIds) {
      const proc = processById.get(pid);
      if (!proc) continue;
      if ((activeCountByProcess.get(pid) ?? 0) <= proc.minStaffDefault) score += 1000;
      if (proc.calendarType === 'ALL_365') score += 500;
      else if (proc.calendarType === 'ALL_EXCEPT_HOLIDAYS') score += 200;
    }
    if (emp.role === 'FLOATER') score -= 150;
    employeeDifficulty.set(emp.id, { score, tie: rng() });
  }

  const orderedEmployees = [...activeEmployees].sort((a, b) => {
    const da = employeeDifficulty.get(a.id)!;
    const db = employeeDifficulty.get(b.id)!;
    return db.score !== da.score ? db.score - da.score : da.tie - db.tie;
  });

  const findCoverageBlocker = (empId: string, date: string): string | null => {
    for (const pid of assignmentsByEmployee.get(empId) ?? []) {
      const proc = processById.get(pid);
      if (!proc || !isProcessOperatingDay(proc, date, context.holidays)) continue;
      const required = getProcessMinStaff(proc, date);
      let workingCount = 0;
      for (const a of context.assignments) {
        if (a.processId !== pid) continue;
        const assignee = activeEmployees.find((e) => e.id === a.employeeId);
        if (assignee && cells[cellKey(assignee.id, date)] === 'W') workingCount++;
      }
      if (workingCount - 1 < required) return `${brandById.get(proc.brandId)?.name ?? proc.brandId} · ${proc.name}`;
    }
    return null;
  };

  const maxWorkingStreakWithCandidate = (empId: string, candidateDate: string): number => {
    let maxStreak = 0;
    let current = 0;
    for (const d of dates) {
      if ((d === candidateDate ? 'O' : cells[cellKey(empId, d)]) === 'W') { current++; if (current > maxStreak) maxStreak = current; }
      else current = 0;
    }
    return maxStreak;
  };

  const windows = chunkIntoSevenDayWindows(dates);
  for (const emp of orderedEmployees) {
    let lastOffIdx = -99;
    for (const win of windows) {
      const existingOff = win.find((d) => cells[cellKey(emp.id, d)] === 'O');
      if (existingOff) { lastOffIdx = dates.indexOf(existingOff); continue; }
      if (win.length < 5) {
        let trailingStreak = 0;
        for (let i = dates.length - 1; i >= 0; i--) {
          if (cells[cellKey(emp.id, dates[i])] === 'W') trailingStreak++;
          else break;
        }
        if (trailingStreak <= MAX_CONSECUTIVE_WORK_DAYS) continue;
      }

      const workDaysInWindow = win.filter((d) => cells[cellKey(emp.id, d)] === 'W');
      const safeCandidates: Array<{ date: string; score: number; isPreferred: boolean }> = [];
      const blockedPreferred: Array<{ date: string; blocker: string }> = [];

      for (const date of workDaysInWindow) {
        const isPreferred = emp.preferredWeeklyOffDays.includes(getDayOfWeek(date));
        const blocker = findCoverageBlocker(emp.id, date);
        if (blocker) { if (isPreferred) blockedPreferred.push({ date, blocker }); continue; }
        const dateIdx = dates.indexOf(date);
        const gapFromPrevOff = dateIdx - lastOffIdx;
        const streakAfter = maxWorkingStreakWithCandidate(emp.id, date);
        let score = (isPreferred ? 100 : 0) + (streakAfter <= MAX_CONSECUTIVE_WORK_DAYS ? 200 : -streakAfter * 10);
        if (lastOffIdx >= 0) {
          if (gapFromPrevOff >= 4 && gapFromPrevOff <= 7) score += 40;
          else if (gapFromPrevOff <= 2) score -= 80;
        }
        safeCandidates.push({ date, score: score + rng(), isPreferred });
      }

      if (safeCandidates.length > 0) {
        safeCandidates.sort((a, b) => b.score - a.score);
        const chosen = safeCandidates[0];
        cells[cellKey(emp.id, chosen.date)] = 'O';
        lastOffIdx = dates.indexOf(chosen.date);
        if (blockedPreferred.length > 0 && !chosen.isPreferred) {
          const bp = blockedPreferred[0];
          logDecision({ employeeId: emp.id, date: chosen.date, category: 'PREF_OVERRIDDEN', reason: `${emp.name}'s off moved from ${getDayName(getDayOfWeek(bp.date))} (${formatShortDate(bp.date)}) to ${getDayName(getDayOfWeek(chosen.date))} (${formatShortDate(chosen.date)}): ${bp.blocker} would drop below minimum staffing.` });
        } else {
          logDecision({ employeeId: emp.id, date: chosen.date, category: 'OFF_PLACED', reason: `${emp.name}'s weekly off placed on ${getDayName(getDayOfWeek(chosen.date))} ${formatShortDate(chosen.date)}${chosen.isPreferred ? ' (matches preference)' : ' (balanced coverage spacing)'}.` });
        }
      } else {
        const firstWorkDay = workDaysInWindow[0];
        const sampleBlocker = firstWorkDay ? findCoverageBlocker(emp.id, firstWorkDay) : null;
        logDecision({ employeeId: emp.id, date: firstWorkDay ?? win[0], category: 'CONFLICT', reason: `Could not place weekly off for ${emp.name} in ${formatShortDate(win[0])}–${formatShortDate(win[win.length - 1])}: ${sampleBlocker ?? 'assigned processes'} requires coverage every working day.` });
      }
    }
  }

  const roster: Roster = { month, cells, status: options.status ?? 'draft' };
  const validation = validateRoster(roster, context);
  return { roster, issues: validation.issues, decisionLog, coveragePct: validation.coveragePct };
}
