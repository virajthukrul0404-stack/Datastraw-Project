import { MotionConfig } from 'motion/react';
import { AppShell } from './components/shell/AppShell';

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AppShell />
    </MotionConfig>
  );
}

export default App;
