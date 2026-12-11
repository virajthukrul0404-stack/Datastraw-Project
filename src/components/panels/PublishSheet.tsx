import { AlertTriangle, CheckCircle2, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { sheetBackdropVariants, sheetPanelVariants } from '../../motion/presets';
import { useRosterStore } from '../../store/rosterStore';
import styles from './Panels.module.css';

export function PublishSheet() {
  const open = useRosterStore((s) => s.publishSheetOpen);
  const setOpen = useRosterStore((s) => s.setPublishSheetOpen);
  const validation = useRosterStore((s) => s.validation);
  const roster = useRosterStore((s) => s.roster);
  const setRosterStatus = useRosterStore((s) => s.setRosterStatus);
  const setIssuesPanelOpen = useRosterStore((s) => s.setIssuesPanelOpen);
  const addToast = useRosterStore((s) => s.addToast);

  const [overrideConfirm, setOverrideConfirm] = useState(false);

  const hasErrors = validation.errorCount > 0;

  const handleClose = () => {
    setOverrideConfirm(false);
    setOpen(false);
  };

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
            if (e.target === e.currentTarget) handleClose();
          }}
        >
          <motion.div
            className={styles.sheet}
            style={{ width: 'min(480px, 94vw)' }}
            variants={sheetPanelVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            role="dialog"
            aria-label="Publish roster workflow"
          >
            <div className={styles.sheetHeader}>
              <h2 className={styles.sheetTitle}>Publish Roster · {roster.month}</h2>
              <button type="button" onClick={handleClose} aria-label="Close publish sheet">
                <X size={16} />
              </button>
            </div>

            <div className={styles.sheetBody}>
              <div className={styles.stepCard}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  {hasErrors ? <AlertTriangle size={15} /> : <CheckCircle2 size={15} />}
                  <span className={styles.stepTitle}>
                    {hasErrors
                      ? `${validation.errorCount} blocking error${validation.errorCount > 1 ? 's' : ''} present`
                      : 'All hard coverage & streak rules pass'}
                  </span>
                </div>
                <span className={styles.stepBody}>
                  Current summary: {validation.errorCount} errors · {validation.warningCount} warnings ·{' '}
                  {validation.coveragePct.toFixed(1)}% coverage. Current stage:{' '}
                  <strong className="mono">{roster.status.toUpperCase()}</strong>.
                </span>
              </div>

              {hasErrors && (
                <div className={styles.stepCard}>
                  <span className={styles.stepTitle}>Publishing is blocked while errors exist</span>
                  <span className={styles.stepBody}>
                    Resolve errors in the Issues panel (assign backups or adjust offs), or explicitly
                    confirm an operational override below.
                  </span>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 6, fontSize: 12 }}>
                    <input
                      type="checkbox"
                      checked={overrideConfirm}
                      onChange={(e) => setOverrideConfirm(e.target.checked)}
                    />
                    <span>I acknowledge {validation.errorCount} unresolved error(s) and want to override publish.</span>
                  </label>
                </div>
              )}
            </div>

            <div className={styles.sheetFooter}>
              {hasErrors && (
                <button
                  type="button"
                  className={styles.secondaryBtn}
                  onClick={() => {
                    setIssuesPanelOpen(true);
                    handleClose();
                  }}
                >
                  Review Errors
                </button>
              )}

              {roster.status === 'draft' && (
                <button
                  type="button"
                  className={styles.secondaryBtn}
                  onClick={() => {
                    setRosterStatus('pod_approved');
                    addToast('Roster marked Pod Approved', roster.month);
                    handleClose();
                  }}
                >
                  Mark Pod Approved
                </button>
              )}

              <button
                type="button"
                className={styles.primaryBtn}
                disabled={hasErrors && !overrideConfirm}
                onClick={() => {
                  setRosterStatus('published');
                  addToast(
                    hasErrors ? 'Published with override' : 'Roster published',
                    `${roster.month} · ${validation.coveragePct.toFixed(1)}% coverage`,
                  );
                  handleClose();
                }}
              >
                {hasErrors ? 'Override & Publish' : 'Publish Roster'}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
