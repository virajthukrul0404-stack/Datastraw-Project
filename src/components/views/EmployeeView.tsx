import { ChevronDown } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { formatShortDate, getDayName, getDayOfWeek, getMonthDates } from '../../engine/calendar';
import type { CellStatus } from '../../engine/types';
import { cellKey } from '../../engine/types';
import { popoverVariants } from '../../motion/presets';
import { useRosterStore } from '../../store/rosterStore';
import styles from './Views.module.css';

const CYCLE_ORDER: CellStatus[] = ['W', 'O', 'L', 'C', 'H'];

export function EmployeeView() {
  const employees = useRosterStore((s) => s.employees);
  const pods = useRosterStore((s) => s.pods);
  const brands = useRosterStore((s) => s.brands);
  const processes = useRosterStore((s) => s.processes);
  const assignments = useRosterStore((s) => s.assignments);
  const month = useRosterStore((s) => s.month);
  const roster = useRosterStore((s) => s.roster);
  const decisionLog = useRosterStore((s) => s.decisionLog);
  const selectedEmployeeId = useRosterStore((s) => s.selectedEmployeeId);
  const setSelectedEmployeeId = useRosterStore((s) => s.setSelectedEmployeeId);
  const setCellStatus = useRosterStore((s) => s.setCellStatus);

  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => { if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false); };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const emp = employees.find((e) => e.id === selectedEmployeeId) ?? employees[0];
  const pod = pods.find((p) => p.id === emp?.podId);
  const dates = useMemo(() => getMonthDates(month), [month]);

  const empProcesses = useMemo(() => {
    if (!emp) return [];
    return assignments.filter((a) => a.employeeId === emp.id).map((a) => {
      const proc = processes.find((p) => p.id === a.processId);
      const brand = proc ? brands.find((b) => b.id === proc.brandId) : undefined;
      return proc ? `${brand?.name ?? ''} · ${proc.name}` : a.processId;
    });
  }, [emp, assignments, processes, brands]);

  const stats = useMemo(() => {
    const counts: Record<CellStatus, number> = { W: 0, O: 0, L: 0, C: 0, H: 0 };
    let maxStreak = 0; let streak = 0;
    if (!emp) return { counts, maxStreak };
    for (const date of dates) {
      const s = roster.cells[cellKey(emp.id, date)] ?? 'W';
      counts[s]++;
      if (s === 'W') { streak++; if (streak > maxStreak) maxStreak = streak; } else streak = 0;
    }
    return { counts, maxStreak };
  }, [emp, dates, roster.cells]);

  const empDecisions = useMemo(() => (emp ? decisionLog.filter((d) => d.employeeId === emp.id) : []), [emp, decisionLog]);
  if (!emp) return null;

  return (
    <div className={styles.viewRoot}>
      <div className={styles.viewHeader}>
        <div className={styles.titleGroup}>
          <h1 className={styles.title}>{emp.name}</h1>
          <span className={styles.subtitle}>{pod?.name} · {emp.role} · Preferred Off: {emp.preferredWeeklyOffDays.map(getDayName).join(', ') || 'None'} · {empProcesses.length > 0 ? empProcesses.join(', ') : 'Unassigned Floater'}</span>
        </div>
        <div ref={menuRef} style={{ position: 'relative' }}>
          <button type="button" className={styles.filterBtn} onClick={() => setMenuOpen((o) => !o)} style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            <span>{emp.name}</span><ChevronDown size={13} />
          </button>
          <AnimatePresence>
            {menuOpen && (
              <motion.div variants={popoverVariants} initial="initial" animate="animate" exit="exit" style={{ position: 'absolute', right: 0, top: 'calc(100% + 6px)', zIndex: 60, width: 220, maxHeight: 280, overflowY: 'auto', padding: 4, borderRadius: 'var(--radius-panel)', background: 'var(--bg-raised)', border: '1px solid var(--border-hairline)', boxShadow: 'var(--shadow-float)', display: 'flex', flexDirection: 'column', gap: 2 }}>
                {employees.map((e) => (
                  <button key={e.id} type="button" className={`${styles.filterBtn} ${e.id === emp.id ? styles.filterBtnActive : ''}`} style={{ border: 'none', textAlign: 'left', justifyContent: 'space-between', display: 'flex', alignItems: 'center' }} onClick={() => { setSelectedEmployeeId(e.id); setMenuOpen(false); }}>
                    <span>{e.name}</span><span className="mono" style={{ fontSize: 10, color: 'var(--text-muted)' }}>{e.role.slice(0, 3)}</span>
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <div className={styles.empStatsGrid}>
        <div className={styles.statCard}><span className="label-caps">Working</span><span className={styles.statVal}>{stats.counts.W}</span></div>
        <div className={styles.statCard}><span className="label-caps">Offs</span><span className={styles.statVal}>{stats.counts.O}</span></div>
        <div className={styles.statCard}><span className="label-caps">Leaves</span><span className={styles.statVal}>{stats.counts.L}</span></div>
        <div className={styles.statCard}><span className="label-caps">Comp-Offs</span><span className={styles.statVal}>{stats.counts.C}</span></div>
        <div className={styles.statCard}><span className="label-caps">Holidays</span><span className={styles.statVal}>{stats.counts.H}</span></div>
        <div className={styles.statCard}><span className="label-caps">Max Streak</span><span className={styles.statVal}>{stats.maxStreak}d</span></div>
      </div>

      <div className={styles.monthCalGrid}>
        {dates.map((date) => {
          const status = roster.cells[cellKey(emp.id, date)] ?? 'W';
          const nextStatus = CYCLE_ORDER[(CYCLE_ORDER.indexOf(status) + 1) % CYCLE_ORDER.length];
          const pattern = status === 'O' ? 'pattern-off' : status === 'L' ? 'pattern-leave' : status === 'C' ? 'pattern-compoff' : status === 'H' ? 'pattern-holiday' : '';
          return (
            <button key={date} type="button" className={styles.calDayCard} onClick={() => setCellStatus(emp.id, date, nextStatus)} title="Click to cycle status (W -> O -> L -> C -> H)">
              <div className={styles.calDayTop}><span>{getDayName(getDayOfWeek(date))}</span><span>{date.slice(8, 10)}</span></div>
              <span className={`${styles.calStatusPill} ${pattern}`}>{status}</span>
            </button>
          );
        })}
      </div>

      <div className={styles.decisionList}>
        <div className="label-caps">Engine Decision Log ({empDecisions.length})</div>
        {empDecisions.length === 0 ? <div className={styles.subtitle}>No special scheduling overrides recorded for {emp.name}.</div> : empDecisions.map((d) => (
          <div key={d.id} className={styles.decisionItem}>
            <span>{d.reason}</span>
            {d.date && <span className="mono" style={{ fontSize: 11, whiteSpace: 'nowrap', flexShrink: 0 }}>{formatShortDate(d.date)}</span>}
          </div>
        ))}
      </div>
    </div>
  );
}
