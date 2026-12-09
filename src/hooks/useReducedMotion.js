import { useEffect, useState } from 'react';
import { useOptionalSettings } from '../context/SettingsContext.jsx';

function readMediaReducedMotion() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

/**
 * Reactive reduced-motion hook honoring both OS `prefers-reduced-motion`
 * and AlgoLens in-app Settings (`reducedMotion` / `motionIntensity === 'reduced'`).
 */
export function useReducedMotion() {
  const settingsCtx = useOptionalSettings();
  const [mediaReduced, setMediaReduced] = useState(readMediaReducedMotion);

  useEffect(() => {
    if (settingsCtx) return undefined;
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e) => setMediaReduced(Boolean(e.matches));
    setMediaReduced(Boolean(mq.matches));
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', onChange);
      return () => mq.removeEventListener('change', onChange);
    }
    return undefined;
  }, [settingsCtx]);

  if (settingsCtx) {
    return Boolean(settingsCtx.effectiveReducedMotion);
  }
  return mediaReduced;
}
