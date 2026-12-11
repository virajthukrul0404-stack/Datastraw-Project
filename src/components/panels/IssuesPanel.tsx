import { ArrowUpRight, Check, HelpCircle, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useMemo, useState } from 'react';
import { formatShortDate } from '../../engine/calendar';
import { SPRINGS } from '../../motion/presets';
import { useRosterStore } from '../../store/rosterStore';
import styles from './Panels.module.css';

type IssueFilter = 'all' | 'ERROR' | 'WARNING';

export function IssuesPanel() {
  const validation = useRosterStore((s) => s.validation);
  const decisionLog = useRosterStore((s) => s.decisionLog);
  const jumpToTarget = useRosterStore((s) => s.jumpToTarget);
  const applyResolution = useRosterStore((s) => s.applyResolution);
  const setIssuesPanelOpen = useRosterStore((s) => s.setIssuesPanelOpen);

  const [filter, setFilter] = useState<IssueFilter>('all');
  const [openWhyId, setOpenWhyId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    if (filter === 'all') return validation.issues;
    return validation.issues.filter((i) => i.severity === filter);
  }, [validation.issues, filter]);

  return (
    <div>
      <div className={styles.drawerHeader}>
        <span className={styles.drawerTitle}>Issues & Diagnostics</span>
        <button type="button" onClick={() => setIssuesPanelOpen(false)} aria-label="Close issues panel">
          <X size={14} />
        </button>
      </div>

      <div className={styles.tabRow}>
        <button type="button" className={`${styles.tabBtn} ${filter === 'all' ? styles.tabBtnActive : ''}`} onClick={() => setFilter('all')}>
          All ({validation.issues.length})
        </button>
        <button type="button" className={`${styles.tabBtn} ${filter === 'ERROR' ? styles.tabBtnActive : ''}`} onClick={() => setFilter('ERROR')}>
          Errors ({validation.errorCount})
        </button>
        <button type="button" className={`${styles.tabBtn} ${filter === 'WARNING' ? styles.tabBtnActive : ''}`} onClick={() => setFilter('WARNING')}>
          Warnings ({validation.warningCount})
        </button>
      </div>

      {filtered.length === 0 ? (
        <div className={styles.stepCard}>
          <span className={styles.stepTitle}>No matching issues</span>
          <span className={styles.stepBody}>All checked scheduling rules are satisfied for this filter.</span>
        </div>
      ) : (
        <div className={styles.issueList}>
          <AnimatePresence initial={false}>
            {filtered.map((issue) => {
              const relatedLogs = decisionLog.filter(
                (d) =>
                  (issue.employeeId && d.employeeId === issue.employeeId && (!issue.date || d.date === issue.date)) ||
                  (issue.processId && d.processId === issue.processId && (!issue.date || d.date === issue.date)),
              );
              const showWhy = openWhyId === issue.id;

              return (
                <motion.div
                  key={issue.id}
                  layout
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={SPRINGS.smooth}
                  className={`${styles.issueCard} ${issue.severity === 'ERROR' ? styles.issueError : ''}`}
                >
                  <div className={styles.issueTop}>
                    <span className={`${styles.sevTag} ${issue.severity === 'ERROR' ? styles.sevError : styles.sevWarning}`}>
                      {issue.severity} · {issue.code}
                    </span>
                    {issue.date && (
                      <span className="mono" style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                        {formatShortDate(issue.date)}
                      </span>
                    )}
                  </div>

                  <div className={styles.issueMsg}>{issue.message}</div>

                  <div className={styles.actionRow}>
                    <button
                      type="button"
                      className={styles.smallBtn}
                      onClick={() =>
                        jumpToTarget({
                          employeeId: issue.employeeId,
                          date: issue.date,
                          processId: issue.processId,
                          brandId: issue.brandId,
                        })
                      }
                    >
                      <ArrowUpRight size={12} />
                      <span>Jump to cell</span>
                    </button>

                    <button
                      type="button"
                      className={styles.smallBtn}
                      onClick={() => setOpenWhyId(showWhy ? null : issue.id)}
                    >
                      <HelpCircle size={12} />
                      <span>Why?</span>
                    </button>
                  </div>

                  {showWhy && (
                    <div className={styles.whyBox}>
                      {relatedLogs.length > 0
                        ? relatedLogs.map((l) => <div key={l.id}>{l.reason}</div>)
                        : 'Triggered by live roster validation against process operating calendars and min-staff rules.'}
                    </div>
                  )}

                  {issue.suggestedResolutions.length > 0 && (
                    <div className={styles.issueActions}>
                      {issue.suggestedResolutions.map((res) => (
                        <button
                          key={res.id}
                          type="button"
                          className={`${styles.smallBtn} ${styles.fixBtn}`}
                          onClick={() => applyResolution(res)}
                        >
                          <span>{res.label}</span>
                          <Check size={12} />
                        </button>
                      ))}
                    </div>
                  )}
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
