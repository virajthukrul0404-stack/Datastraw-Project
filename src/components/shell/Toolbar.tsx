import { AlertCircle, Calendar, ChevronDown, Command, Database, Download, HelpCircle, Play, Redo2, Send, SlidersHorizontal, Undo2 } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { formatMonthLabel, getMonthDates } from '../../engine/calendar';
import { cellKey } from '../../engine/types';
import { popoverVariants, SPRINGS } from '../../motion/presets';
import { type RosterViewMode, useRosterStore } from '../../store/rosterStore';
import { RollingNumber } from '../ui/RollingNumber';
import { Tooltip } from '../ui/Tooltip';
import styles from './Toolbar.module.css';

const AVAILABLE_MONTHS = ['2026-02', '2026-03', '2026-04', '2026-05'];
const SEGMENT_VIEWS: Array<{ id: RosterViewMode; label: string }> = [
  { id: 'company', label: 'Company' },
  { id: 'pod', label: 'Pod' },
  { id: 'brand', label: 'Brand' },
  { id: 'process', label: 'Process' },
  { id: 'employee', label: 'Employee' },
];

export function Toolbar() {
  const month = useRosterStore((s) => s.month);
  const setMonth = useRosterStore((s) => s.setMonth);
  const activeView = useRosterStore((s) => s.activeView);
  const setActiveView = useRosterStore((s) => s.setActiveView);
  const validation = useRosterStore((s) => s.validation);
  const roster = useRosterStore((s) => s.roster);
  const employees = useRosterStore((s) => s.employees);
  const pods = useRosterStore((s) => s.pods);
  const impactLine = useRosterStore((s) => s.impactLine);
  const past = useRosterStore((s) => s.past);
  const future = useRosterStore((s) => s.future);
  const undo = useRosterStore((s) => s.undo);
  const redo = useRosterStore((s) => s.redo);
  const generateCurrentRoster = useRosterStore((s) => s.generateCurrentRoster);
  const publishSettleId = useRosterStore((s) => s.publishSettleId);
  const issuesPanelOpen = useRosterStore((s) => s.issuesPanelOpen);
  const setIssuesPanelOpen = useRosterStore((s) => s.setIssuesPanelOpen);
  const howItWorksOpen = useRosterStore((s) => s.howItWorksOpen);
  const setHowItWorksOpen = useRosterStore((s) => s.setHowItWorksOpen);
  const setCommandPaletteOpen = useRosterStore((s) => s.setCommandPaletteOpen);
  const setSimulateLeaveOpen = useRosterStore((s) => s.setSimulateLeaveOpen);
  const setDataManagerOpen = useRosterStore((s) => s.setDataManagerOpen);
  const setPublishSheetOpen = useRosterStore((s) => s.setPublishSheetOpen);
  const addToast = useRosterStore((s) => s.addToast);

  const [monthMenuOpen, setMonthMenuOpen] = useState(false);
  const monthRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => { if (monthRef.current && !monthRef.current.contains(e.target as Node)) setMonthMenuOpen(false); };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const exportCsv = () => {
    const dates = getMonthDates(month);
    const podMap = new Map(pods.map((p) => [p.id, p.name]));
    const header = ['Employee', 'Pod', 'Role', ...dates].join(',');
    const rows = employees.map((emp) => {
      const cells = dates.map((d) => roster.cells[cellKey(emp.id, d)] ?? 'W');
      return [`"${emp.name}"`, `"${podMap.get(emp.podId) ?? emp.podId}"`, emp.role, ...cells].join(',');
    });
    const csv = [header, ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `graphite-roster-${month}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    addToast('Exported roster CSV', `graphite-roster-${month}.csv`);
  };

  const statusLabel = roster.status === 'published' ? 'Published' : roster.status === 'pod_approved' ? 'Pod Approved' : 'Draft';

  return (
    <header className={styles.wrapper}>
      <div className={styles.toolbar}>
        <div className={styles.left}>
          <div className={styles.monthWrap} ref={monthRef}>
            <button type="button" className={styles.monthBtn} onClick={() => setMonthMenuOpen((o) => !o)} aria-expanded={monthMenuOpen}>
              <Calendar size={13} /><span className="mono">{formatMonthLabel(month)}</span><ChevronDown size={13} />
            </button>
            <AnimatePresence>
              {monthMenuOpen && (
                <motion.div variants={popoverVariants} initial="initial" animate="animate" exit="exit" className={styles.monthMenu} role="menu">
                  {AVAILABLE_MONTHS.map((m) => (
                    <button key={m} type="button" className={`${styles.monthOption} ${m === month ? styles.monthOptionActive : ''}`} onClick={() => { setMonth(m); setMonthMenuOpen(false); }}>
                      <span>{formatMonthLabel(m)}</span><span className="mono" style={{ fontSize: 10, color: 'var(--text-muted)' }}>{m}</span>
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          <nav className={styles.segmented} aria-label="Roster view mode">
            {SEGMENT_VIEWS.map((view) => {
              const isActive = activeView === view.id;
              return (
                <button key={view.id} type="button" className={`${styles.segBtn} ${isActive ? styles.segBtnActive : ''}`} onClick={() => setActiveView(view.id)}>
                  {isActive && <motion.span layoutId="toolbar-segmented-thumb" className={styles.segThumb} transition={SPRINGS.snappy} />}
                  <span className={styles.segLabel}>{view.label}</span>
                </button>
              );
            })}
          </nav>
          <motion.span key={publishSettleId} initial={publishSettleId > 0 ? { scale: 1.08 } : false} animate={{ scale: 1 }} transition={SPRINGS.snappy} className={`${styles.statusTag} ${roster.status === 'published' ? styles.statusTagPublished : ''}`}>
            {statusLabel}
          </motion.span>
        </div>

        <div className={styles.right}>
          <div className={styles.summaryPill}>
            <span><RollingNumber value={validation.errorCount} className={styles.summaryStrong} /> error{validation.errorCount === 1 ? '' : 's'}</span>
            <span className={styles.dot}>·</span>
            <span><RollingNumber value={validation.warningCount} className={styles.summaryStrong} /> warning{validation.warningCount === 1 ? '' : 's'}</span>
            <span className={styles.dot}>·</span>
            <span><RollingNumber value={validation.coveragePct.toFixed(1)} suffix="%" className={styles.summaryStrong} /> coverage</span>
          </div>
          <Tooltip label="Undo (Ctrl/Cmd+Z)"><button type="button" className={`${styles.btn} ${styles.btnIconOnly}`} onClick={undo} disabled={past.length === 0} aria-label="Undo"><Undo2 size={14} /></button></Tooltip>
          <Tooltip label="Redo (Shift+Ctrl/Cmd+Z)"><button type="button" className={`${styles.btn} ${styles.btnIconOnly}`} onClick={redo} disabled={future.length === 0} aria-label="Redo"><Redo2 size={14} /></button></Tooltip>
          <Tooltip label="Command Palette (Ctrl/Cmd+K)"><button type="button" className={styles.btn} onClick={() => setCommandPaletteOpen(true)}><Command size={13} /><span className="mono" style={{ fontSize: 11 }}>K</span></button></Tooltip>
          <button type="button" className={styles.btn} onClick={() => setSimulateLeaveOpen(true)}><SlidersHorizontal size={13} /><span>Simulate leave</span></button>
          <button type="button" className={styles.btn} onClick={() => setDataManagerOpen(true)}><Database size={13} /><span>Data</span></button>
          <Tooltip label="Export CSV"><button type="button" className={`${styles.btn} ${styles.btnIconOnly}`} onClick={exportCsv} aria-label="Export CSV"><Download size={14} /></button></Tooltip>
          <button type="button" className={styles.btn} onClick={() => generateCurrentRoster()}><Play size={13} /><span>Generate</span></button>
          <button type="button" className={`${styles.btn} ${styles.btnPrimary}`} onClick={() => setPublishSheetOpen(true)}><Send size={13} /><span>Publish</span></button>
          <Tooltip label="How it works (?)"><button type="button" className={`${styles.btn} ${styles.btnIconOnly} ${howItWorksOpen ? styles.btnActive : ''}`} onClick={() => setHowItWorksOpen(!howItWorksOpen)} aria-label="How it works"><HelpCircle size={14} /></button></Tooltip>
          <button type="button" className={`${styles.btn} ${issuesPanelOpen ? styles.btnActive : ''}`} onClick={() => setIssuesPanelOpen(!issuesPanelOpen)}><AlertCircle size={13} /><span>Issues</span></button>
        </div>
      </div>

      <div className={styles.subBar}>
        <div>{impactLine ? <span className={styles.impactText}>Impact: {impactLine}</span> : <span>Operating calendars define required brand days; employee cells define daily shifts.</span>}</div>
        <div className={styles.kbdHint}>
          <span><kbd className={styles.kbd}>Arrows</kbd> move</span>
          <span><kbd className={styles.kbd}>W O L C H</kbd> set status</span>
          <span><kbd className={styles.kbd}>Shift+Click</kbd> range</span>
          <span><kbd className={styles.kbd}>?</kbd> guide</span>
        </div>
      </div>
    </header>
  );
}
