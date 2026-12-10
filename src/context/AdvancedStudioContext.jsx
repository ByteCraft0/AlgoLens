/**
 * @file AdvancedStudioContext.jsx
 * Lightweight shared session provider for Phase 06 Unified Advanced Algorithms Workspace.
 * Preserves compatible user inputs across algorithm switches without pulling engines into main bundle.
 */

import { createContext, useCallback, useContext, useMemo, useRef } from 'react';

const COMPATIBLE_INPUT_GROUPS = {
  'fibonacci-recursion': 'fibonacci',
  'fibonacci-dp': 'fibonacci',
  'longest-common-subsequence': 'two-strings',
  'edit-distance': 'two-strings',
  'fractional-knapsack': 'knapsack',
  'zero-one-knapsack': 'knapsack',
  'coin-change-minimum': 'coin-change',
  'coin-change-count': 'coin-change',
  'recursive-subsets': 'subset-items',
  'subset-sum': 'subset-items',
};

const AdvancedStudioContext = createContext(null);

export function AdvancedStudioProvider({ children }) {
  const groupInputsRef = useRef({});

  const getCompatibleInput = useCallback((algorithmId) => {
    const group = COMPATIBLE_INPUT_GROUPS[algorithmId];
    if (!group) return null;
    return groupInputsRef.current[group] || null;
  }, []);

  const saveCompatibleInput = useCallback((algorithmId, input) => {
    const group = COMPATIBLE_INPUT_GROUPS[algorithmId];
    if (!group) return;
    groupInputsRef.current[group] = { algorithmId, input };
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
