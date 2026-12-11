import { useMemo, useState } from 'react';
import { getMonthDates } from '../../engine/calendar';
import type { CalendarType } from '../../engine/types';
import { coverageKey } from '../../engine/types';
import { useRosterStore } from '../../store/rosterStore';
import styles from './Views.module.css';

export function ProcessView() {
  const processes = useRosterStore((s) => s.processes);
  const brands = useRosterStore((s) => s.brands);
  const assignments = useRosterStore((s) => s.assignments);
  const employees = useRosterStore((s) => s.employees);
  const month = useRosterStore((s) => s.month);
  const validation = useRosterStore((s) => s.validation);
  const jumpToTarget = useRosterStore((s) => s.jumpToTarget);

  const [calFilter, setCalFilter] = useState<'ALL' | CalendarType>('ALL');
  const dates = useMemo(() => getMonthDates(month), [month]);
  const brandById = useMemo(() => new Map(brands.map((b) => [b.id, b])), [brands]);
  const empById = useMemo(() => new Map(employees.map((e) => [e.id, e])), [employees]);
  const filtered = useMemo(() => (calFilter === 'ALL' ? processes : processes.filter((p) => p.calendarType === calFilter)), [processes, calFilter]);

  return (
    <div className={styles.viewRoot}>
      <div className={styles.viewHeader}>
        <div className={styles.titleGroup}>
          <h1 className={styles.title}>Process Operating Calendars</h1>
          <span className={styles.subtitle}>Operating calendar requirements strictly separate from employee weekly offs ({filtered.length} processes)</span>
        </div>
        <div className={styles.filterGroup}>
          {(['ALL', 'ALL_365', 'ALL_EXCEPT_HOLIDAYS', 'OFF_SUNDAY_AND_HOLIDAYS'] as const).map((type) => (
            <button key={type} type="button" className={`${styles.filterBtn} ${calFilter === type ? styles.filterBtnActive : ''}`} onClick={() => setCalFilter(type)}>
              {type === 'ALL' ? 'All Calendars' : type}
            </button>
          ))}
        </div>
      </div>

      <div className={styles.brandList}>
        {filtered.map((proc) => {
          const brandName = brandById.get(proc.brandId)?.name ?? proc.brandId;
          const assignees = assignments.filter((a) => a.processId === proc.id).map((a) => empById.get(a.employeeId)).filter((e): e is NonNullable<typeof e> => Boolean(e));
          const opDays = dates.filter((d) => validation.processCoverage[coverageKey(proc.id, d)]?.isOperating).length;
          const gapDays = dates.filter((d) => { const cov = validation.processCoverage[coverageKey(proc.id, d)]; return cov?.isOperating && cov.actual < cov.required; }).length;
          return (
            <div key={proc.id} className={styles.brandCard}>
              <div className={styles.brandCardHeader}>
                <div className={styles.brandNameRow}>
                  <span className={styles.brandName}>{brandName} · {proc.name}</span>
                  <span className={styles.badge}>{proc.calendarType}</span>
                  <span className={styles.badge}>Min {proc.minStaffDefault}</span>
                  {gapDays > 0 && <span className={`${styles.badge} ${styles.badgeInverted}`}>{gapDays} gap day{gapDays > 1 ? 's' : ''}</span>}
                </div>
                <span className="mono" style={{ fontSize: 11, color: 'var(--text-muted)', whiteSpace: 'nowrap', flexShrink: 0 }}>{opDays} op days · {assignees.length} assigned</span>
              </div>
              <div className={styles.procRow}>
                <div className={styles.filterGroup}>
                  {assignees.map((emp) => (
                    <button key={emp.id} type="button" className={styles.filterBtn} onClick={() => jumpToTarget({ employeeId: emp.id, date: dates[0] })}>
                      {emp.name} ({emp.role === 'FLOATER' ? 'Floater' : emp.role === 'LEAD' ? 'Lead' : 'Specialist'})
                    </button>
                  ))}
                  {assignees.length === 0 && <span className={styles.subtitle}>No assigned employees</span>}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
