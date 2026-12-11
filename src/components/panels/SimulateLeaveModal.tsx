import { Check, ShieldCheck, UserCheck, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useMemo, useState } from 'react';
import { recommendBackups } from '../../engine/backups';
import { formatShortDate, getMonthDates } from '../../engine/calendar';
import type { EngineContext, Roster } from '../../engine/types';
import { cellKey, coverageKey } from '../../engine/types';
import { revalidateIncremental } from '../../engine/validate';
import { sheetBackdropVariants, sheetPanelVariants } from '../../motion/presets';
import { useRosterStore } from '../../store/rosterStore';
import styles from './Panels.module.css';

type ScenarioMode = 'sole' | 'multi' | 'custom';

export function SimulateLeaveModal() {
  const open = useRosterStore((s) => s.simulateLeaveOpen);
  const setOpen = useRosterStore((s) => s.setSimulateLeaveOpen);

  const pods = useRosterStore((s) => s.pods);
  const employees = useRosterStore((s) => s.employees);
  const brands = useRosterStore((s) => s.brands);
  const processes = useRosterStore((s) => s.processes);
  const assignments = useRosterStore((s) => s.assignments);
  const absences = useRosterStore((s) => s.absences);
  const holidays = useRosterStore((s) => s.holidays);
  const month = useRosterStore((s) => s.month);
  const roster = useRosterStore((s) => s.roster);
  const applyResolution = useRosterStore((s) => s.applyResolution);
  const setCellStatus = useRosterStore((s) => s.setCellStatus);
  const jumpToTarget = useRosterStore((s) => s.jumpToTarget);

  const [scenario, setScenario] = useState<ScenarioMode>('sole');
  const [customEmpId, setCustomEmpId] = useState('emp-02');
  const [customDate, setCustomDate] = useState(`${month}-14`);

  const dates = useMemo(() => getMonthDates(month), [month]);

  // Determine active target employee + date based on selected scenario
  const target = useMemo(() => {
    if (scenario === 'sole') {
      return {
        empId: 'emp-02', // Diya Nair -> Kora CS + NDR (sole resource)
        date: `${month}-14`,
        title: 'Sole-Resource Brand Leave (Kora)',
      };
    }
    if (scenario === 'multi') {
      return {
        empId: 'emp-24', // Manish Tiwari -> Nyra Cosmetics CS (3 staff, minStaff=2)
        date: `${month}-10`,
        title: '3-Employee Brand Leave (Nyra Cosmetics)',
      };
    }
    return {
      empId: customEmpId,
      date: customDate,
      title: 'Custom Leave Simulation',
    };
  }, [scenario, month, customEmpId, customDate]);

  const simulation = useMemo(() => {
    const ctx: EngineContext = { pods, employees, brands, processes, assignments, absences, holidays };
    const emp = employees.find((e) => e.id === target.empId);
    if (!emp) return null;

    const k = cellKey(emp.id, target.date);
    const simulatedRoster: Roster = {
      ...roster,
      cells: { ...roster.cells, [k]: 'L' },
    };

    const delta = revalidateIncremental(roster, simulatedRoster, [k], ctx);
    const empProcs = assignments
      .filter((a) => a.employeeId === emp.id)
      .map((a) => processes.find((p) => p.id === a.processId))
      .filter((p): p is NonNullable<typeof p> => Boolean(p));

    const procResults = empProcs.map((proc) => {
      const brand = brands.find((b) => b.id === proc.brandId);
      const cov = delta.validation.processCoverage[coverageKey(proc.id, target.date)];
      const hasGap = cov ? cov.isOperating && cov.actual < cov.required : false;
      const backups = hasGap ? recommendBackups(proc.id, target.date, simulatedRoster, ctx).slice(0, 4) : [];
      return { proc, brand, cov, hasGap, backups };
    });

    const anyGap = procResults.some((r) => r.hasGap);
    return { emp, procResults, anyGap, delta };
  }, [pods, employees, brands, processes, assignments, absences, holidays, roster, target]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className={styles.backdrop}
          variants={sheetBackdropVariants}
          initial="initial"
          animate="animate"
          exit="exit"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
        >
          <motion.div
            className={styles.sheet}
            variants={sheetPanelVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            role="dialog"
            aria-label="Simulate leave impact"
          >
            <div className={styles.sheetHeader}>
              <h2 className={styles.sheetTitle}>Simulate Leave & Backup Ranker</h2>
              <button type="button" onClick={() => setOpen(false)} aria-label="Close simulate leave modal">
                <X size={16} />
              </button>
            </div>

            <div className={styles.sheetBody}>
              <div className={styles.tabRow} style={{ marginBottom: 0 }}>
                <button
                  type="button"
                  className={`${styles.tabBtn} ${scenario === 'sole' ? styles.tabBtnActive : ''}`}
                  onClick={() => setScenario('sole')}
                >
                  (a) Sole-resource brand
                </button>
                <button
                  type="button"
                  className={`${styles.tabBtn} ${scenario === 'multi' ? styles.tabBtnActive : ''}`}
                  onClick={() => setScenario('multi')}
                >
                  (b) 3-employee brand
                </button>
                <button
                  type="button"
                  className={`${styles.tabBtn} ${scenario === 'custom' ? styles.tabBtnActive : ''}`}
                  onClick={() => setScenario('custom')}
                >
                  Custom
                </button>
              </div>

              {scenario === 'custom' && (
                <div className={styles.actionRow}>
                  <select
                    aria-label="Employee to simulate"
                    value={customEmpId}
                    onChange={(e) => setCustomEmpId(e.target.value)}
                    style={{
                      height: 30,
                      padding: '0 8px',
                      borderRadius: 6,
                      border: '1px solid var(--border-hairline)',
                      background: 'var(--bg-app)',
                    }}
                  >
                    {employees.filter((e) => e.active).map((e) => (
                      <option key={e.id} value={e.id}>{e.name}</option>
                    ))}
                  </select>
                  <select
                    aria-label="Date to simulate"
                    value={customDate}
                    onChange={(e) => setCustomDate(e.target.value)}
                    style={{
                      height: 30,
                      padding: '0 8px',
                      borderRadius: 6,
                      border: '1px solid var(--border-hairline)',
                      background: 'var(--bg-app)',
                    }}
                  >
                    {dates.map((d) => (
                      <option key={d} value={d}>{formatShortDate(d)} ({d})</option>
                    ))}
                  </select>
                </div>
              )}

              {simulation && (
                <>
                  <div className={styles.stepCard}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                      <span className={styles.stepTitle}>
                        {target.title}: {simulation.emp.name} on {formatShortDate(target.date)}
                      </span>
                      <span className={`${styles.sevTag} ${simulation.anyGap ? styles.sevError : styles.sevWarning}`}>
                        {simulation.anyGap ? 'COVERAGE GAP' : 'COVERED'}
                      </span>
                    </div>
                    <span className={styles.stepBody}>
                      {simulation.anyGap
                        ? `Setting ${simulation.emp.name} to Leave (L) drops coverage below minimum on ${formatShortDate(target.date)}. Ranked backups below exclude anyone whose move creates another gap.`
                        : `Remaining team members still satisfy minimum staffing on ${formatShortDate(target.date)} without introducing a coverage error.`}
                    </span>
                  </div>

                  {simulation.procResults.map(({ proc, brand, cov, hasGap, backups }) => (
                    <div key={proc.id} className={styles.issueCard}>
                      <div className={styles.issueTop}>
                        <span className={styles.stepTitle}>
                          {brand?.name} · {proc.name}
                        </span>
                        <span className="mono" style={{ fontSize: 11 }}>
                          {cov?.isOperating ? `${cov.actual}/${cov.required} staffed` : 'Non-operating day'}
                        </span>
                      </div>

                      {!hasGap ? (
                        <div className={styles.whyBox} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <ShieldCheck size={14} />
                          <span>
                            Covered: {cov?.actual ?? 0} remaining active staff meet minStaff={cov?.required ?? 0}.
                          </span>
                        </div>
                      ) : (
                        <div className={styles.issueActions}>
                          <div className="label-caps" style={{ marginBottom: 2 }}>
                            Ranked Backup Candidates ({backups.length})
                          </div>
                          {backups.length === 0 ? (
                            <div className={styles.whyBox}>No free backup available without creating another gap.</div>
                          ) : (
                            backups.map((cand) => (
                              <button
                                key={cand.employeeId}
                                type="button"
                                className={`${styles.smallBtn} ${styles.fixBtn}`}
                                onClick={() => {
                                  setCellStatus(simulation.emp.id, target.date, 'L');
                                  applyResolution({
                                    id: `sim-assign-${proc.id}-${cand.employeeId}`,
                                    label: `Assigned ${cand.name} to cover ${brand?.name} · ${proc.name} on ${formatShortDate(target.date)}`,
                                    actionType: 'ASSIGN_BACKUP',
                                    employeeId: cand.employeeId,
                                    processId: proc.id,
                                    date: target.date,
                                    targetStatus: 'W',
                                  });
                                  jumpToTarget({ employeeId: cand.employeeId, date: target.date });
                                  setOpen(false);
                                }}
                              >
                                <span style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                                  <span style={{ fontWeight: 600 }}>
                                    <UserCheck size={12} style={{ verticalAlign: 'middle', marginRight: 5 }} />
                                    {cand.name} · {cand.rankTier.replace('_', ' ')}
                                  </span>
                                  <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>{cand.reason}</span>
                                </span>
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontWeight: 600 }}>
                                  Assign <Check size={12} />
                                </span>
                              </button>
                            ))
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </>
              )}
            </div>

            <div className={styles.sheetFooter}>
              <button
                type="button"
                className={styles.secondaryBtn}
                onClick={() => {
                  if (simulation) {
                    setCellStatus(simulation.emp.id, target.date, 'L');
                    jumpToTarget({ employeeId: simulation.emp.id, date: target.date });
                  }
                  setOpen(false);
                }}
              >
                Apply Leave Only
              </button>
              <button type="button" className={styles.primaryBtn} onClick={() => setOpen(false)}>
                Close
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
