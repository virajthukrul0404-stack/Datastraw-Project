import { HelpCircle, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { formatShortDate, getDayName, getDayOfWeek, getMonthDates, isPublicHoliday } from '../../engine/calendar';
import type { CellStatus, Employee } from '../../engine/types';
import { cellKey, coverageKey } from '../../engine/types';
import { EASE_OUT, popoverVariants } from '../../motion/presets';
import { useRosterStore } from '../../store/rosterStore';
import overlayStyles from './CellOverlays.module.css';
import { RosterCell } from './RosterCell';
import styles from './RosterGrid.module.css';

interface RosterGridProps { employees: Employee[]; groupByPod?: boolean; }
const STATUS_OPTIONS: Array<{ status: CellStatus; label: string; keyHint: string }> = [
  { status: 'W', label: 'Working', keyHint: 'W' },
  { status: 'O', label: 'Weekly Off', keyHint: 'O' },
  { status: 'L', label: 'Leave', keyHint: 'L' },
  { status: 'C', label: 'Comp-Off', keyHint: 'C' },
  { status: 'H', label: 'Holiday', keyHint: 'H' },
];

export function RosterGrid({ employees, groupByPod = false }: RosterGridProps) {
  const month = useRosterStore((s) => s.month);
  const pods = useRosterStore((s) => s.pods);
  const brands = useRosterStore((s) => s.brands);
  const processes = useRosterStore((s) => s.processes);
  const assignments = useRosterStore((s) => s.assignments);
  const holidays = useRosterStore((s) => s.holidays);
  const roster = useRosterStore((s) => s.roster);
  const validation = useRosterStore((s) => s.validation);
  const decisionLog = useRosterStore((s) => s.decisionLog);
  const selectedCellKey = useRosterStore((s) => s.selectedCellKey);
  const selectedRangeKeys = useRosterStore((s) => s.selectedRangeKeys);
  const setSelectedCell = useRosterStore((s) => s.setSelectedCell);
  const setCellsStatus = useRosterStore((s) => s.setCellsStatus);
  const lastEditedKeys = useRosterStore((s) => s.lastEditedKeys);
  const lastEditRippleOrigin = useRosterStore((s) => s.lastEditRippleOrigin);
  const generateSweepId = useRosterStore((s) => s.generateSweepId);
  const focusedTarget = useRosterStore((s) => s.focusedTarget);
  const clearFocusedTarget = useRosterStore((s) => s.clearFocusedTarget);
  const setSelectedEmployeeId = useRosterStore((s) => s.setSelectedEmployeeId);
  const setActiveView = useRosterStore((s) => s.setActiveView);

  const dates = useMemo(() => getMonthDates(month), [month]);
  const gridRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const anchorRef = useRef<{ empIdx: number; dateIdx: number } | null>(null);
  const [hoverInfo, setHoverInfo] = useState<{ empId: string; date: string; x: number; y: number } | null>(null);
  const hoverTimerRef = useRef<number | null>(null);
  const [contextMenu, setContextMenu] = useState<{ empId: string; date: string; x: number; y: number } | null>(null);
  const [whyTarget, setWhyTarget] = useState<{ empId: string; date: string; x: number; y: number } | null>(null);

  const brandById = useMemo(() => new Map(brands.map((b) => [b.id, b])), [brands]);
  const podById = useMemo(() => new Map(pods.map((p) => [p.id, p])), [pods]);
  const processById = useMemo(() => new Map(processes.map((p) => [p.id, p])), [processes]);

  const empPrimaryBrand = useMemo(() => {
    const map = new Map<string, string>();
    for (const emp of employees) {
      const procId = assignments.find((a) => a.employeeId === emp.id)?.processId;
      const proc = procId ? processById.get(procId) : undefined;
      if (proc) map.set(emp.id, brandById.get(proc.brandId)?.name ?? '');
      else if (emp.role === 'FLOATER') map.set(emp.id, 'Floater');
    }
    return map;
  }, [employees, assignments, processById, brandById]);

  const empProcessesMap = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const a of assignments) {
      const list = map.get(a.employeeId) ?? [];
      list.push(a.processId);
      map.set(a.employeeId, list);
    }
    return map;
  }, [assignments]);

  const cellFlags = useMemo(() => {
    const errorCells = new Set<string>();
    const belowMinCells = new Set<string>();
    const warningCells = new Set<string>();
    for (const issue of validation.issues) {
      if (!issue.date) continue;
      if (issue.employeeId) {
        const k = cellKey(issue.employeeId, issue.date);
        if (issue.severity === 'ERROR') errorCells.add(k);
        else warningCells.add(k);
      }
      if (issue.processId) {
        const assignees = assignments.filter((a) => a.processId === issue.processId).map((a) => a.employeeId);
        for (const empId of assignees) {
          const k = cellKey(empId, issue.date);
          if (issue.code === 'ZERO_COVERAGE') errorCells.add(k);
          else if (issue.code === 'BELOW_MINIMUM') belowMinCells.add(k);
          else if (issue.severity === 'WARNING') warningCells.add(k);
        }
      }
    }
    return { errorCells, belowMinCells, warningCells };
  }, [validation.issues, assignments]);

  const rangeSet = useMemo(() => new Set(selectedRangeKeys), [selectedRangeKeys]);
  const editedSet = useMemo(() => new Set(lastEditedKeys), [lastEditedKeys]);

  const computeRangeKeys = useCallback((aEmp: number, aDate: number, bEmp: number, bDate: number): string[] => {
    const rMin = Math.min(aEmp, bEmp); const rMax = Math.max(aEmp, bEmp);
    const cMin = Math.min(aDate, bDate); const cMax = Math.max(aDate, bDate);
    const keys: string[] = [];
    for (let r = rMin; r <= rMax; r++) for (let c = cMin; c <= cMax; c++) if (employees[r] && dates[c]) keys.push(cellKey(employees[r].id, dates[c]));
    return keys;
  }, [employees, dates]);

  useEffect(() => {
    const onMouseUp = () => setIsDragging(false);
    const onGlobalClick = () => setContextMenu(null);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('click', onGlobalClick);
    return () => { window.removeEventListener('mouseup', onMouseUp); window.removeEventListener('click', onGlobalClick); };
  }, []);

  useEffect(() => {
    if (!focusedTarget?.employeeId || !focusedTarget?.date) return;
    const k = cellKey(focusedTarget.employeeId, focusedTarget.date);
    const el = gridRef.current?.querySelector(`[data-cell-key="${k}"]`) as HTMLElement | null;
    if (el) { el.scrollIntoView({ block: 'center', inline: 'center', behavior: 'smooth' }); el.focus(); }
    const t = window.setTimeout(() => clearFocusedTarget(), 500);
    return () => window.clearTimeout(t);
  }, [focusedTarget, clearFocusedTarget]);

  const handleCellMouseDown = useCallback((e: React.MouseEvent, empId: string, date: string) => {
    if (e.button !== 0) return;
    setContextMenu(null); setWhyTarget(null);
    const empIdx = employees.findIndex((emp) => emp.id === empId);
    const dateIdx = dates.indexOf(date);
    const key = cellKey(empId, date);
    if (e.shiftKey && anchorRef.current) {
      setSelectedCell(key, computeRangeKeys(anchorRef.current.empIdx, anchorRef.current.dateIdx, empIdx, dateIdx));
    } else {
      anchorRef.current = { empIdx, dateIdx };
      setSelectedCell(key, [key]);
      setIsDragging(true);
    }
  }, [employees, dates, computeRangeKeys, setSelectedCell]);

  const handleCellMouseEnter = useCallback((empId: string, date: string, el: HTMLElement) => {
    if (isDragging && anchorRef.current) {
      const empIdx = employees.findIndex((emp) => emp.id === empId);
      const dateIdx = dates.indexOf(date);
      const key = cellKey(empId, date);
      setSelectedCell(key, computeRangeKeys(anchorRef.current.empIdx, anchorRef.current.dateIdx, empIdx, dateIdx));
      return;
    }
    if (hoverTimerRef.current !== null) window.clearTimeout(hoverTimerRef.current);
    const rect = el.getBoundingClientRect();
    hoverTimerRef.current = window.setTimeout(() => {
      setHoverInfo({ empId, date, x: Math.min(rect.left, window.innerWidth - 284), y: rect.bottom + 8 > window.innerHeight - 160 ? rect.top - 150 : rect.bottom + 6 });
    }, 260);
  }, [isDragging, employees, dates, computeRangeKeys, setSelectedCell]);

  const handleCellMouseLeave = useCallback(() => {
    if (hoverTimerRef.current !== null) { window.clearTimeout(hoverTimerRef.current); hoverTimerRef.current = null; }
    setHoverInfo(null);
  }, []);

  const handleCellContextMenu = useCallback((e: React.MouseEvent, empId: string, date: string) => {
    e.preventDefault(); setHoverInfo(null);
    const key = cellKey(empId, date);
    if (!rangeSet.has(key)) setSelectedCell(key, [key]);
    setContextMenu({ empId, date, x: Math.min(e.clientX, window.innerWidth - 210), y: Math.min(e.clientY, window.innerHeight - 230) });
  }, [rangeSet, setSelectedCell]);

  const handleGridKeyDown = (e: React.KeyboardEvent) => {
    if (!selectedCellKey) return;
    const [empId, date] = selectedCellKey.split('::');
    const empIdx = employees.findIndex((emp) => emp.id === empId);
    const dateIdx = dates.indexOf(date);
    if (empIdx === -1 || dateIdx === -1) return;
    const keyUpper = e.key.toUpperCase();
    if (keyUpper === 'W' || keyUpper === 'O' || keyUpper === 'L' || keyUpper === 'C' || keyUpper === 'H') {
      e.preventDefault();
      setCellsStatus(selectedRangeKeys.length > 0 ? selectedRangeKeys : [selectedCellKey], keyUpper as CellStatus, selectedCellKey);
      return;
    }
    let nextEmp = empIdx; let nextDate = dateIdx;
    if (e.key === 'ArrowRight') nextDate = Math.min(dates.length - 1, dateIdx + 1);
    else if (e.key === 'ArrowLeft') nextDate = Math.max(0, dateIdx - 1);
    else if (e.key === 'ArrowDown') nextEmp = Math.min(employees.length - 1, empIdx + 1);
    else if (e.key === 'ArrowUp') nextEmp = Math.max(0, empIdx - 1);
    else return;
    e.preventDefault();
    const nextKey = cellKey(employees[nextEmp].id, dates[nextDate]);
    anchorRef.current = { empIdx: nextEmp, dateIdx: nextDate };
    setSelectedCell(nextKey, [nextKey]);
    (gridRef.current?.querySelector(`[data-cell-key="${nextKey}"]`) as HTMLElement | null)?.focus();
  };

  const rippleOrigin = useMemo(() => {
    if (!lastEditRippleOrigin) return null;
    const [oEmpId, oDate] = lastEditRippleOrigin.split('::');
    return { empIdx: employees.findIndex((e) => e.id === oEmpId), dateIdx: dates.indexOf(oDate) };
  }, [lastEditRippleOrigin, employees, dates]);

  const rowsWithDividers = useMemo(() => {
    const items: Array<{ type: 'pod'; podId: string; name: string; leadName: string } | { type: 'emp'; emp: Employee; rowIndex: number }> = [];
    let lastPodId = '';
    employees.forEach((emp, idx) => {
      if (groupByPod && emp.podId !== lastPodId) {
        lastPodId = emp.podId;
        const pod = podById.get(emp.podId);
        const lead = employees.find((e) => e.id === pod?.leadEmployeeId)?.name ?? '';
        items.push({ type: 'pod', podId: emp.podId, name: pod?.name ?? emp.podId, leadName: lead });
      }
      items.push({ type: 'emp', emp, rowIndex: idx });
    });
    return items;
  }, [employees, groupByPod, podById]);

  const hoverEmployee = hoverInfo ? employees.find((e) => e.id === hoverInfo.empId) : null;
  const whyDecisions = useMemo(() => {
    if (!whyTarget) return [];
    const matching = decisionLog.filter((d) => d.employeeId === whyTarget.empId && d.date === whyTarget.date);
    const matchingIssues = validation.issues.filter((i) => i.employeeId === whyTarget.empId && i.date === whyTarget.date);
    return [...matching.map((m) => m.reason), ...matchingIssues.map((i) => `${i.severity}: ${i.message}`)];
  }, [whyTarget, decisionLog, validation.issues]);

  return (
    <div className={styles.gridShell}>
      {selectedRangeKeys.length > 1 && (
        <div className={styles.bulkBar}>
          <span className="mono">{selectedRangeKeys.length} cells selected</span>
          <div className={styles.bulkActions}>
            {STATUS_OPTIONS.map((opt) => (
              <button key={opt.status} type="button" className={styles.bulkBtn} onClick={() => setCellsStatus(selectedRangeKeys, opt.status, selectedCellKey ?? undefined)}>
                {opt.keyHint} · {opt.label}
              </button>
            ))}
          </div>
        </div>
      )}

      <div ref={gridRef} className={styles.gridScroll} role="grid" aria-label="Monthly roster schedule grid" onKeyDown={handleGridKeyDown}>
        <div className={styles.gridTable}>
          <div className={styles.headerRow} role="row">
            <div className={styles.cornerCell} role="columnheader"><span>Employee</span><span className="mono">{employees.length}</span></div>
            {dates.map((date) => {
              const dow = getDayOfWeek(date);
              const hol = isPublicHoliday(date, holidays);
              return (
                <div key={date} role="columnheader" title={hol ? `${formatShortDate(date)} · ${hol.name}` : `${getDayName(dow)} ${formatShortDate(date)}`} className={`${styles.dayHeader} ${hol ? styles.dayHeaderHoliday : ''} ${dow === 0 ? styles.dayHeaderSunday : ''}`}>
                  <span>{getDayName(dow).slice(0, 1)}</span><span className={styles.dayNum}>{date.slice(8, 10)}</span>
                </div>
              );
            })}
          </div>

          {rowsWithDividers.map((item) => {
            if (item.type === 'pod') {
              return <div key={`div-${item.podId}`} className={styles.podDivider}><span className={styles.podDividerTitle}>{item.name}</span>{item.leadName && <span className={styles.podDividerMeta}>Lead: {item.leadName}</span>}</div>;
            }
            const { emp, rowIndex } = item;
            return (
              <motion.div key={`${emp.id}-${generateSweepId}`} role="row" className={styles.empRow} initial={generateSweepId > 0 ? { opacity: 0, y: 4 } : false} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.16, ease: EASE_OUT, delay: generateSweepId > 0 ? Math.min(rowIndex * 0.012, 0.34) : 0 }}>
                <button type="button" className={styles.empCell} onClick={() => { setSelectedEmployeeId(emp.id); setActiveView('employee'); }} title={`Open ${emp.name} schedule`}>
                  <span className={styles.empNameWrap}><span className={styles.empName}>{emp.name}</span>{emp.role !== 'SPECIALIST' && <span className={styles.roleTag}>{emp.role === 'LEAD' ? 'LD' : 'FL'}</span>}</span>
                  <span className={styles.brandHint}>{empPrimaryBrand.get(emp.id) ?? ''}</span>
                </button>
                {dates.map((date, dateIdx) => {
                  const k = cellKey(emp.id, date);
                  const wasEdited = editedSet.has(k);
                  const rippleDelayMs = wasEdited && rippleOrigin && rippleOrigin.empIdx >= 0 && rippleOrigin.dateIdx >= 0 ? Math.min((Math.abs(rowIndex - rippleOrigin.empIdx) + Math.abs(dateIdx - rippleOrigin.dateIdx)) * 20, 180) : 0;
                  return (
                    <RosterCell key={k} employeeId={emp.id} date={date} status={roster.cells[k] ?? 'W'} isSunday={getDayOfWeek(date) === 0} isSelected={selectedCellKey === k} isInRange={rangeSet.has(k)} hasError={cellFlags.errorCells.has(k)} hasBelowMin={cellFlags.belowMinCells.has(k)} hasWarning={cellFlags.warningCells.has(k)} wasEdited={wasEdited} rippleDelayMs={rippleDelayMs} onMouseDown={handleCellMouseDown} onMouseEnter={handleCellMouseEnter} onMouseLeave={handleCellMouseLeave} onContextMenu={handleCellContextMenu} />
                  );
                })}
              </motion.div>
            );
          })}
        </div>
      </div>

      <AnimatePresence>
        {hoverInfo && hoverEmployee && !contextMenu && !whyTarget && (
          <motion.div initial={{ opacity: 0, y: 2 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.08 }} className={overlayStyles.hoverCard} style={{ left: hoverInfo.x, top: hoverInfo.y }}>
            <div className={overlayStyles.hcHeader}><span className={overlayStyles.hcName}>{hoverEmployee.name}</span><span className={`mono ${overlayStyles.hcDate}`}>{formatShortDate(hoverInfo.date)}</span></div>
            <div className={overlayStyles.hcMeta}>{podById.get(hoverEmployee.podId)?.name} · {hoverEmployee.role} · Status: <strong className="mono">{roster.cells[cellKey(hoverEmployee.id, hoverInfo.date)] ?? 'W'}</strong></div>
            <div className={overlayStyles.hcProcList}>
              {(empProcessesMap.get(hoverEmployee.id) ?? []).length === 0 ? <span className={overlayStyles.hcMeta}>Unassigned floater capacity</span> : (empProcessesMap.get(hoverEmployee.id) ?? []).map((pid) => {
                const proc = processById.get(pid); const brand = proc ? brandById.get(proc.brandId) : undefined;
                const cov = validation.processCoverage[coverageKey(pid, hoverInfo.date)];
                return <div key={pid} className={overlayStyles.hcProcRow}><span>{brand?.name} · {proc?.name}</span><span className="mono">{cov?.isOperating ? `${cov.actual}/${cov.required}` : 'Closed'}</span></div>;
              })}
            </div>
            <div className={overlayStyles.hcMeta}>Right-click for status or &ldquo;Why?&rdquo; log</div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {contextMenu && (
          <motion.div variants={popoverVariants} initial="initial" animate="animate" exit="exit" className={overlayStyles.contextMenu} style={{ left: contextMenu.x, top: contextMenu.y }} onClick={(e) => e.stopPropagation()}>
            {STATUS_OPTIONS.map((opt) => (
              <button key={opt.status} type="button" className={overlayStyles.ctxItem} onClick={() => {
                const targets = selectedRangeKeys.length > 0 ? selectedRangeKeys : [cellKey(contextMenu.empId, contextMenu.date)];
                setCellsStatus(targets, opt.status, cellKey(contextMenu.empId, contextMenu.date));
                setContextMenu(null);
              }}>
                <span>Set {opt.label}</span><span className="mono">{opt.keyHint}</span>
              </button>
            ))}
            <div className={overlayStyles.ctxDivider} />
            <button type="button" className={overlayStyles.ctxItem} onClick={() => { setWhyTarget({ empId: contextMenu.empId, date: contextMenu.date, x: contextMenu.x, y: contextMenu.y }); setContextMenu(null); }}>
              <span>Why this status?</span><HelpCircle size={13} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {whyTarget && (
          <motion.div variants={popoverVariants} initial="initial" animate="animate" exit="exit" className={overlayStyles.whyPopover} style={{ left: Math.min(whyTarget.x, window.innerWidth - 330), top: Math.min(whyTarget.y, window.innerHeight - 200) }}>
            <div className={overlayStyles.whyTitle}><span>Why? · {employees.find((e) => e.id === whyTarget.empId)?.name} ({formatShortDate(whyTarget.date)})</span><button type="button" onClick={() => setWhyTarget(null)} aria-label="Close popover"><X size={14} /></button></div>
            {whyDecisions.length === 0 ? <div className={overlayStyles.whyItem}>Default working shift: assigned process operates on this date and no absence/off was placed here.</div> : whyDecisions.map((text, i) => <div key={i} className={overlayStyles.whyItem}>{text}</div>)}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
