import { AnimatePresence, MotionConfig } from 'motion/react';
import { useEffect, useState } from 'react';
import { IntroSplash } from './components/landing/IntroSplash';
import { LandingPage } from './components/landing/LandingPage';
import { AppShell } from './components/shell/AppShell';
import { useRosterStore } from './store/rosterStore';

export function App() {
  const appStage = useRosterStore((s) => s.appStage);
  const setAppStage = useRosterStore((s) => s.setAppStage);
  const [introFadingOut, setIntroFadingOut] = useState(false);

  useEffect(() => {
    const onPopState = () => {
      if (window.location.pathname === '/app') {
        setAppStage('app');
      } else {
        setAppStage('landing');
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [setAppStage]);

  const enterApp = () => {
    if (window.location.pathname !== '/app') {
      window.history.pushState({}, '', '/app');
    }
    setAppStage('app');
  };

  return (
    <MotionConfig reducedMotion="user">
      {(appStage === 'intro' || appStage === 'landing') && (
        <LandingPage
          key="landing"
          logoRevealed={appStage === 'landing' || introFadingOut}
          onEnterApp={enterApp}
          onReplayIntro={() => {
            window.sessionStorage.removeItem('covrd:intro-seen');
            setIntroFadingOut(false);
            setAppStage('intro');
          }}
        />
      )}
      <AnimatePresence>
        {appStage === 'intro' && (
          <IntroSplash
            key="intro"
            onFadeStart={() => setIntroFadingOut(true)}
            onComplete={() => {
              setIntroFadingOut(false);
              setAppStage('landing');
            }}
          />
        )}
      </AnimatePresence>
      {appStage === 'app' && <AppShell key="app" />}
    </MotionConfig>
  );
}

export default App;
