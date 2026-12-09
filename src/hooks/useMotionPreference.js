import { useCallback } from 'react';
import { useOptionalSettings } from '../context/SettingsContext.jsx';
import { useReducedMotion } from './useReducedMotion.js';

/**
 * Provides unified motion preference state and duration scaling helpers.
 * Intensity tiers: 'reduced' | 'standard' | 'expressive'
 */
export function useMotionPreference() {
  const settingsCtx = useOptionalSettings();
  const reducedMotion = useReducedMotion();

  const osReducedMotion = Boolean(settingsCtx?.osReducedMotion);
  const intensity = reducedMotion
    ? 'reduced'
    : settingsCtx?.effectiveIntensity || 'standard';
  const isExpressive = intensity === 'expressive';
  const shouldAnimate = !reducedMotion;

  const scaleDuration = useCallback(
    (baseMs) => {
      if (reducedMotion) return 0;
      if (intensity === 'expressive') return Math.round(baseMs * 1.15);
      return baseMs;
    },
    [reducedMotion, intensity]
  );

  return {
    reducedMotion,
    osReducedMotion,
    intensity,
    isExpressive,
    shouldAnimate,
    scaleDuration,
    updateMotionIntensity: (nextIntensity) => {
      settingsCtx?.updateSettings({
        motionIntensity: nextIntensity,
        reducedMotion: nextIntensity === 'reduced',
      });
    },
  };
}
