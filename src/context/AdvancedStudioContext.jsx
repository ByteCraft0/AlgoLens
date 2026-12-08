/**
 * @file AdvancedStudioContext.jsx
 * Lightweight shared session provider for Phase 06 Unified Advanced Algorithms Workspace.
 * Preserves compatible user inputs across algorithm switches without pulling engines into main bundle.
 */

import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { COMPATIBLE_INPUT_GROUPS } from '../algorithms/advanced/contracts.js';

const AdvancedStudioContext = createContext(null);

export function AdvancedStudioProvider({ children }) {
  const groupInputsRef = useRef({});
  const [, setTick] = useState(0);

  const getCompatibleInput = useCallback((algorithmId) => {
    const group = COMPATIBLE_INPUT_GROUPS[algorithmId];
    if (!group) return null;
    return groupInputsRef.current[group] || null;
  }, []);

  const saveCompatibleInput = useCallback((algorithmId, input) => {
    const group = COMPATIBLE_INPUT_GROUPS[algorithmId];
    if (!group) return;
    groupInputsRef.current[group] = { algorithmId, input };
    setTick((t) => t + 1);
  }, []);

  const value = useMemo(
    () => ({ getCompatibleInput, saveCompatibleInput }),
    [getCompatibleInput, saveCompatibleInput]
  );

  return (
    <AdvancedStudioContext.Provider value={value}>
      {children}
    </AdvancedStudioContext.Provider>
  );
}

export function useAdvancedStudio() {
  return useContext(AdvancedStudioContext);
}
