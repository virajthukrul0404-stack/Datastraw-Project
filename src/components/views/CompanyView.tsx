import { useMemo, useState } from 'react';
import { useRosterStore } from '../../store/rosterStore';
import { RosterGrid } from '../grid/RosterGrid';
import styles from './Views.module.css';

type FilterMode = 'all' | 'leads' | 'floaters' | 'issues';

export function CompanyView() {
  const employees = useRosterStore((s) => s.employees);
  const pods = useRosterStore((s) => s.pods);
  const validation = useRosterStore((s) => s.validation);
  const [filter, setFilter] = useState<FilterMode>('all');

  const issueEmpIds = useMemo(() => {
    const set = new Set<string>();
    for (const issue of validation.issues) if (issue.employeeId) set.add(issue.employeeId);
    return set;
  }, [validation.issues]);

  const filteredEmployees = useMemo(() => {
    const podOrder = new Map(pods.map((p, idx) => [p.id, idx]));
    const active = employees.filter((e) => e.active).sort((a, b) => (podOrder.get(a.podId) ?? 99) - (podOrder.get(b.podId) ?? 99));
    if (filter === 'leads') return active.filter((e) => e.role === 'LEAD');
    if (filter === 'floaters') return active.filter((e) => e.role === 'FLOATER');
    if (filter === 'issues') return active.filter((e) => issueEmpIds.has(e.id));
    return active;
  }, [employees, pods, filter, issueEmpIds]);

  return (
    <div className={styles.viewRoot}>
      <div className={styles.viewHeader}>
        <div className={styles.titleGroup}>
          <h1 className={styles.title}>Company Roster</h1>
          <span className={styles.subtitle}>{filteredEmployees.length} active staff across {pods.length} pods · click or drag cells to edit</span>
        </div>
        <div className={styles.filterGroup}>
          {(['all', 'leads', 'floaters', 'issues'] as FilterMode[]).map((mode) => (
            <button key={mode} type="button" className={`${styles.filterBtn} ${filter === mode ? styles.filterBtnActive : ''}`} onClick={() => setFilter(mode)}>
              {mode === 'all' ? 'All Staff' : mode === 'leads' ? 'Pod Leads' : mode === 'floaters' ? 'Floaters' : 'With Issues'}
            </button>
          ))}
        </div>
      </div>
      <RosterGrid employees={filteredEmployees} groupByPod={filter === 'all'} />
    </div>
  );
}
