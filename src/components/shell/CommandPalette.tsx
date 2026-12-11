import { Search } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { formatShortDate, getMonthDates } from '../../engine/calendar';
import { popoverVariants, sheetBackdropVariants } from '../../motion/presets';
import { useRosterStore } from '../../store/rosterStore';
import styles from './CommandPalette.module.css';

interface CommandAction { id: string; label: string; meta: string; run: () => void; }

export function CommandPalette() {
  const open = useRosterStore((s) => s.commandPaletteOpen);
  const setOpen = useRosterStore((s) => s.setCommandPaletteOpen);
  const employees = useRosterStore((s) => s.employees);
  const brands = useRosterStore((s) => s.brands);
  const pods = useRosterStore((s) => s.pods);
  const month = useRosterStore((s) => s.month);
  const generateCurrentRoster = useRosterStore((s) => s.generateCurrentRoster);
  const setSimulateLeaveOpen = useRosterStore((s) => s.setSimulateLeaveOpen);
  const setDataManagerOpen = useRosterStore((s) => s.setDataManagerOpen);
  const setHowItWorksOpen = useRosterStore((s) => s.setHowItWorksOpen);
  const toggleTheme = useRosterStore((s) => s.toggleTheme);
  const setActiveView = useRosterStore((s) => s.setActiveView);
  const setSelectedEmployeeId = useRosterStore((s) => s.setSelectedEmployeeId);
  const setSelectedPodId = useRosterStore((s) => s.setSelectedPodId);
  const jumpToTarget = useRosterStore((s) => s.jumpToTarget);

  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) { setQuery(''); setActiveIndex(0); window.setTimeout(() => inputRef.current?.focus(), 20); }
  }, [open]);

  const allCommands = useMemo<CommandAction[]>(() => {
    const actions: CommandAction[] = [
      { id: 'act-gen', label: 'Generate roster', meta: 'Action', run: () => generateCurrentRoster() },
      { id: 'act-sim', label: 'Open Simulate leave', meta: 'Action', run: () => setSimulateLeaveOpen(true) },
      { id: 'act-data', label: 'Open Data manager', meta: 'Action', run: () => setDataManagerOpen(true) },
      { id: 'act-how', label: 'Toggle How it works guide', meta: 'Guide', run: () => setHowItWorksOpen(true) },
      { id: 'act-theme', label: 'Toggle Dark / Light Graphite theme', meta: 'Theme', run: () => toggleTheme() },
    ];
    for (const emp of employees) actions.push({ id: `emp-${emp.id}`, label: emp.name, meta: `Employee · ${emp.role}`, run: () => { setSelectedEmployeeId(emp.id); setActiveView('employee'); } });
    for (const brand of brands) actions.push({ id: `brand-${brand.id}`, label: brand.name, meta: 'Brand coverage', run: () => jumpToTarget({ brandId: brand.id }) });
    for (const pod of pods) actions.push({ id: `pod-${pod.id}`, label: pod.name, meta: 'Pod', run: () => { setSelectedPodId(pod.id); setActiveView('pod'); } });
    for (const date of getMonthDates(month)) actions.push({ id: `date-${date}`, label: `Jump to ${formatShortDate(date)}`, meta: date, run: () => jumpToTarget({ date, employeeId: employees[0]?.id }) });
    return actions;
  }, [employees, brands, pods, month, generateCurrentRoster, setSimulateLeaveOpen, setDataManagerOpen, setHowItWorksOpen, toggleTheme, setActiveView, setSelectedEmployeeId, setSelectedPodId, jumpToTarget]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allCommands.slice(0, 14);
    return allCommands.filter((c) => c.label.toLowerCase().includes(q) || c.meta.toLowerCase().includes(q)).slice(0, 18);
  }, [allCommands, query]);

  useEffect(() => { setActiveIndex(0); }, [query]);
  const runItem = (item: CommandAction | undefined) => { if (!item) return; setOpen(false); item.run(); };

  return (
    <AnimatePresence>
      {open && (
        <motion.div className={styles.backdrop} variants={sheetBackdropVariants} initial="initial" animate="animate" exit="exit" onMouseDown={(e) => { if (e.target === e.currentTarget) setOpen(false); }}>
          <motion.div className={styles.panel} variants={popoverVariants} initial="initial" animate="animate" exit="exit" role="dialog" aria-label="Command palette">
            <div className={styles.searchRow}>
              <Search size={15} />
              <input ref={inputRef} type="text" className={styles.input} placeholder="Jump to employee, brand, date, or run an action..." value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => {
                if (e.key === 'Escape') setOpen(false);
                else if (e.key === 'ArrowDown') { e.preventDefault(); setActiveIndex((i) => Math.min(i + 1, Math.max(0, filtered.length - 1))); }
                else if (e.key === 'ArrowUp') { e.preventDefault(); setActiveIndex((i) => Math.max(i - 1, 0)); }
                else if (e.key === 'Enter') { e.preventDefault(); runItem(filtered[activeIndex]); }
              }} />
              <span className="mono" style={{ fontSize: 10 }}>ESC</span>
            </div>
            <div className={styles.list}>
              {filtered.length === 0 ? <div className={styles.empty}>No matching employees, brands, dates, or commands.</div> : filtered.map((item, idx) => (
                <button key={item.id} type="button" className={`${styles.item} ${idx === activeIndex ? styles.itemActive : ''}`} onMouseEnter={() => setActiveIndex(idx)} onClick={() => runItem(item)}>
                  <span className={styles.itemTitle}>{item.label}</span>
                  <span className={`mono ${styles.itemMeta}`}>{item.meta}</span>
                </button>
              ))}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
