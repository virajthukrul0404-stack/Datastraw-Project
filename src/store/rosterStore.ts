import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { createSampleContext, DEMO_MONTH } from '../data/sampleData';
import { formatShortDate } from '../engine/calendar';
import { generateRoster } from '../engine/generate';
import type {
  Absence,
  Assignment,
  Brand,
  CellStatus,
  DecisionLogEntry,
  Employee,
  EngineContext,
  Pod,
  Process,
  PublicHoliday,
  Roster,
  RosterStatus,
  SuggestedResolution,
  ValidationResult,
} from '../engine/types';
import { cellKey } from '../engine/types';
import { revalidateIncremental, validateRoster } from '../engine/validate';

export type RosterViewMode = 'company' | 'pod' | 'brand' | 'process' | 'employee';
export type AppStage = 'intro' | 'landing' | 'app';

export interface ToastItem {
  id: string;
  title: string;
  detail?: string;
}

interface HistorySnapshot {
  roster: Roster;
  assignments: Assignment[];
  absences: Absence[];
  label: string;
}

interface RosterState {
  pods: Pod[];
  employees: Employee[];
  brands: Brand[];
  processes: Process[];
  assignments: Assignment[];
  absences: Absence[];
  holidays: PublicHoliday[];

  month: string;
  seed: number;
  roster: Roster;
  validation: ValidationResult;
  decisionLog: DecisionLogEntry[];

  past: HistorySnapshot[];
  future: HistorySnapshot[];

  lastEditedKeys: string[];
  lastEditRippleOrigin: string | null;
  affectedProcessIds: string[];
  affectedBrandIds: string[];
  impactLine: string | null;
  generateSweepId: number;
  publishSettleId: number;

  theme: 'dark' | 'light';
  appStage: AppStage;
  activeView: RosterViewMode;
  selectedPodId: string;
  selectedEmployeeId: string;
  selectedCellKey: string | null;
  selectedRangeKeys: string[];
  sidebarCollapsed: boolean;
  issuesPanelOpen: boolean;
  howItWorksOpen: boolean;
  commandPaletteOpen: boolean;
  simulateLeaveOpen: boolean;
  dataManagerOpen: boolean;
  publishSheetOpen: boolean;
  focusedTarget: { date?: string; employeeId?: string; processId?: string; brandId?: string } | null;
  toasts: ToastItem[];

  setTheme: (theme: 'dark' | 'light') => void;
  toggleTheme: () => void;
  setAppStage: (stage: AppStage) => void;
  setActiveView: (view: RosterViewMode) => void;
  setSelectedPodId: (podId: string) => void;
  setSelectedEmployeeId: (employeeId: string) => void;
  setSelectedCell: (key: string | null, rangeKeys?: string[]) => void;
  toggleSidebar: () => void;
  setIssuesPanelOpen: (open: boolean) => void;
  setHowItWorksOpen: (open: boolean) => void;
  setCommandPaletteOpen: (open: boolean) => void;
  setSimulateLeaveOpen: (open: boolean) => void;
  setDataManagerOpen: (open: boolean) => void;
  setPublishSheetOpen: (open: boolean) => void;
  jumpToTarget: (target: { date?: string; employeeId?: string; processId?: string; brandId?: string }) => void;
  clearFocusedTarget: () => void;

  addToast: (title: string, detail?: string) => void;
  dismissToast: (id: string) => void;

  setMonth: (month: string) => void;
  generateCurrentRoster: (seed?: number) => void;
  setCellStatus: (employeeId: string, date: string, status: CellStatus) => void;
  setCellsStatus: (keys: string[], status: CellStatus, originKey?: string) => void;
  applyResolution: (res: SuggestedResolution) => void;
  undo: () => void;
  redo: () => void;
  setRosterStatus: (status: RosterStatus) => void;
  resetToSampleData: () => void;

