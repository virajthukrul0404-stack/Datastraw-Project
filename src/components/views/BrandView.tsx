import { motion } from 'motion/react';
import { useMemo, useState } from 'react';
import { formatShortDate, getMonthDates } from '../../engine/calendar';
import { coverageKey } from '../../engine/types';
import { SPRINGS } from '../../motion/presets';
import { useRosterStore } from '../../store/rosterStore';
import styles from './Views.module.css';

type BrandFilter = 'all' | 'single' | 'multi' | 'gaps';
const CAL_LABELS = { ALL_365: '365 Days', ALL_EXCEPT_HOLIDAYS: 'Excl. Holidays', OFF_SUNDAY_AND_HOLIDAYS: 'Off Sun & Hol' } as const;

export function BrandView() {
  const brands = useRosterStore((s) => s.brands);
  const processes = useRosterStore((s) => s.processes);
  const assignments = useRosterStore((s) => s.assignments);
  const employees = useRosterStore((s) => s.employees);
  const month = useRosterStore((s) => s.month);
  const validation = useRosterStore((s) => s.validation);
  const affectedBrandIds = useRosterStore((s) => s.affectedBrandIds);
  const jumpToTarget = useRosterStore((s) => s.jumpToTarget);

  const [filter, setFilter] = useState<BrandFilter>('all');
  const dates = useMemo(() => getMonthDates(month), [month]);
  const empById = useMemo(() => new Map(employees.map((e) => [e.id, e])), [employees]);
  const affectedSet = useMemo(() => new Set(affectedBrandIds), [affectedBrandIds]);

  const brandMeta = useMemo(() => {
    return brands.map((brand) => {
      const procs = processes.filter((p) => p.brandId === brand.id);
      const uniqueEmpIds = new Set<string>();
      for (const proc of procs) for (const a of assignments) if (a.processId === proc.id) uniqueEmpIds.add(a.employeeId);
      const hasGap = validation.issues.some((i) => i.brandId === brand.id && (i.code === 'ZERO_COVERAGE' || i.code === 'BELOW_MINIMUM'));
      return { brand, procs, staffCount: uniqueEmpIds.size, firstEmpId: Array.from(uniqueEmpIds)[0], hasGap };
    });
  }, [brands, processes, assignments, validation.issues]);

  const visible = useMemo(() => {
    if (filter === 'single') return brandMeta.filter((b) => b.staffCount <= 1);
    if (filter === 'multi') return brandMeta.filter((b) => b.staffCount > 1);
    if (filter === 'gaps') return brandMeta.filter((b) => b.hasGap);
    return brandMeta;
  }, [brandMeta, filter]);

  return (
    <div className={styles.viewRoot}>
      <div className={styles.viewHeader}>
        <div className={styles.titleGroup}>
          <h1 className={styles.title}>Brand Coverage Tape</h1>
          <span className={styles.subtitle}>Per-process daily coverage vs operating calendar ({visible.length} brands shown)</span>
        </div>
        <div className={styles.filterGroup}>
          {(['all', 'single', 'multi', 'gaps'] as BrandFilter[]).map((mode) => (
            <button key={mode} type="button" className={`${styles.filterBtn} ${filter === mode ? styles.filterBtnActive : ''}`} onClick={() => setFilter(mode)}>
              {mode === 'all' ? 'All Brands' : mode === 'single' ? 'Single-Resource' : mode === 'multi' ? 'Multi-Employee' : 'With Gaps'}
            </button>
          ))}
        </div>
      </div>

      <div className={styles.brandList}>
        {visible.map(({ brand, procs, staffCount, firstEmpId, hasGap }, brandIdx) => {
          const isAffected = affectedSet.has(brand.id);
          return (
            <motion.section key={brand.id} animate={isAffected ? { opacity: [1, 0.72, 1] } : undefined} transition={{ duration: 0.35, delay: Math.min(brandIdx * 0.03, 0.24) }} className={`${styles.brandCard} ${isAffected ? styles.brandCardAffected : ''}`}>
              <div className={styles.brandCardHeader}>
                <div className={styles.brandNameRow}>
                  <span className={styles.brandName}>{brand.name}</span>
                  <span className={styles.badge}>{staffCount <= 1 ? 'Single-resource' : `${staffCount} staff`}</span>
                  {hasGap && <span className={`${styles.badge} ${styles.badgeInverted}`}>Gap detected</span>}
                </div>
                <span className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>{procs.length} process{procs.length === 1 ? '' : 'es'}</span>
              </div>
              {procs.map((proc) => {
                const assignees = assignments.filter((a) => a.processId === proc.id).map((a) => empById.get(a.employeeId)?.name ?? a.employeeId);
                return (
                  <div key={proc.id} className={styles.procRow}>
                    <div className={styles.procTop}>
                      <div className={styles.procTitle}><span>{proc.name}</span><span className={styles.badge}>{CAL_LABELS[proc.calendarType]}</span><span className={styles.badge}>Min {proc.minStaffDefault}</span></div>
                      <span className={styles.procStaff}>Assigned: {assignees.length > 0 ? assignees.join(', ') : 'None'}</span>
                    </div>
                    <div className={styles.tapeScroll}>
                      <div className={styles.tapeRow} style={{ gridTemplateColumns: `repeat(${dates.length}, minmax(17px, 1fr))` }}>
                        {dates.map((date) => {
                          const cov = validation.processCoverage[coverageKey(proc.id, date)];
                          const isOp = cov?.isOperating ?? false;
                          const req = cov?.required ?? 0;
                          const act = cov?.actual ?? 0;
                          const isZero = isOp && req > 0 && act === 0;
                          const isBelow = isOp && act > 0 && act < req;
                          const barHeight = !isOp ? 4 : isZero ? 18 : Math.min(18, Math.max(8, Math.round((act / Math.max(1, req)) * 14)));
                          return (
                            <button key={date} type="button" className={styles.tapeCell} title={`${brand.name} · ${proc.name} · ${formatShortDate(date)}: ${isOp ? `${act}/${req} staffed` : 'Non-operating day'}`} onClick={() => { if (firstEmpId) jumpToTarget({ employeeId: firstEmpId, date }); }}>
                              <div className={styles.tapeBarWrap}>
                                {!isOp ? <span className={styles.tapeClosed} /> : <motion.span initial={false} animate={{ height: barHeight }} transition={SPRINGS.snappy} className={`${styles.tapeBar} ${isZero ? styles.tapeZero : isBelow ? styles.tapeBelowMin : styles.tapeCovered}`} />}
                              </div>
                              <span className={`${styles.tapeNums} ${isZero ? styles.tapeNumsZero : ''}`}>{isOp ? `${act}/${req}` : '·'}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                );
              })}
            </motion.section>
          );
        })}
      </div>
    </div>
  );
}
