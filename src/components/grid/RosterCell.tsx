import { AnimatePresence, motion } from 'motion/react';
import { memo } from 'react';
import type { CellStatus } from '../../engine/types';
import { EASE_OUT, SPRINGS } from '../../motion/presets';
import styles from './RosterCell.module.css';

interface RosterCellProps {
  employeeId: string;
  date: string;
  status: CellStatus;
  isSunday: boolean;
  isSelected: boolean;
  isInRange: boolean;
  hasError: boolean;
  hasBelowMin: boolean;
  hasWarning: boolean;
  wasEdited: boolean;
  rippleDelayMs: number;
  onMouseDown: (e: React.MouseEvent, empId: string, date: string) => void;
  onMouseEnter: (empId: string, date: string, el: HTMLElement) => void;
  onMouseLeave: () => void;
  onContextMenu: (e: React.MouseEvent, empId: string, date: string) => void;
}

export const RosterCell = memo(function RosterCell({
  employeeId, date, status, isSunday, isSelected, isInRange, hasError, hasBelowMin, hasWarning, wasEdited, rippleDelayMs,
  onMouseDown, onMouseEnter, onMouseLeave, onContextMenu,
}: RosterCellProps) {
  const patternClass = status === 'O' ? 'pattern-off' : status === 'L' ? 'pattern-leave' : status === 'C' ? 'pattern-compoff' : status === 'H' ? 'pattern-holiday' : styles.cellWork;
  const stateClass = hasError ? 'cell-error-inverted' : hasBelowMin ? 'cell-below-min' : hasWarning ? 'cell-warning-dashed' : '';

  return (
    <div
      role="gridcell" tabIndex={isSelected ? 0 : -1} data-cell-key={`${employeeId}::${date}`} aria-selected={isSelected || isInRange}
      className={`${styles.cell} ${patternClass} ${stateClass} ${isSelected ? styles.cellSelected : ''} ${isInRange ? styles.inRange : ''} ${isSunday ? styles.sundayCol : ''}`}
      onMouseDown={(e) => onMouseDown(e, employeeId, date)}
      onMouseEnter={(e) => onMouseEnter(employeeId, date, e.currentTarget)}
      onMouseLeave={onMouseLeave}
      onContextMenu={(e) => onContextMenu(e, employeeId, date)}
    >
      {wasEdited && <span key={`flash-${status}-${rippleDelayMs}`} className={`${styles.flashLayer} cell-flash`} style={{ animationDelay: `${rippleDelayMs}ms` }} />}
      {isSelected && <motion.span className={styles.selectionRing} initial={{ scale: 1 }} animate={{ scale: [1, 1.04, 1] }} transition={SPRINGS.snappy} />}
      {hasError && <span className={styles.errBang}>!</span>}
      <span className={styles.glyphWrap}>
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span key={status} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.14, ease: EASE_OUT, delay: rippleDelayMs / 1000 }}>
            {status}
          </motion.span>
        </AnimatePresence>
      </span>
    </div>
  );
});
