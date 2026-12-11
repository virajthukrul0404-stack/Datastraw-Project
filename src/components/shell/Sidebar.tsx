import { ArrowLeft, Building2, Cpu, Layers, Moon, PanelLeftClose, PanelLeftOpen, RotateCcw, Sun, Tag, User } from 'lucide-react';
import { motion } from 'motion/react';
import { useState } from 'react';
import { SPRINGS } from '../../motion/presets';
import { type RosterViewMode, useRosterStore } from '../../store/rosterStore';
import styles from './Sidebar.module.css';

const VIEW_ITEMS: Array<{ id: RosterViewMode; label: string; icon: typeof Building2 }> = [
  { id: 'company', label: 'Company', icon: Building2 },
  { id: 'pod', label: 'Pod', icon: Layers },
  { id: 'brand', label: 'Brand', icon: Tag },
  { id: 'process', label: 'Process', icon: Cpu },
  { id: 'employee', label: 'Employee', icon: User },
];

export function Sidebar() {
  const activeView = useRosterStore((s) => s.activeView);
  const setActiveView = useRosterStore((s) => s.setActiveView);
  const pods = useRosterStore((s) => s.pods);
  const employees = useRosterStore((s) => s.employees);
  const selectedPodId = useRosterStore((s) => s.selectedPodId);
  const setSelectedPodId = useRosterStore((s) => s.setSelectedPodId);
  const sidebarCollapsed = useRosterStore((s) => s.sidebarCollapsed);
  const toggleSidebar = useRosterStore((s) => s.toggleSidebar);
  const theme = useRosterStore((s) => s.theme);
  const toggleTheme = useRosterStore((s) => s.toggleTheme);
  const resetToSampleData = useRosterStore((s) => s.resetToSampleData);
  const setAppStage = useRosterStore((s) => s.setAppStage);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  return (
    <motion.aside className={styles.sidebar} initial={false} animate={{ width: sidebarCollapsed ? 56 : 232 }} transition={SPRINGS.smooth} aria-label="Workspace navigation">
      <div className={styles.header}>
        <div className={styles.brand}>
          <span className={styles.mark}>V</span>
          {!sidebarCollapsed && <div className={styles.brandText}><span className={styles.brandTitle}>COVRD</span><span className={styles.brandSub}>Smart Roster</span></div>}
        </div>
        <button type="button" className={styles.iconBtn} onClick={toggleSidebar} aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
          {sidebarCollapsed ? <PanelLeftOpen size={15} /> : <PanelLeftClose size={15} />}
        </button>
      </div>

      <div className={styles.scrollBody}>
        <div className={styles.section} onMouseLeave={() => setHoveredId(null)}>
          {!sidebarCollapsed && <div className={`label-caps ${styles.sectionLabel}`}>Views</div>}
          {VIEW_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            const navKey = `view-${item.id}`;
            return (
              <button key={item.id} type="button" className={`${styles.navItem} ${isActive ? styles.navItemActive : ''}`} onClick={() => setActiveView(item.id)} onMouseEnter={() => setHoveredId(navKey)} title={sidebarCollapsed ? item.label : undefined}>
                {hoveredId === navKey && !isActive && <motion.span layoutId="sidebar-hover" className={styles.navHighlight} transition={SPRINGS.snappy} />}
                {isActive && <motion.span layoutId="sidebar-active" className={styles.navActiveBg} transition={SPRINGS.snappy} />}
                <Icon size={15} className={styles.navIcon} />
                {!sidebarCollapsed && <span className={styles.navLabel}>{item.label}</span>}
              </button>
            );
          })}
        </div>

        {!sidebarCollapsed && (
          <div className={styles.section} onMouseLeave={() => setHoveredId(null)}>
            <div className={`label-caps ${styles.sectionLabel}`}>Pods</div>
            {pods.map((pod) => {
              const count = employees.filter((e) => e.podId === pod.id && e.active).length;
              const isSelected = activeView === 'pod' && selectedPodId === pod.id;
              const podKey = `pod-${pod.id}`;
              return (
                <button key={pod.id} type="button" className={`${styles.navItem} ${isSelected ? styles.navItemActive : ''}`} onClick={() => { setSelectedPodId(pod.id); setActiveView('pod'); }} onMouseEnter={() => setHoveredId(podKey)}>
                  {hoveredId === podKey && !isSelected && <motion.span layoutId="sidebar-hover" className={styles.navHighlight} transition={SPRINGS.snappy} />}
                  {isSelected && <motion.span layoutId="sidebar-active" className={styles.navActiveBg} transition={SPRINGS.snappy} />}
                  <span className={styles.navLabel}>{pod.name}</span>
                  <span className={styles.podCount}>{count}</span>
                </button>
              );
            })}
          </div>
        )}

        {!sidebarCollapsed && (
          <div className={styles.legend}>
            <div className="label-caps">Status Key</div>
            <div className={styles.legendGrid}>
              <div className={styles.legendRow}><span className={styles.legendSwatch}>W</span><span>Working</span></div>
              <div className={styles.legendRow}><span className={`${styles.legendSwatch} pattern-off`}>O</span><span>Weekly Off</span></div>
              <div className={styles.legendRow}><span className={`${styles.legendSwatch} pattern-leave`}>L</span><span>Leave</span></div>
              <div className={styles.legendRow}><span className={`${styles.legendSwatch} pattern-compoff`}>C</span><span>Comp-Off</span></div>
              <div className={styles.legendRow}><span className={`${styles.legendSwatch} pattern-holiday`}>H</span><span>Holiday</span></div>
              <div className={styles.legendRow}><span className={`${styles.legendSwatch} cell-error-inverted`}>!</span><span>Gap / Err</span></div>
            </div>
          </div>
        )}
      </div>

      <div className={styles.footer}>
        <button type="button" className={styles.footerBtn} onClick={() => { window.history.pushState({}, '', '/'); setAppStage('landing'); }}>
          <ArrowLeft size={14} />
          {!sidebarCollapsed && <span>Landing Page</span>}
        </button>
        <button type="button" className={styles.footerBtn} onClick={toggleTheme}>
          {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
          {!sidebarCollapsed && <span>{theme === 'dark' ? 'Light COVRD' : 'Dark COVRD'}</span>}
        </button>
        <button type="button" className={styles.footerBtn} onClick={resetToSampleData}>
          <RotateCcw size={14} />
          {!sidebarCollapsed && <span>Reset to sample data</span>}
        </button>
      </div>
    </motion.aside>
  );
}
