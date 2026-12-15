import { createContext, useContext, useEffect, useState } from 'react';
import {
  getActiveAccountScope,
  getStoredSettings,
  saveStoredSettings,
  resetStoredSettings as resetStorageSettings,
} from '../services/storageService';

const SettingsContext = createContext(null);

function detectOsReducedMotion() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(getStoredSettings);
  const [osReducedMotion, setOsReducedMotion] = useState(detectOsReducedMotion);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleChange = (e) => setOsReducedMotion(Boolean(e.matches));
    setOsReducedMotion(Boolean(mq.matches));
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', handleChange);
      return () => mq.removeEventListener('change', handleChange);
    }
    if (typeof mq.addListener === 'function') {
      mq.addListener(handleChange);
      return () => mq.removeListener(handleChange);
    }
    return undefined;
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const onStorageUpdated = (e) => {
      const area = e?.detail?.area;
      if (area === 'scope' || area === 'settings') {
        setSettings(getStoredSettings());
      }
    };
    window.addEventListener('algolens:storage-updated', onStorageUpdated);
    return () => window.removeEventListener('algolens:storage-updated', onStorageUpdated);
  }, []);

  const updateSettings = (updates) => {
    const updated = saveStoredSettings(updates);
    setSettings(updated);
    const uid = getActiveAccountScope();
    if (uid) {
      import('../services/cloudSyncService.js')
        .then((m) => m.schedulePreferencesPush(uid, updated))
        .catch(() => {});
    }
  };

  const resetSettings = () => {
    const defaults = resetStorageSettings();
    setSettings(defaults);
  };

  const effectiveReducedMotion = Boolean(
    osReducedMotion || settings.reducedMotion || settings.motionIntensity === 'reduced'
  );
  const effectiveIntensity = effectiveReducedMotion
    ? 'reduced'
    : settings.motionIntensity || 'standard';

  // Sync reduced motion and intensity classes to root element
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    root.classList.remove('motion-reduced', 'motion-standard', 'motion-expressive');
    root.classList.add(`motion-${effectiveIntensity}`);
    if (effectiveReducedMotion) {
      root.classList.add('reduced-motion');
    } else {
      root.classList.remove('reduced-motion');
    }
  }, [effectiveReducedMotion, effectiveIntensity]);

  return (
    <SettingsContext.Provider
      value={{
        settings,
        osReducedMotion,
        effectiveReducedMotion,
        effectiveIntensity,
        updateSettings,
        resetSettings,
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const context = useContext(SettingsContext);
  if (!context) {
    throw new Error('useSettings must be used within a SettingsProvider');
  }
  return context;
}

export function useOptionalSettings() {
  return useContext(SettingsContext);
}
