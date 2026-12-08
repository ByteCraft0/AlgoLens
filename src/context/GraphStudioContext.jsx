/**
 * @file GraphStudioContext.jsx
 * Lightweight shared session provider for Phase 05 Unified Graph Studio.
 * Keeps graph engines out of the main bundle; pages populate and read sessions by studioKey.
 */

import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';

const GraphStudioContext = createContext(null);

export function GraphStudioProvider({ children }) {
  const sessionsRef = useRef({});
  const [, setTick] = useState(0);

  const getSession = useCallback((key = 'default') => {
    return sessionsRef.current[key] || null;
  }, []);

  const setSession = useCallback((key, sessionData) => {
    sessionsRef.current[key] = sessionData;
    setTick((t) => t + 1);
  }, []);

  const clearSession = useCallback((key = 'default') => {
    delete sessionsRef.current[key];
    setTick((t) => t + 1);
  }, []);

  const value = useMemo(
    () => ({ getSession, setSession, clearSession }),
    [getSession, setSession, clearSession]
  );

  return (
    <GraphStudioContext.Provider value={value}>
      {children}
    </GraphStudioContext.Provider>
  );
}

export function useGraphStudio() {
  return useContext(GraphStudioContext);
}
