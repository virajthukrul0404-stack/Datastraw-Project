import { AnimatePresence, MotionConfig } from 'motion/react';
import { IntroSplash } from './components/landing/IntroSplash';
import { LandingPage } from './components/landing/LandingPage';
import { AppShell } from './components/shell/AppShell';
import { useRosterStore } from './store/rosterStore';

export function App() {
  const appStage = useRosterStore((s) => s.appStage);
  const setAppStage = useRosterStore((s) => s.setAppStage);

  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence mode="wait">
        {appStage === 'intro' && (
          <IntroSplash key="intro" onComplete={() => setAppStage('landing')} />
        )}
        {appStage === 'landing' && (
          <LandingPage
            key="landing"
            onEnterApp={() => setAppStage('app')}
            onReplayIntro={() => setAppStage('intro')}
          />
        )}
        {appStage === 'app' && <AppShell key="app" />}
      </AnimatePresence>
    </MotionConfig>
  );
}

export default App;
