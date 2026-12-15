import { useCallback, useMemo } from 'react';
import { useOptionalSettings } from '../context/SettingsContext.jsx';
import { useReducedMotion } from './useReducedMotion.js';
import { getStoredSettings, saveStoredSettings } from '../services/storageService.js';

export const ROUTE_TRANSITION_STYLES = Object.freeze(['fade', 'fade-slide', 'soft-reveal']);
export const ROUTE_TRANSITION_SPEEDS = Object.freeze(['fast', 'balanced', 'cinematic']);
export const ROUTE_TRANSITION_DURATIONS_MS = Object.freeze({
  fast: 240,
  balanced: 340,
  cinematic: 440,
});

export const COMPANION_INTENSITIES = Object.freeze(['off', 'minimal', 'normal', 'expressive']);
export const COMPANION_PLACEMENTS = Object.freeze(['dashboard', 'learning', 'all']);
export const SPIDY_INTENSITIES = Object.freeze(['minimal', 'standard', 'expressive']);
export const SPIDY_SPEEDS = Object.freeze(['fast', 'balanced', 'cinematic']);
export const CELEBRATION_INTENSITIES = Object.freeze(['minimal', 'balanced', 'expressive']);

export function normalizeExperiencePreferences(rawSettings = {}, reducedMotion = false) {
  const raw = rawSettings && typeof rawSettings === 'object' ? rawSettings : {};

  // Page Transitions
  const routeTransitionsEnabled = raw.routeTransitionsEnabled !== false;
  const routeTransitionStyle = ROUTE_TRANSITION_STYLES.includes(raw.routeTransitionStyle)
    ? raw.routeTransitionStyle
    : 'fade-slide';
  const routeTransitionSpeed = ROUTE_TRANSITION_SPEEDS.includes(raw.routeTransitionSpeed)
    ? raw.routeTransitionSpeed
    : 'balanced';
  const routeTransitionDurationMs = reducedMotion
    ? 0
    : ROUTE_TRANSITION_DURATIONS_MS[routeTransitionSpeed] || 340;

  // Companion (disabled by default for new users: === true)
  const companionEnabled = raw.companionEnabled === true;
  const companionType = raw.companionType || 'cat';
  const rawIntensity = COMPANION_INTENSITIES.includes(raw.companionIntensity)
    ? raw.companionIntensity
    : 'normal';
  const companionIntensity = reducedMotion && rawIntensity !== 'off' ? 'minimal' : rawIntensity;
  const companionPlacement = COMPANION_PLACEMENTS.includes(raw.companionPlacement)
    ? raw.companionPlacement
    : 'dashboard';

  const companionIdleEnabled = raw.companionIdleEnabled !== false;
  const companionWalkingEnabled = raw.companionWalkingEnabled !== false && !reducedMotion;
  const companionSleepingEnabled = raw.companionSleepingEnabled !== false;
  const companionCursorTrackingEnabled = raw.companionCursorTrackingEnabled !== false && !reducedMotion;
  const companionHoverReactionsEnabled = raw.companionHoverReactionsEnabled !== false;
  const companionClickReactionsEnabled = raw.companionClickReactionsEnabled !== false;
  const companionNavigationReactionsEnabled = raw.companionNavigationReactionsEnabled !== false;
  const companionExecutionReactionsEnabled = raw.companionExecutionReactionsEnabled !== false;
  const companionAchievementReactionsEnabled = raw.companionAchievementReactionsEnabled !== false;

  // WebByte / Spidy (disabled by default for new users: === true)
  const spidyEnabled = raw.spidyEnabled === true;
  const rawSpidyIntensity = SPIDY_INTENSITIES.includes(raw.spidyIntensity)
    ? raw.spidyIntensity
    : 'standard';
  const spidyIntensity = reducedMotion ? 'minimal' : rawSpidyIntensity;
  const spidySpeed = SPIDY_SPEEDS.includes(raw.spidySpeed) ? raw.spidySpeed : 'balanced';
  const spidyEntranceEnabled = raw.spidyEntranceEnabled !== false && !reducedMotion;
  const spidyExitEnabled = raw.spidyExitEnabled !== false && !reducedMotion;
  const spidyClickSwingEnabled = raw.spidyClickSwingEnabled !== false && !reducedMotion;
  const spidyIdleEnabled = raw.spidyIdleEnabled !== false && !reducedMotion;
  const spidyExecutionWebEnabled = raw.spidyExecutionWebEnabled !== false;

  // Code Victory Celebrations
  const successCelebrationEnabled = raw.successCelebrationEnabled !== false;
  const celebrationRunEnabled = raw.celebrationRunEnabled !== false;
  const celebrationTestsPassedEnabled = raw.celebrationTestsPassedEnabled !== false;
  const celebrationErrorRecoveryEnabled = raw.celebrationErrorRecoveryEnabled !== false;
  const celebrationCompanionReactionsEnabled = raw.celebrationCompanionReactionsEnabled !== false;
  const celebrationWebByteReactionsEnabled = raw.celebrationWebByteReactionsEnabled !== false;
  const celebrationSoundEnabled = raw.celebrationSoundEnabled === true;
  const rawCelebrationIntensity = CELEBRATION_INTENSITIES.includes(raw.celebrationIntensity)
    ? raw.celebrationIntensity
    : 'balanced';
  const celebrationIntensity = reducedMotion ? 'minimal' : rawCelebrationIntensity;

  return {
    routeTransitionsEnabled,
    routeTransitionStyle,
    routeTransitionSpeed,
    routeTransitionDurationMs,

    companionEnabled,
    companionType,
    companionIntensity,
    rawCompanionIntensity: rawIntensity,
    companionPlacement,
    companionIdleEnabled,
    companionWalkingEnabled,
    companionSleepingEnabled,
    companionCursorTrackingEnabled,
    companionHoverReactionsEnabled,
    companionClickReactionsEnabled,
    companionNavigationReactionsEnabled,
    companionExecutionReactionsEnabled,
    companionAchievementReactionsEnabled,

    spidyEnabled,
    spidyIntensity,
    rawSpidyIntensity,
    spidySpeed,
    spidyEntranceEnabled,
    spidyExitEnabled,
    spidyClickSwingEnabled,
    spidyIdleEnabled,
    spidyExecutionWebEnabled,

    successCelebrationEnabled,
    celebrationRunEnabled,
    celebrationTestsPassedEnabled,
    celebrationErrorRecoveryEnabled,
    celebrationCompanionReactionsEnabled,
    celebrationWebByteReactionsEnabled,
    celebrationSoundEnabled,
    celebrationIntensity,
    rawCelebrationIntensity,

    reducedMotion,
  };
}

/**
 * Unified preferences hook for P07.12.1 Experience & Personalization:
 * Page Transitions, Companion Experience, WebByte/Spidy Mascot, and Code Victory Celebrations.
 * Respects operating-system and in-app reduced-motion automatically.
 */
export function useCompanionPreferences() {
  const settingsCtx = useOptionalSettings();
  const reducedMotion = useReducedMotion();

  const rawSettings = settingsCtx?.settings || getStoredSettings();

  const updateCompanionSettings = useCallback(
    (patch) => {
      if (settingsCtx?.updateSettings) {
        settingsCtx.updateSettings(patch);
      } else {
        saveStoredSettings(patch);
      }
    },
    [settingsCtx]
  );

  return useMemo(
    () => ({
      ...normalizeExperiencePreferences(rawSettings, reducedMotion),
      updateCompanionSettings,
    }),
    [rawSettings, reducedMotion, updateCompanionSettings]
  );
}
