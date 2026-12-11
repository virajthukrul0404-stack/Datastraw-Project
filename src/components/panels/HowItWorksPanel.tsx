import { X } from 'lucide-react';
import { useRosterStore } from '../../store/rosterStore';
import styles from './Panels.module.css';

const STEPS = [
  {
    num: '01',
    title: 'Operating Calendar vs Employee Schedule',
    body: 'Each process defines when the brand must be staffed (365-day, All Except Holidays, or Off Sunday & Holidays). Separately, each employee row holds their daily state: Working (W), Weekly Off (O), Leave (L), Comp-Off (C), or Holiday (H).',
  },
  {
    num: '02',
    title: 'How Weekly Offs Are Placed',
    body: 'The engine sorts hardest-to-cover staff first (single-resource owners and 365-day processes). In each 7-day window it picks 1 coverage-safe off day, honoring preferred off days only when minimum staffing remains intact and capping consecutive working days at 6.',
  },
  {
    num: '03',
    title: 'What Counts as Covered',
    body: 'A process is covered on an operating day when active assigned employees marked Working (W) equal or exceed minStaff. Holidays are applied only when every process an employee supports is closed that day.',
  },
  {
    num: '04',
    title: 'Errors vs Warnings',
    body: 'Errors (zero coverage, below minimum, >6 consecutive days, over-assignment) block normal publishing. Warnings (moved off-day preference, uneven off spacing, pending leave on a critical day) highlight trade-offs without blocking.',
  },
  {
    num: '05',
    title: 'How Backups Are Ranked',
    body: 'When a gap occurs, free or surplus employees are ranked Same Brand > Same Pod > Floaters > Other Pod. Anyone on approved absence, anyone whose move creates another gap, or anyone who would exceed 6 consecutive days is excluded.',
  },
];

export function HowItWorksPanel() {
  const setHowItWorksOpen = useRosterStore((s) => s.setHowItWorksOpen);

  return (
    <div>
      <div className={styles.drawerHeader}>
        <span className={styles.drawerTitle}>How It Works</span>
        <button type="button" onClick={() => setHowItWorksOpen(false)} aria-label="Close guide">
          <X size={14} />
        </button>
      </div>

      <div className={styles.issueList}>
        {STEPS.map((step) => (
          <div key={step.num} className={styles.stepCard}>
            <span className={styles.stepNum}>STEP {step.num}</span>
            <span className={styles.stepTitle}>{step.title}</span>
            <span className={styles.stepBody}>{step.body}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
