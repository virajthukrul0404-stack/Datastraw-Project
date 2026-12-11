import { useMemo } from 'react';
import { useRosterStore } from '../../store/rosterStore';
import { RosterGrid } from '../grid/RosterGrid';
import styles from './Views.module.css';

export function PodView() {
  const pods = useRosterStore((s) => s.pods);
  const employees = useRosterStore((s) => s.employees);
  const selectedPodId = useRosterStore((s) => s.selectedPodId);
  const setSelectedPodId = useRosterStore((s) => s.setSelectedPodId);

  const activePod = pods.find((p) => p.id === selectedPodId) ?? pods[0];
  const podEmployees = useMemo(() => employees.filter((e) => e.podId === activePod?.id && e.active), [employees, activePod]);
  const lead = employees.find((e) => e.id === activePod?.leadEmployeeId);

  return (
    <div className={styles.viewRoot}>
      <div className={styles.viewHeader}>
        <div className={styles.titleGroup}>
          <h1 className={styles.title}>{activePod?.name ?? 'Pod'}</h1>
          <span className={styles.subtitle}>Pod Lead: {lead?.name ?? 'Unassigned'} · {podEmployees.length} active members</span>
        </div>
        <div className={styles.filterGroup}>
          {pods.map((pod) => (
            <button key={pod.id} type="button" className={`${styles.filterBtn} ${pod.id === activePod?.id ? styles.filterBtnActive : ''}`} onClick={() => setSelectedPodId(pod.id)}>
              {pod.name}
            </button>
          ))}
        </div>
      </div>
      <RosterGrid employees={podEmployees} groupByPod={false} />
    </div>
  );
}
