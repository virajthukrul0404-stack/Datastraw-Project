import { AnimatePresence, motion } from 'motion/react';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { popoverVariants } from '../../motion/presets';

export function Tooltip({ label, children, delayMs = 400 }: { label: string; children: ReactNode; delayMs?: number }) {
  const [open, setOpen] = useState(false);
  const timerRef = useRef<number | null>(null);
  useEffect(() => () => { if (timerRef.current !== null) window.clearTimeout(timerRef.current); }, []);
  const handleEnter = () => { timerRef.current = window.setTimeout(() => setOpen(true), delayMs); };
  const handleLeave = () => { if (timerRef.current !== null) { window.clearTimeout(timerRef.current); timerRef.current = null; } setOpen(false); };

  return (
    <span style={{ position: 'relative', display: 'inline-flex' }} onMouseEnter={handleEnter} onMouseLeave={handleLeave} onFocus={handleEnter} onBlur={handleLeave}>
      {children}
      <AnimatePresence>
        {open && (
          <motion.span role="tooltip" variants={popoverVariants} initial="initial" animate="animate" exit="exit" style={{ position: 'absolute', top: 'calc(100% + 6px)', left: '50%', transform: 'translateX(-50%)', zIndex: 90, pointerEvents: 'none', whiteSpace: 'nowrap', padding: '4px 8px', borderRadius: '6px', backgroundColor: 'var(--bg-raised)', border: '1px solid var(--border-hairline)', boxShadow: 'var(--shadow-float)', color: 'var(--text-primary)', fontSize: '11px', fontWeight: 500 }}>
            {label}
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}
