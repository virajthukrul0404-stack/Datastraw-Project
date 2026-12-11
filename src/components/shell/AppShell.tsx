import { motion } from 'motion/react';
import { useEffect, useRef } from 'react';
import { useRosterStore } from '../../store/rosterStore';
import { DataManagerSheet } from '../crud/DataManagerSheet';
import { HowItWorksPanel } from '../panels/HowItWorksPanel';
import { IssuesPanel } from '../panels/IssuesPanel';
import { PublishSheet } from '../panels/PublishSheet';
import { SimulateLeaveModal } from '../panels/SimulateLeaveModal';
import { ToastStack } from '../ui/ToastStack';
import { BrandView } from '../views/BrandView';
import { CompanyView } from '../views/CompanyView';
import { EmployeeView } from '../views/EmployeeView';
import { PodView } from '../views/PodView';
import { ProcessView } from '../views/ProcessView';
import styles from './AppShell.module.css';
import { CommandPalette } from './CommandPalette';
import { Sidebar } from './Sidebar';
import { Toolbar } from './Toolbar';

export function AppShell() {
  const theme = useRosterStore((s) => s.theme);
  const activeView = useRosterStore((s) => s.activeView);
  const issuesPanelOpen = useRosterStore((s) => s.issuesPanelOpen);
  const howItWorksOpen = useRosterStore((s) => s.howItWorksOpen);
  const setHowItWorksOpen = useRosterStore((s) => s.setHowItWorksOpen);
  const setCommandPaletteOpen = useRosterStore((s) => s.setCommandPaletteOpen);
  const undo = useRosterStore((s) => s.undo);
  const redo = useRosterStore((s) => s.redo);
  const canvasRef = useRef<HTMLElement>(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    if (canvasRef.current) canvasRef.current.scrollTop = 0;
  }, [activeView]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setCommandPaletteOpen(true); return; }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' && !inInput) { e.preventDefault(); if (e.shiftKey) redo(); else undo(); return; }
      if (e.key === '?' && !inInput) { e.preventDefault(); setHowItWorksOpen(!useRosterStore.getState().howItWorksOpen); }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [setCommandPaletteOpen, undo, redo, setHowItWorksOpen]);

  return (
    <div className={styles.shell}>
      <Sidebar />
      <div className={styles.mainColumn}>
        <Toolbar />
        <div className={styles.workspace}>
          <main ref={canvasRef} className={styles.canvas}>
            <motion.div
              key={activeView}
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            >
              {activeView === 'company' && <CompanyView />}
              {activeView === 'pod' && <PodView />}
              {activeView === 'brand' && <BrandView />}
              {activeView === 'process' && <ProcessView />}
              {activeView === 'employee' && <EmployeeView />}
            </motion.div>
          </main>

          {(issuesPanelOpen || howItWorksOpen) && (
            <aside className={styles.sideDrawer}>
              {howItWorksOpen ? <HowItWorksPanel /> : <IssuesPanel />}
            </aside>
          )}
        </div>
      </div>

      <CommandPalette />
      <DataManagerSheet />
      <PublishSheet />
      <SimulateLeaveModal />
      <ToastStack />
    </div>
  );
}
