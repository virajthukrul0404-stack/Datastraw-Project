import { Plus, Trash2, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { formatShortDate, getDayName } from '../../engine/calendar';
import type { AbsenceStatus, AbsenceType, CalendarType, EmployeeRole } from '../../engine/types';
import { sheetBackdropVariants, sheetPanelVariants } from '../../motion/presets';
import { useRosterStore } from '../../store/rosterStore';
import panelStyles from '../panels/Panels.module.css';
import styles from './DataManagerSheet.module.css';

type CrudTab = 'employees' | 'pods' | 'brands' | 'assignments' | 'holidays' | 'absences';

export function DataManagerSheet() {
  const open = useRosterStore((s) => s.dataManagerOpen);
  const setOpen = useRosterStore((s) => s.setDataManagerOpen);

  const pods = useRosterStore((s) => s.pods);
  const employees = useRosterStore((s) => s.employees);
  const brands = useRosterStore((s) => s.brands);
  const processes = useRosterStore((s) => s.processes);
  const assignments = useRosterStore((s) => s.assignments);
  const holidays = useRosterStore((s) => s.holidays);
  const absences = useRosterStore((s) => s.absences);
  const month = useRosterStore((s) => s.month);

  const upsertEmployee = useRosterStore((s) => s.upsertEmployee);
  const deleteEmployee = useRosterStore((s) => s.deleteEmployee);
  const upsertPod = useRosterStore((s) => s.upsertPod);
  const upsertBrand = useRosterStore((s) => s.upsertBrand);
  const upsertProcess = useRosterStore((s) => s.upsertProcess);
  const deleteProcess = useRosterStore((s) => s.deleteProcess);
  const toggleAssignment = useRosterStore((s) => s.toggleAssignment);
  const upsertHoliday = useRosterStore((s) => s.upsertHoliday);
  const deleteHoliday = useRosterStore((s) => s.deleteHoliday);
  const upsertAbsence = useRosterStore((s) => s.upsertAbsence);
  const deleteAbsence = useRosterStore((s) => s.deleteAbsence);
  const addToast = useRosterStore((s) => s.addToast);

  const [tab, setTab] = useState<CrudTab>('employees');

  // Form states
  const [empName, setEmpName] = useState('');
  const [empPodId, setEmpPodId] = useState(pods[0]?.id ?? 'pod-alpha');
  const [empRole, setEmpRole] = useState<EmployeeRole>('SPECIALIST');
  const [empPrefDay, setEmpPrefDay] = useState<number>(0);

  const [podName, setPodName] = useState('');
  const [brandName, setBrandName] = useState('');
  const [procBrandId, setProcBrandId] = useState(brands[0]?.id ?? 'brand-kora');
  const [procName, setProcName] = useState('');
  const [procCal, setProcCal] = useState<CalendarType>('OFF_SUNDAY_AND_HOLIDAYS');
  const [procMin, setProcMin] = useState(1);

  const [assignEmpId, setAssignEmpId] = useState(employees[0]?.id ?? 'emp-01');

  const [holDate, setHolDate] = useState(`${month}-15`);
  const [holName, setHolName] = useState('');

  const [absEmpId, setAbsEmpId] = useState(employees[0]?.id ?? 'emp-01');
  const [absDate, setAbsDate] = useState(`${month}-10`);
  const [absType, setAbsType] = useState<AbsenceType>('LEAVE');
  const [absStatus, setAbsStatus] = useState<AbsenceStatus>('approved');

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className={panelStyles.backdrop}
          variants={sheetBackdropVariants}
          initial="initial"
          animate="animate"
          exit="exit"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
        >
          <motion.div
            className={panelStyles.sheet}
            style={{ width: 'min(820px, 95vw)' }}
            variants={sheetPanelVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            role="dialog"
            aria-label="Data manager"
          >
            <div className={panelStyles.sheetHeader}>
              <h2 className={panelStyles.sheetTitle}>Roster Data & Rules</h2>
              <button type="button" onClick={() => setOpen(false)} aria-label="Close data manager">
                <X size={16} />
              </button>
            </div>

            <div className={styles.tabs}>
              {([
                ['employees', `Employees (${employees.length})`],
                ['pods', `Pods (${pods.length})`],
                ['brands', `Brands & Processes (${processes.length})`],
                ['assignments', 'Assignments'],
                ['holidays', `Holidays (${holidays.length})`],
                ['absences', `Leaves & Comp-Offs (${absences.length})`],
              ] as Array<[CrudTab, string]>).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  className={`${styles.tabBtn} ${tab === id ? styles.tabBtnActive : ''}`}
                  onClick={() => setTab(id)}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className={panelStyles.sheetBody}>
              {tab === 'employees' && (
                <>
                  <div className={styles.formRow}>
                    <input
                      className={styles.input}
                      placeholder="New employee name..."
                      value={empName}
                      onChange={(e) => setEmpName(e.target.value)}
                    />
                    <select className={styles.select} value={empPodId} onChange={(e) => setEmpPodId(e.target.value)}>
                      {pods.map((p) => (
                        <option key={p.id} value={p.id}>{p.name}</option>
                      ))}
                    </select>
                    <select className={styles.select} value={empRole} onChange={(e) => setEmpRole(e.target.value as EmployeeRole)}>
                      <option value="SPECIALIST">Specialist</option>
                      <option value="LEAD">Lead</option>
                      <option value="FLOATER">Floater</option>
                    </select>
                    <select className={styles.select} value={empPrefDay} onChange={(e) => setEmpPrefDay(Number(e.target.value))}>
                      {[0, 1, 2, 3, 4, 5, 6].map((d) => (
                        <option key={d} value={d}>Pref Off: {getDayName(d)}</option>
                      ))}
                    </select>
                    <button
                      type="button"
                      className={panelStyles.primaryBtn}
                      onClick={() => {
                        if (!empName.trim()) return;
                        upsertEmployee({
                          id: `emp-${Date.now()}`,
                          name: empName.trim(),
                          podId: empPodId,
                          role: empRole,
                          preferredWeeklyOffDays: [empPrefDay],
                          active: true,
                        });
                        addToast('Added employee', empName.trim());
                        setEmpName('');
                      }}
                    >
                      <Plus size={13} />
                      <span>Add</span>
                    </button>
                  </div>

                  <div className={styles.list}>
                    {employees.map((emp) => (
                      <div key={emp.id} className={styles.row}>
                        <div className={styles.rowMain}>
                          <span className={styles.rowTitle}>{emp.name}</span>
                          <span className={styles.rowSub}>
                            {pods.find((p) => p.id === emp.podId)?.name} · {emp.role} · Pref off:{' '}
                            {emp.preferredWeeklyOffDays.map(getDayName).join(', ')}
                          </span>
                        </div>
                        <div className={styles.rowActions}>
                          <button
                            type="button"
                            className={`${styles.miniBtn} ${emp.active ? styles.miniBtnActive : ''}`}
                            onClick={() => upsertEmployee({ ...emp, active: !emp.active })}
                          >
                            {emp.active ? 'Active' : 'Inactive'}
                          </button>
                          <button type="button" className={styles.miniBtn} onClick={() => deleteEmployee(emp.id)} aria-label={`Delete ${emp.name}`}>
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}

              {tab === 'pods' && (
                <>
                  <div className={styles.formRow}>
                    <input
                      className={styles.input}
                      placeholder="New pod name..."
                      value={podName}
                      onChange={(e) => setPodName(e.target.value)}
                    />
                    <button
                      type="button"
                      className={panelStyles.primaryBtn}
                      onClick={() => {
                        if (!podName.trim()) return;
                        upsertPod({ id: `pod-${Date.now()}`, name: podName.trim(), leadEmployeeId: employees[0]?.id ?? '' });
                        addToast('Added pod', podName.trim());
                        setPodName('');
                      }}
                    >
                      <Plus size={13} />
                      <span>Add Pod</span>
                    </button>
                  </div>
                  <div className={styles.list}>
                    {pods.map((pod) => (
                      <div key={pod.id} className={styles.row}>
                        <div className={styles.rowMain}>
                          <span className={styles.rowTitle}>{pod.name}</span>
                          <span className={styles.rowSub}>
                            {employees.filter((e) => e.podId === pod.id).length} members
                          </span>
                        </div>
                        <div className={styles.rowActions}>
                          <select
                            className={styles.select}
                            value={pod.leadEmployeeId}
                            onChange={(e) => upsertPod({ ...pod, leadEmployeeId: e.target.value })}
                          >
                            {employees.map((e) => (
                              <option key={e.id} value={e.id}>Lead: {e.name}</option>
                            ))}
                          </select>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}

              {tab === 'brands' && (
                <>
                  <div className={styles.formRow}>
                    <input className={styles.input} placeholder="New brand name..." value={brandName} onChange={(e) => setBrandName(e.target.value)} />
                    <button
                      type="button"
                      className={panelStyles.secondaryBtn}
                      onClick={() => {
                        if (!brandName.trim()) return;
                        const id = `brand-${Date.now()}`;
                        upsertBrand({ id, name: brandName.trim() });
                        setProcBrandId(id);
                        addToast('Added brand', brandName.trim());
                        setBrandName('');
                      }}
                    >
                      <Plus size={13} />
                      <span>Add Brand</span>
                    </button>
                  </div>

                  <div className={styles.formRow}>
                    <select className={styles.select} value={procBrandId} onChange={(e) => setProcBrandId(e.target.value)}>
                      {brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                    </select>
                    <input className={styles.input} placeholder="Process name (e.g. NDR)..." value={procName} onChange={(e) => setProcName(e.target.value)} />
                    <select className={styles.select} value={procCal} onChange={(e) => setProcCal(e.target.value as CalendarType)}>
                      <option value="OFF_SUNDAY_AND_HOLIDAYS">OFF_SUNDAY_AND_HOLIDAYS</option>
                      <option value="ALL_EXCEPT_HOLIDAYS">ALL_EXCEPT_HOLIDAYS</option>
                      <option value="ALL_365">ALL_365</option>
                    </select>
                    <input
                      type="number"
                      min={1}
                      max={10}
                      className={styles.input}
                      style={{ width: 72 }}
                      value={procMin}
                      onChange={(e) => setProcMin(Math.max(1, Number(e.target.value)))}
                    />
                    <button
                      type="button"
                      className={panelStyles.primaryBtn}
                      onClick={() => {
                        if (!procName.trim()) return;
                        upsertProcess({
                          id: `proc-${Date.now()}`,
                          brandId: procBrandId,
                          name: procName.trim(),
                          calendarType: procCal,
                          minStaffDefault: procMin,
                          minStaffOverrides: {},
                        });
                        addToast('Added process', procName.trim());
                        setProcName('');
                      }}
                    >
                      <Plus size={13} />
                      <span>Add Process</span>
                    </button>
                  </div>

                  <div className={styles.list}>
                    {processes.map((proc) => {
                      const brand = brands.find((b) => b.id === proc.brandId);
                      return (
                        <div key={proc.id} className={styles.row}>
                          <div className={styles.rowMain}>
                            <span className={styles.rowTitle}>{brand?.name} · {proc.name}</span>
                            <span className={`mono ${styles.rowSub}`}>{proc.calendarType} · minStaff={proc.minStaffDefault}</span>
                          </div>
                          <div className={styles.rowActions}>
                            <select
                              className={styles.select}
                              value={proc.calendarType}
                              onChange={(e) => upsertProcess({ ...proc, calendarType: e.target.value as CalendarType })}
                            >
                              <option value="ALL_365">ALL_365</option>
                              <option value="ALL_EXCEPT_HOLIDAYS">ALL_EXCEPT_HOLIDAYS</option>
                              <option value="OFF_SUNDAY_AND_HOLIDAYS">OFF_SUNDAY_AND_HOLIDAYS</option>
                            </select>
                            <input
                              type="number"
                              min={1}
                              max={10}
                              className={styles.input}
                              style={{ width: 58 }}
                              value={proc.minStaffDefault}
                              onChange={(e) => upsertProcess({ ...proc, minStaffDefault: Math.max(1, Number(e.target.value)) })}
                            />
                            <button type="button" className={styles.miniBtn} onClick={() => deleteProcess(proc.id)}>
                              <Trash2 size={12} />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}

              {tab === 'assignments' && (
                <>
                  <div className={styles.formRow}>
                    <span className={styles.rowTitle}>Select employee to toggle assigned processes:</span>
                    <select className={styles.select} value={assignEmpId} onChange={(e) => setAssignEmpId(e.target.value)}>
                      {employees.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
                    </select>
                  </div>
                  <div className={styles.list}>
                    {processes.map((proc) => {
                      const brand = brands.find((b) => b.id === proc.brandId);
                      const assigned = assignments.some((a) => a.employeeId === assignEmpId && a.processId === proc.id);
                      return (
                        <div key={proc.id} className={styles.row}>
                          <div className={styles.rowMain}>
                            <span className={styles.rowTitle}>{brand?.name} · {proc.name}</span>
                            <span className={`mono ${styles.rowSub}`}>{proc.calendarType}</span>
                          </div>
                          <button
                            type="button"
                            className={`${styles.miniBtn} ${assigned ? styles.miniBtnActive : ''}`}
                            onClick={() => toggleAssignment(assignEmpId, proc.id)}
                          >
                            {assigned ? 'Assigned' : 'Assign'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}

              {tab === 'holidays' && (
                <>
                  <div className={styles.formRow}>
                    <input type="date" className={styles.input} value={holDate} onChange={(e) => setHolDate(e.target.value)} />
                    <input className={styles.input} placeholder="Holiday name..." value={holName} onChange={(e) => setHolName(e.target.value)} />
                    <button
                      type="button"
                      className={panelStyles.primaryBtn}
                      onClick={() => {
                        if (!holDate || !holName.trim()) return;
                        upsertHoliday({ date: holDate, name: holName.trim() });
                        addToast('Added public holiday', `${holName.trim()} (${holDate})`);
                        setHolName('');
                      }}
                    >
                      <Plus size={13} />
                      <span>Add Holiday</span>
                    </button>
                  </div>
                  <div className={styles.list}>
                    {holidays.map((h) => (
                      <div key={h.date} className={styles.row}>
                        <div className={styles.rowMain}>
                          <span className={styles.rowTitle}>{h.name}</span>
                          <span className={`mono ${styles.rowSub}`}>{formatShortDate(h.date)} ({h.date})</span>
                        </div>
                        <button type="button" className={styles.miniBtn} onClick={() => deleteHoliday(h.date)}>
                          <Trash2 size={12} />
                        </button>
                      </div>
                    ))}
                  </div>
                </>
              )}

              {tab === 'absences' && (
                <>
                  <div className={styles.formRow}>
                    <select className={styles.select} value={absEmpId} onChange={(e) => setAbsEmpId(e.target.value)}>
                      {employees.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
                    </select>
                    <input type="date" className={styles.input} value={absDate} onChange={(e) => setAbsDate(e.target.value)} />
                    <select className={styles.select} value={absType} onChange={(e) => setAbsType(e.target.value as AbsenceType)}>
                      <option value="LEAVE">LEAVE</option>
                      <option value="COMP_OFF">COMP_OFF</option>
                    </select>
                    <select className={styles.select} value={absStatus} onChange={(e) => setAbsStatus(e.target.value as AbsenceStatus)}>
                      <option value="approved">approved</option>
                      <option value="pending">pending</option>
                    </select>
                    <button
                      type="button"
                      className={panelStyles.primaryBtn}
                      onClick={() => {
                        if (!absDate) return;
                        upsertAbsence({
                          id: `abs-${Date.now()}`,
                          employeeId: absEmpId,
                          date: absDate,
                          type: absType,
                          status: absStatus,
                        });
                        addToast('Recorded absence', `${absType} on ${formatShortDate(absDate)}`);
                      }}
                    >
                      <Plus size={13} />
                      <span>Add</span>
                    </button>
                  </div>
                  <div className={styles.list}>
                    {absences.map((a) => {
                      const emp = employees.find((e) => e.id === a.employeeId);
                      return (
                        <div key={a.id} className={styles.row}>
                          <div className={styles.rowMain}>
                            <span className={styles.rowTitle}>{emp?.name ?? a.employeeId} · {a.type}</span>
                            <span className={`mono ${styles.rowSub}`}>{formatShortDate(a.date)} · {a.status}{a.note ? ` · ${a.note}` : ''}</span>
                          </div>
                          <div className={styles.rowActions}>
                            <button
                              type="button"
                              className={styles.miniBtn}
                              onClick={() => upsertAbsence({ ...a, status: a.status === 'approved' ? 'pending' : 'approved' })}
                            >
                              {a.status === 'approved' ? 'Approved' : 'Pending'}
                            </button>
                            <button type="button" className={styles.miniBtn} onClick={() => deleteAbsence(a.id)}>
                              <Trash2 size={12} />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </div>

            <div className={panelStyles.sheetFooter}>
              <button type="button" className={panelStyles.primaryBtn} onClick={() => setOpen(false)}>Done</button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
