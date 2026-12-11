import type { Transition } from 'motion/react';

export const EASE_OUT = [0.22, 1, 0.36, 1] as const;
export const EASE_IN_OUT = [0.65, 0, 0.35, 1] as const;

export const SPRINGS = {
  snappy: { type: 'spring', stiffness: 500, damping: 38, mass: 1 } satisfies Transition,
  smooth: { type: 'spring', stiffness: 300, damping: 32, mass: 1 } satisfies Transition,
  gentle: { type: 'spring', stiffness: 180, damping: 26, mass: 1 } satisfies Transition,
};

export const DURATIONS = { micro: 0.12, standard: 0.22, large: 0.34 };

export const popoverVariants = {
  initial: { opacity: 0, scale: 0.96, y: -2 },
  animate: { opacity: 1, scale: 1, y: 0, transition: SPRINGS.snappy },
  exit: { opacity: 0, scale: 0.97, transition: { duration: DURATIONS.micro, ease: EASE_OUT } },
};

export const sheetBackdropVariants = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: DURATIONS.standard, ease: EASE_OUT } },
  exit: { opacity: 0, transition: { duration: DURATIONS.micro, ease: EASE_OUT } },
};

export const sheetPanelVariants = {
  initial: { opacity: 0, y: 18, scale: 0.98 },
  animate: { opacity: 1, y: 0, scale: 1, transition: SPRINGS.smooth },
  exit: { opacity: 0, y: 10, scale: 0.99, transition: { duration: DURATIONS.micro, ease: EASE_OUT } },
};
