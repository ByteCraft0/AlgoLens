import { useState, useEffect, useRef, useCallback } from 'react';
import { VisualizationEngine, PlaybackSpeed } from '../engine/VisualizationEngine.js';
import { measurePerfSync } from '../utils/perfMonitor.js';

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

  // Initialize engine once or recreate if destroyed
  if (!engineRef.current || engineRef.current.isDestroyed) {
    engineRef.current = new VisualizationEngine({
      initialSpeed,
    });
  }

  const [engineState, setEngineState] = useState(() => engineRef.current?.getState() || null);
  const [loadError, setLoadError] = useState(null);

  // Subscribe to engine state and clean up on unmount
  useEffect(() => {
    // If engine was destroyed (e.g. React StrictMode simulated unmount), instantiate a fresh engine
    if (!engineRef.current || engineRef.current.isDestroyed) {
      engineRef.current = new VisualizationEngine();
    }

    const engine = engineRef.current;
    if (!engine) return;

    const unsubscribe = engine.subscribe((state) => {
      setEngineState(state);
    });

    return () => {
      unsubscribe();
      engine.destroy();
    };
  }, []);

  // Handle adapter / input loading and cleanup on unmount
  useEffect(() => {
    const engine = engineRef.current;
    if (adapter && engine) {
      const result = measurePerfSync(
        'engine.loadAdapter',
        () => engine.loadAdapter(adapter, initialInput),
        { algorithmId: adapter?.id || null }
      );
      if (!result.success) {
        setLoadError(result.error || 'Failed to load algorithm adapter.');
      } else {
        setLoadError(null);
      }
    }

    return () => {
      engine?.pause();
    };
  }, [adapter, initialInput]);

  // Sync external speed option changes if provided
  useEffect(() => {
    if (engineRef.current && initialSpeed && engineRef.current.speed !== initialSpeed) {
      engineRef.current.setSpeed(initialSpeed);
    }
  }, [initialSpeed]);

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
