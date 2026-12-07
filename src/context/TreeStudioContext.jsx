/**
 * @file TreeStudioContext.jsx
 * Lightweight shared session provider for Phase 04 Unified Tree & Hashing Studios.
 * Keeps tree/hashing engines out of the main bundle; pages populate and read sessions by studioFamily.
 */

import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';

const TreeStudioContext = createContext(null);

export function TreeStudioProvider({ children }) {
  const sessionsRef = useRef({});
  const [, setTick] = useState(0);

  const getSession = useCallback((family) => {
    return sessionsRef.current[family] || null;
  }, []);

  const setSession = useCallback((family, sessionData) => {
    sessionsRef.current[family] = sessionData;
    setTick((t) => t + 1);
  }, []);

  const clearSession = useCallback((family) => {
    delete sessionsRef.current[family];
    setTick((t) => t + 1);
  }, []);

  const value = useMemo(
    () => ({ getSession, setSession, clearSession }),
    [getSession, setSession, clearSession]
  );

  return (
    <TreeStudioContext.Provider value={value}>
      {children}
    </TreeStudioContext.Provider>
  );
}

export function useTreeStudio() {
  return useContext(TreeStudioContext);
}
