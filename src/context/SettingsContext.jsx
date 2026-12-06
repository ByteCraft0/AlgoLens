import { createContext, useContext, useEffect, useState } from 'react';
import { getStoredSettings, saveStoredSettings, resetStoredSettings as resetStorageSettings } from '../services/storageService';

const SettingsContext = createContext(null);

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(getStoredSettings);

  const updateSettings = (updates) => {
    const updated = saveStoredSettings(updates);
    setSettings(updated);
  };

  const resetSettings = () => {
    const defaults = resetStorageSettings();
    setSettings(defaults);
  };

  // Sync reduced motion class to root element
  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (settings.reducedMotion) {
      document.documentElement.classList.add('reduced-motion');
    } else {
      document.documentElement.classList.remove('reduced-motion');
    }
  }, [settings.reducedMotion]);

  return (
    <SettingsContext.Provider value={{ settings, updateSettings, resetSettings }}>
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
