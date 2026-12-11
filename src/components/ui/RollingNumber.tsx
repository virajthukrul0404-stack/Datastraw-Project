import { AnimatePresence, motion } from 'motion/react';
import { EASE_OUT } from '../../motion/presets';

export function RollingNumber({ value, suffix = '', className = '' }: { value: number | string; suffix?: string; className?: string }) {
  const display = `${value}${suffix}`;
  return (
    <span className={`mono tabular ${className}`} style={{ display: 'inline-flex', overflow: 'hidden', verticalAlign: 'bottom' }}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span key={display} initial={{ y: 8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -8, opacity: 0 }} transition={{ duration: 0.18, ease: EASE_OUT }} style={{ display: 'inline-block' }}>
          {display}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
