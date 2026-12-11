export interface Pod { id: string; name: string; leadEmployeeId: string; }
export type EmployeeRole = 'LEAD' | 'SPECIALIST' | 'FLOATER';
export interface Employee { id: string; name: string; podId: string; role: EmployeeRole; preferredWeeklyOffDays: number[]; active: boolean; }
export interface Brand { id: string; name: string; }
export type CalendarType = 'ALL_365' | 'ALL_EXCEPT_HOLIDAYS' | 'OFF_SUNDAY_AND_HOLIDAYS';
export interface Process { id: string; brandId: string; name: string; calendarType: CalendarType; minStaffDefault: number; minStaffOverrides: Record<string, number>; }
export interface Assignment { employeeId: string; processId: string; }
export type AbsenceType = 'WEEKLY_OFF' | 'LEAVE' | 'COMP_OFF' | 'HOLIDAY';
export type AbsenceStatus = 'approved' | 'pending';
export interface Absence { id: string; employeeId: string; date: string; type: AbsenceType; status: AbsenceStatus; note?: string; }
export interface PublicHoliday { date: string; name: string; }
export type CellStatus = 'W' | 'O' | 'L' | 'C' | 'H';
export type RosterStatus = 'draft' | 'pod_approved' | 'published';
export interface Roster { month: string; cells: Record<string, CellStatus>; status: RosterStatus; }
export type IssueSeverity = 'ERROR' | 'WARNING';
export type IssueCode = 'ZERO_COVERAGE' | 'BELOW_MINIMUM' | 'MAX_CONSECUTIVE_DAYS' | 'OVER_ASSIGNED' | 'INACTIVE_SCHEDULED' | 'PREFERENCE_VIOLATED' | 'UNFAIR_OFF_DISTRIBUTION' | 'PENDING_LEAVE_CRITICAL' | 'NO_VALID_OFF_DAY';
export interface SuggestedResolution { id: string; label: string; actionType: 'ASSIGN_BACKUP' | 'MOVE_OFF' | 'CONVERT_TO_WORK' | 'CLEAR_PENDING_LEAVE'; employeeId?: string; processId?: string; date?: string; targetStatus?: CellStatus; }
export interface RosterIssue { id: string; severity: IssueSeverity; code: IssueCode; date?: string; processId?: string; brandId?: string; employeeId?: string; message: string; suggestedResolutions: SuggestedResolution[]; }
export type DecisionCategory = 'OFF_PLACED' | 'PREF_OVERRIDDEN' | 'HOLIDAY' | 'LEAVE' | 'CONFLICT';
export interface DecisionLogEntry { id: string; employeeId?: string; processId?: string; date?: string; category: DecisionCategory; reason: string; }
export type BackupRankTier = 'SAME_BRAND' | 'SAME_POD' | 'FLOATER' | 'OTHER_POD';
export interface BackupCandidate { employeeId: string; name: string; podId: string; role: EmployeeRole; rankTier: BackupRankTier; rankScore: number; currentStatus: CellStatus; reason: string; }
export interface EngineContext { pods: Pod[]; employees: Employee[]; brands: Brand[]; processes: Process[]; assignments: Assignment[]; absences: Absence[]; holidays: PublicHoliday[]; }
export interface ProcessCoverageSummary { processId: string; brandId: string; date: string; isOperating: boolean; required: number; actual: number; assignedWorkingIds: string[]; }
export interface GenerateResult { roster: Roster; issues: RosterIssue[]; decisionLog: DecisionLogEntry[]; coveragePct: number; }
export interface ValidationResult { issues: RosterIssue[]; coveragePct: number; errorCount: number; warningCount: number; processCoverage: Record<string, ProcessCoverageSummary>; }
export interface ValidationDelta { validation: ValidationResult; resolved: RosterIssue[]; created: RosterIssue[]; affectedProcessIds: string[]; affectedBrandIds: string[]; }
export function cellKey(employeeId: string, date: string): string { return `${employeeId}::${date}`; }
export function coverageKey(processId: string, date: string): string { return `${processId}::${date}`; }
