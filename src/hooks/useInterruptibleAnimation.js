import { useCallback, useEffect, useRef } from 'react';
import { useReducedMotion } from './useReducedMotion.js';

/**
 * Manages interruptible animations (timers, rAF, and WAAPI Animation handles)
 * with automatic cancellation on re-trigger, unmount, and hidden browser tab.
 */
export function useInterruptibleAnimation() {
  const reducedMotion = useReducedMotion();
  const rafRef = useRef(null);
  const timerRef = useRef(null);
  const waapiRef = useRef([]);

  const cancelAll = useCallback(() => {
    if (rafRef.current !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (waapiRef.current.length > 0) {
      for (const anim of waapiRef.current) {
        try {
          anim?.cancel?.();
        } catch {
          // Ignore already-finished animations
        }
      }
      waapiRef.current = [];
    }
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined') return undefined;
    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        cancelAll();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      cancelAll();
    };
  }, [cancelAll]);

  const scheduleTimeout = useCallback(
    (fn, delayMs) => {
      cancelAll();
      if (reducedMotion || delayMs <= 0) {
        fn();
        return;
      }
      timerRef.current = setTimeout(() => {
        timerRef.current = null;
        fn();
      }, delayMs);
    },
    [cancelAll, reducedMotion]
  );

  const scheduleFrameLoop = useCallback(
    (stepFn) => {
      cancelAll();
      if (reducedMotion) {
        stepFn(1);
        return;
      }
      const tick = (now) => {
        const shouldContinue = stepFn(now);
        if (shouldContinue) {
          rafRef.current = requestAnimationFrame(tick);
        } else {
          rafRef.current = null;
        }
      };
      rafRef.current = requestAnimationFrame(tick);
    },
    [cancelAll, reducedMotion]
  );

  const trackAnimation = useCallback((anim) => {
    if (anim) waapiRef.current.push(anim);
    return anim;
  }, []);

  return {
    cancelAll,
    scheduleTimeout,
    scheduleFrameLoop,
    trackAnimation,
    reducedMotion,
  };
}