  upsertPod: (pod: Pod) => void;
  deletePod: (id: string) => void;
  upsertEmployee: (emp: Employee) => void;
  deleteEmployee: (id: string) => void;
  upsertBrand: (brand: Brand) => void;
  deleteBrand: (id: string) => void;
  upsertProcess: (proc: Process) => void;
  deleteProcess: (id: string) => void;
  toggleAssignment: (employeeId: string, processId: string) => void;
  upsertHoliday: (holiday: PublicHoliday) => void;
  deleteHoliday: (date: string) => void;
  upsertAbsence: (absence: Absence) => void;
  deleteAbsence: (id: string) => void;
}

function getContext(state: Pick<RosterState, 'pods' | 'employees' | 'brands' | 'processes' | 'assignments' | 'absences' | 'holidays'>): EngineContext {
  return {
    pods: state.pods,
    employees: state.employees,
    brands: state.brands,
    processes: state.processes,
    assignments: state.assignments,
    absences: state.absences,
    holidays: state.holidays,
  };
}

function createInitialData() {
  const ctx = createSampleContext();
  const generated = generateRoster(DEMO_MONTH, ctx, { seed: 42 });
  const validation = validateRoster(generated.roster, ctx);
  return {
    ...ctx,
    month: DEMO_MONTH,
    seed: 42,
    roster: generated.roster,
    validation,
    decisionLog: generated.decisionLog,
  };
}

const STATUS_NAMES: Record<CellStatus, string> = {
  W: 'Working', O: 'Weekly Off', L: 'Leave', C: 'Comp-Off', H: 'Holiday',
};

let toastCounter = 0;

const STORAGE_KEY = 'covrd:roster-v1';
const LEGACY_STORAGE_KEYS = [
  ['vir', 'k-roster-v1'].join(''),
  ['graph', 'ite-roster-v1'].join(''),
];

function migrateLegacyStorage(): void {
  if (typeof window === 'undefined') return;
  if (window.localStorage.getItem(STORAGE_KEY) !== null) return;

  for (const legacyKey of LEGACY_STORAGE_KEYS) {
    const legacyState = window.localStorage.getItem(legacyKey);
    if (legacyState === null) continue;
    window.localStorage.setItem(STORAGE_KEY, legacyState);
    break;
  }

  for (const legacyKey of LEGACY_STORAGE_KEYS) {
    window.localStorage.removeItem(legacyKey);
  }
}

migrateLegacyStorage();

