import { useState, useEffect, useRef, useCallback } from 'react';
import { VisualizationEngine, PlaybackSpeed } from '../engine/VisualizationEngine.js';

/**
 * Custom React hook for controlling the AlgoLens Visualization Engine.
 * @param {import('../engine/types.js').AlgorithmAdapter} adapter
 * @param {any} [initialInput]
 * @param {Object} [options]
 * @param {number} [options.initialSpeed=1]
 * @param {boolean} [options.enableKeyboard=true]
 */
export function useVisualizationEngine(adapter, initialInput = null, options = {}) {
  const { initialSpeed = PlaybackSpeed.NORMAL, enableKeyboard = true } = options;

  const engineRef = useRef(null);
  const [engineState, setEngineState] = useState(null);
  const [loadError, setLoadError] = useState(null);

  // Initialize engine once
  if (!engineRef.current) {
    engineRef.current = new VisualizationEngine({
      initialSpeed,
    });
  }

  // Subscribe to engine state
  useEffect(() => {
    const engine = engineRef.current;
    const unsubscribe = engine.subscribe((state) => {
      setEngineState(state);
    });

    return () => {
      unsubscribe();
    };
  }, []);

  // Handle adapter / input loading and cleanup on unmount
  useEffect(() => {
    const engine = engineRef.current;
    if (adapter) {
      const result = engine.loadAdapter(adapter, initialInput);
      if (!result.success) {
        setLoadError(result.error || 'Failed to load algorithm adapter.');
      } else {
        setLoadError(null);
      }
    }

    return () => {
      engine.pause();
    };
  }, [adapter, initialInput]);

  // Clean up completely on unmount of the hook host
  useEffect(() => {
    const engine = engineRef.current;
    return () => {
      engine.destroy();
    };
  }, []);

  // Keyboard shortcut listener
  useEffect(() => {
    if (!enableKeyboard) return;

    const handleKeyDown = (e) => {
      const activeTag = document.activeElement?.tagName?.toLowerCase();
      const isInputFocused =
        activeTag === 'input' ||
        activeTag === 'textarea' ||
        activeTag === 'select' ||
        document.activeElement?.isContentEditable;

      if (isInputFocused) return;

      const engine = engineRef.current;
      if (!engine) return;

      switch (e.key) {
        case ' ':
          e.preventDefault();
          engine.togglePlay();
          break;
        case 'ArrowRight':
          e.preventDefault();
          engine.nextStep();
          break;
        case 'ArrowLeft':
          e.preventDefault();
          engine.prevStep();
          break;
        case 'r':
        case 'R':
          if (!e.ctrlKey && !e.metaKey) {
            e.preventDefault();
            engine.restart();
          }
          break;
        default:
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [enableKeyboard]);

  // Action dispatchers
  const play = useCallback(() => engineRef.current?.play(), []);
  const pause = useCallback(() => engineRef.current?.pause(), []);
  const togglePlay = useCallback(() => engineRef.current?.togglePlay(), []);
  const nextStep = useCallback(() => engineRef.current?.nextStep(), []);
  const prevStep = useCallback(() => engineRef.current?.prevStep(), []);
  const goToStep = useCallback((idx) => engineRef.current?.goToStep(idx), []);
  const restart = useCallback(() => engineRef.current?.restart(), []);
  const setSpeed = useCallback((spd) => engineRef.current?.setSpeed(spd), []);
  const setInput = useCallback((inp) => engineRef.current?.setInput(inp), []);

  return {
    engine: engineRef.current,
    state: engineState,
    loadError,
    play,
    pause,
    togglePlay,
    nextStep,
    prevStep,
    goToStep,
    restart,
    setSpeed,
    setInput,
  };
}
