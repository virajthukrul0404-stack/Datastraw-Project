import { X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { SPRINGS } from '../../motion/presets';
import { type ToastItem, useRosterStore } from '../../store/rosterStore';
import styles from './ToastStack.module.css';

function SingleToast({ toast, onDismiss }: { toast: ToastItem; onDismiss: (id: string) => void }) {
  const [paused, setPaused] = useState(false);
  const timerRef = useRef<number | null>(null);
  useEffect(() => {
    if (paused) return;
    timerRef.current = window.setTimeout(() => onDismiss(toast.id), 3600);
    return () => { if (timerRef.current !== null) window.clearTimeout(timerRef.current); };
  }, [paused, toast.id, onDismiss]);

  return (
    <motion.div layout initial={{ opacity: 0, y: 14, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, x: 24, scale: 0.96 }} transition={SPRINGS.snappy} drag="x" dragConstraints={{ left: 0, right: 120 }} dragElastic={0.25} onDragEnd={(_, info) => { if (info.offset.x > 60) onDismiss(toast.id); }} onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} className={styles.toast} role="status">
      <div className={styles.content}>
        <span className={styles.title}>{toast.title}</span>
        {toast.detail && <span className={styles.detail}>{toast.detail}</span>}
      </div>
      <button type="button" className={styles.closeBtn} onClick={() => onDismiss(toast.id)} aria-label="Dismiss notification"><X size={13} /></button>
    </motion.div>
  );
}

export function ToastStack() {
  const toasts = useRosterStore((s) => s.toasts);
  const dismissToast = useRosterStore((s) => s.dismissToast);
  return (
    <div className={styles.stack} aria-live="polite">
      <AnimatePresence mode="popLayout">{toasts.map((toast) => <SingleToast key={toast.id} toast={toast} onDismiss={dismissToast} />)}</AnimatePresence>
    </div>
  );
}
