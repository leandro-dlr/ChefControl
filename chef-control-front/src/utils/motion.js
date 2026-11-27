import { createContext, useContext } from 'react';
import { useReducedMotion } from 'motion/react';

// Emil Kowalski: immediate feedback, a firm ease-out, and interruptible motion.
export const easeOut = [0.23, 1, 0.32, 1];
// Seconds; CSS counterparts live in index.css.
export const motionDuration = { state: 0.2, page: 0.25, panel: 0.3, reduced: 0.15 };
export const MotionInputContext = createContext(false);

export function useMotionSettings() {
  const keyboard = useContext(MotionInputContext);
  const reduced = useReducedMotion();
  return {
    gentle: reduced || keyboard,
    duration: keyboard ? 0 : reduced ? motionDuration.reduced : motionDuration.state,
    layout: !reduced && !keyboard,
  };
}