export const useRosterStore = create<RosterState>()(
  persist(
    (set, get) => {
      const initial = createInitialData();
      const buildImpactLine = (createdCount: number, resolvedCount: number, firstCreatedMsg?: string): string | null => {
        if (firstCreatedMsg && createdCount > 0) return firstCreatedMsg;
        if (resolvedCount > 0) return `Resolved ${resolvedCount} issue${resolvedCount > 1 ? 's' : ''}`;
        return null;
      };

      return {
        ...initial,
        past: [],
        future: [],
        lastEditedKeys: [],
        lastEditRippleOrigin: null,
        affectedProcessIds: [],
        affectedBrandIds: [],
        impactLine: null,
        generateSweepId: 0,
        publishSettleId: 0,

        theme: 'dark',
        appStage: typeof window !== 'undefined' && window.location.pathname === '/app' ? 'app' : 'intro',
        activeView: 'company',
        selectedPodId: initial.pods[0]?.id ?? 'pod-alpha',
        selectedEmployeeId: initial.employees[0]?.id ?? 'emp-01',
        selectedCellKey: null,
        selectedRangeKeys: [],
        sidebarCollapsed: false,
        issuesPanelOpen: true,
        howItWorksOpen: false,
        commandPaletteOpen: false,
        simulateLeaveOpen: false,
        dataManagerOpen: false,
        publishSheetOpen: false,
        focusedTarget: null,
        toasts: [],

        setTheme: (theme) => set({ theme }),
        toggleTheme: () => set((s) => ({ theme: s.theme === 'dark' ? 'light' : 'dark' })),
        setAppStage: (appStage) => set({ appStage }),
        setActiveView: (activeView) => set({ activeView }),
        setSelectedPodId: (selectedPodId) => set({ selectedPodId }),
        setSelectedEmployeeId: (selectedEmployeeId) => set({ selectedEmployeeId }),
        setSelectedCell: (selectedCellKey, rangeKeys) =>
          set({ selectedCellKey, selectedRangeKeys: rangeKeys ?? (selectedCellKey ? [selectedCellKey] : []) }),
        toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
        setIssuesPanelOpen: (issuesPanelOpen) => set({ issuesPanelOpen, howItWorksOpen: issuesPanelOpen ? false : get().howItWorksOpen }),
        setHowItWorksOpen: (howItWorksOpen) => set({ howItWorksOpen, issuesPanelOpen: howItWorksOpen ? false : get().issuesPanelOpen }),
        setCommandPaletteOpen: (commandPaletteOpen) => set({ commandPaletteOpen }),
        setSimulateLeaveOpen: (simulateLeaveOpen) => set({ simulateLeaveOpen }),
        setDataManagerOpen: (dataManagerOpen) => set({ dataManagerOpen }),
        setPublishSheetOpen: (publishSheetOpen) => set({ publishSheetOpen }),

        jumpToTarget: (target) => {
          const s = get();
          let nextView = s.activeView;
          let nextSelectedEmployeeId = s.selectedEmployeeId;
          let nextSelectedCellKey = s.selectedCellKey;
          if (target.employeeId && target.date) {
            nextSelectedEmployeeId = target.employeeId;
            nextSelectedCellKey = cellKey(target.employeeId, target.date);
            if (s.activeView === 'brand' || s.activeView === 'process') nextView = 'company';
          } else if (target.brandId) {
            nextView = 'brand';
          }
          set({
            activeView: nextView,
            selectedEmployeeId: nextSelectedEmployeeId,
            selectedCellKey: nextSelectedCellKey,
            selectedRangeKeys: nextSelectedCellKey ? [nextSelectedCellKey] : [],
            focusedTarget: target,
          });
        },
        clearFocusedTarget: () => set({ focusedTarget: null }),

        addToast: (title, detail) => {
          toastCounter++;
          const id = `toast-${Date.now()}-${toastCounter}`;
          set((s) => ({ toasts: [...s.toasts.slice(-3), { id, title, detail }] }));
        },
        dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

        setMonth: (month) => {
          const s = get();
          const ctx = getContext(s);
          const generated = generateRoster(month, ctx, { seed: s.seed });
          const validation = validateRoster(generated.roster, ctx);
          set({
            month, roster: generated.roster, validation, decisionLog: generated.decisionLog,
            past: [], future: [], lastEditedKeys: [], impactLine: null, generateSweepId: s.generateSweepId + 1,
          });
        },

        generateCurrentRoster: (newSeed) => {
          const s = get();
          const ctx = getContext(s);
          const seed = newSeed ?? s.seed;
          const prevSnap: HistorySnapshot = { roster: s.roster, assignments: s.assignments, absences: s.absences, label: `Generated ${s.month}` };
          const generated = generateRoster(s.month, ctx, { seed, status: 'draft' });
          const validation = validateRoster(generated.roster, ctx);
          set({
            seed, roster: generated.roster, validation, decisionLog: generated.decisionLog,
            past: [...s.past.slice(-29), prevSnap], future: [], lastEditedKeys: [], affectedProcessIds: [], affectedBrandIds: [],
            impactLine: null, generateSweepId: s.generateSweepId + 1,
          });
          get().addToast(`Generated roster for ${s.month}`, `${validation.errorCount} errors · ${validation.warningCount} warnings · ${validation.coveragePct.toFixed(1)}% coverage`);
        },

        setCellStatus: (employeeId, date, status) => {
          const key = cellKey(employeeId, date);
          get().setCellsStatus([key], status, key);
        },

        setCellsStatus: (keys, status, originKey) => {
          const s = get();
          if (keys.length === 0) return;
          const ctx = getContext(s);
          const nextCells = { ...s.roster.cells };
          const changedKeys: string[] = [];
          for (const key of keys) {
            if (nextCells[key] !== status) { nextCells[key] = status; changedKeys.push(key); }
          }
          if (changedKeys.length === 0) return;

          const nextRoster: Roster = { ...s.roster, cells: nextCells, status: s.roster.status === 'published' ? 'draft' : s.roster.status };
          const [empId, date] = changedKeys[0].split('::');
          const empName = s.employees.find((e) => e.id === empId)?.name ?? empId;
          const label = changedKeys.length === 1 ? `${STATUS_NAMES[status]} set for ${empName}, ${formatShortDate(date)}` : `${STATUS_NAMES[status]} set for ${changedKeys.length} cells`;
          const prevSnap: HistorySnapshot = { roster: s.roster, assignments: s.assignments, absences: s.absences, label };
          const delta = revalidateIncremental(s.roster, nextRoster, changedKeys, ctx);

          set({
            roster: nextRoster, validation: delta.validation, past: [...s.past.slice(-29), prevSnap], future: [],
            lastEditedKeys: changedKeys, lastEditRippleOrigin: originKey ?? changedKeys[0],
            affectedProcessIds: delta.affectedProcessIds, affectedBrandIds: delta.affectedBrandIds,
            impactLine: buildImpactLine(delta.created.length, delta.resolved.length, delta.created[0]?.message),
          });
        },

        applyResolution: (res) => {
          const s = get();
          const ctx = getContext(s);
          const prevSnap: HistorySnapshot = { roster: s.roster, assignments: s.assignments, absences: s.absences, label: res.label };
          let nextAssignments = s.assignments;
          let nextAbsences = s.absences;
          const nextCells = { ...s.roster.cells };
          const changedKeys: string[] = [];

          if (res.actionType === 'ASSIGN_BACKUP' && res.employeeId && res.processId && res.date) {
            if (!nextAssignments.some((a) => a.employeeId === res.employeeId && a.processId === res.processId)) {
              nextAssignments = [...nextAssignments, { employeeId: res.employeeId, processId: res.processId }];
            }
            const k = cellKey(res.employeeId, res.date);
            nextCells[k] = 'W';
            changedKeys.push(k);
          } else if ((res.actionType === 'CONVERT_TO_WORK' || res.actionType === 'MOVE_OFF') && res.employeeId && res.date) {
            const k = cellKey(res.employeeId, res.date);
            nextCells[k] = res.targetStatus ?? (res.actionType === 'MOVE_OFF' ? 'O' : 'W');
            changedKeys.push(k);
          } else if (res.actionType === 'CLEAR_PENDING_LEAVE' && res.employeeId && res.date) {
            nextAbsences = nextAbsences.filter((a) => !(a.employeeId === res.employeeId && a.date === res.date && a.status === 'pending'));
          }

          const nextRoster: Roster = { ...s.roster, cells: nextCells, status: 'draft' };
          const delta = revalidateIncremental(s.roster, nextRoster, changedKeys, { ...ctx, assignments: nextAssignments, absences: nextAbsences });

          set({
            assignments: nextAssignments, absences: nextAbsences, roster: nextRoster, validation: delta.validation,
            past: [...s.past.slice(-29), prevSnap], future: [], lastEditedKeys: changedKeys, lastEditRippleOrigin: changedKeys[0] ?? null,
            affectedProcessIds: delta.affectedProcessIds, affectedBrandIds: delta.affectedBrandIds,
            impactLine: buildImpactLine(delta.created.length, delta.resolved.length),
          });
          get().addToast('Applied suggested fix', res.label);
        },

        undo: () => {
          const s = get();
          if (s.past.length === 0) return;
          const prev = s.past[s.past.length - 1];
          const currentSnap: HistorySnapshot = { roster: s.roster, assignments: s.assignments, absences: s.absences, label: prev.label };
          const changedKeys = Object.keys(prev.roster.cells).filter((k) => prev.roster.cells[k] !== s.roster.cells[k]);
          const delta = revalidateIncremental(s.roster, prev.roster, changedKeys, { ...getContext(s), assignments: prev.assignments, absences: prev.absences });
          set({
            roster: prev.roster, assignments: prev.assignments, absences: prev.absences, validation: delta.validation,
            past: s.past.slice(0, -1), future: [currentSnap, ...s.future], lastEditedKeys: changedKeys,
            affectedProcessIds: delta.affectedProcessIds, affectedBrandIds: delta.affectedBrandIds, impactLine: null,
          });
          get().addToast(`Undo: ${prev.label}`);
        },

        redo: () => {
          const s = get();
          if (s.future.length === 0) return;
          const next = s.future[0];
          const currentSnap: HistorySnapshot = { roster: s.roster, assignments: s.assignments, absences: s.absences, label: next.label };
          const changedKeys = Object.keys(next.roster.cells).filter((k) => next.roster.cells[k] !== s.roster.cells[k]);
          const delta = revalidateIncremental(s.roster, next.roster, changedKeys, { ...getContext(s), assignments: next.assignments, absences: next.absences });
          set({
            roster: next.roster, assignments: next.assignments, absences: next.absences, validation: delta.validation,
            past: [...s.past, currentSnap], future: s.future.slice(1), lastEditedKeys: changedKeys,
            affectedProcessIds: delta.affectedProcessIds, affectedBrandIds: delta.affectedBrandIds, impactLine: null,
          });
          get().addToast(`Redo: ${next.label}`);
        },

        setRosterStatus: (status) =>
          set((s) => ({ roster: { ...s.roster, status }, publishSettleId: status === 'published' ? s.publishSettleId + 1 : s.publishSettleId })),

        resetToSampleData: () => {
          const fresh = createInitialData();
          set((s) => ({
            ...fresh, past: [], future: [], lastEditedKeys: [], affectedProcessIds: [], affectedBrandIds: [],
            impactLine: null, selectedPodId: fresh.pods[0]?.id ?? 'pod-alpha', selectedEmployeeId: fresh.employees[0]?.id ?? 'emp-01',
            selectedCellKey: null, selectedRangeKeys: [], generateSweepId: s.generateSweepId + 1,
          }));
          get().addToast('Reset to sample data', '34 employees · 5 pods · 20 brands');
        },

        upsertPod: (pod) => {
          const s = get();
          const pods = s.pods.some((p) => p.id === pod.id) ? s.pods.map((p) => (p.id === pod.id ? pod : p)) : [...s.pods, pod];
          set({ pods, validation: validateRoster(s.roster, { ...getContext(s), pods }) });
        },
        deletePod: (id) => {
          const s = get();
          const pods = s.pods.filter((p) => p.id !== id);
          set({ pods, validation: validateRoster(s.roster, { ...getContext(s), pods }) });
        },
        upsertEmployee: (emp) => {
          const s = get();
          const employees = s.employees.some((e) => e.id === emp.id) ? s.employees.map((e) => (e.id === emp.id ? emp : e)) : [...s.employees, emp];
          set({ employees, validation: validateRoster(s.roster, { ...getContext(s), employees }) });
        },
        deleteEmployee: (id) => {
          const s = get();
          const employees = s.employees.filter((e) => e.id !== id);
          const assignments = s.assignments.filter((a) => a.employeeId !== id);
          const absences = s.absences.filter((a) => a.employeeId !== id);
          set({ employees, assignments, absences, validation: validateRoster(s.roster, { ...getContext(s), employees, assignments, absences }) });
        },
        upsertBrand: (brand) => {
          const s = get();
          const brands = s.brands.some((b) => b.id === brand.id) ? s.brands.map((b) => (b.id === brand.id ? brand : b)) : [...s.brands, brand];
          set({ brands, validation: validateRoster(s.roster, { ...getContext(s), brands }) });
        },
        deleteBrand: (id) => {
          const s = get();
          const brands = s.brands.filter((b) => b.id !== id);
          const removedProcIds = new Set(s.processes.filter((p) => p.brandId === id).map((p) => p.id));
          const processes = s.processes.filter((p) => p.brandId !== id);
          const assignments = s.assignments.filter((a) => !removedProcIds.has(a.processId));
          set({ brands, processes, assignments, validation: validateRoster(s.roster, { ...getContext(s), brands, processes, assignments }) });
        },
        upsertProcess: (proc) => {
          const s = get();
          const processes = s.processes.some((p) => p.id === proc.id) ? s.processes.map((p) => (p.id === proc.id ? proc : p)) : [...s.processes, proc];
          set({ processes, validation: validateRoster(s.roster, { ...getContext(s), processes }) });
        },
        deleteProcess: (id) => {
          const s = get();
          const processes = s.processes.filter((p) => p.id !== id);
          const assignments = s.assignments.filter((a) => a.processId !== id);
          set({ processes, assignments, validation: validateRoster(s.roster, { ...getContext(s), processes, assignments }) });
        },
        toggleAssignment: (employeeId, processId) => {
          const s = get();
          const exists = s.assignments.some((a) => a.employeeId === employeeId && a.processId === processId);
          const assignments = exists ? s.assignments.filter((a) => !(a.employeeId === employeeId && a.processId === processId)) : [...s.assignments, { employeeId, processId }];
          set({ assignments, validation: validateRoster(s.roster, { ...getContext(s), assignments }) });
        },
        upsertHoliday: (holiday) => {
          const s = get();
          const holidays = s.holidays.some((h) => h.date === holiday.date) ? s.holidays.map((h) => (h.date === holiday.date ? holiday : h)) : [...s.holidays, holiday];
          set({ holidays, validation: validateRoster(s.roster, { ...getContext(s), holidays }) });
        },
        deleteHoliday: (date) => {
          const s = get();
          const holidays = s.holidays.filter((h) => h.date !== date);
          set({ holidays, validation: validateRoster(s.roster, { ...getContext(s), holidays }) });
        },
        upsertAbsence: (absence) => {
          const s = get();
          const absences = s.absences.some((a) => a.id === absence.id) ? s.absences.map((a) => (a.id === absence.id ? absence : a)) : [...s.absences, absence];
          const nextCells = { ...s.roster.cells };
          if (absence.status === 'approved' && absence.date.startsWith(s.month)) {
            nextCells[cellKey(absence.employeeId, absence.date)] = absence.type === 'COMP_OFF' ? 'C' : absence.type === 'LEAVE' ? 'L' : 'O';
          }
          const nextRoster = { ...s.roster, cells: nextCells };
          set({ absences, roster: nextRoster, validation: validateRoster(nextRoster, { ...getContext(s), absences }) });
        },
        deleteAbsence: (id) => {
          const s = get();
          const absences = s.absences.filter((a) => a.id !== id);
          set({ absences, validation: validateRoster(s.roster, { ...getContext(s), absences }) });
        },
      };
    },
    {
      name: STORAGE_KEY,
      partialize: (state) => ({
        pods: state.pods, employees: state.employees, brands: state.brands, processes: state.processes,
        assignments: state.assignments, absences: state.absences, holidays: state.holidays,
        month: state.month, seed: state.seed, roster: state.roster, validation: state.validation,
        decisionLog: state.decisionLog, theme: state.theme, activeView: state.activeView,
        selectedPodId: state.selectedPodId, selectedEmployeeId: state.selectedEmployeeId,
      }),
    },
  ),
);
