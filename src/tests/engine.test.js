import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { VisualizationEngine, PlaybackSpeed } from '../engine/VisualizationEngine.js';
import { sanitizeFrame, validateFrames, deepFreeze, validateAdapter } from '../engine/frameValidator.js';
import { engineDemoAdapter } from '../algorithms/arrays/engineDemoAdapter.js';
import { OperationType } from '../engine/types.js';

describe('VisualizationEngine & Frame Validator', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
  });

  describe('Frame Sanitization & Immutability', () => {
    it('deepFreeze prevents modifications to frames', () => {
      const obj = { stepIndex: 0, state: [1, 2, 3], stats: { comparisons: 0 } };
      const frozen = deepFreeze(obj);
      expect(Object.isFrozen(frozen)).toBe(true);
      expect(Object.isFrozen(frozen.state)).toBe(true);
      expect(Object.isFrozen(frozen.stats)).toBe(true);

      expect(() => {
        frozen.stepIndex = 1;
      }).toThrow();
    });

    it('sanitizes malformed frame safely', () => {
      const malformed = null;
      const sanitized = sanitizeFrame(malformed, 0);

      expect(sanitized.stepIndex).toBe(0);
      expect(sanitized.operationType).toBe(OperationType.INIT);
      expect(Array.isArray(sanitized.state)).toBe(true);
      expect(sanitized.stats.comparisons).toBe(0);
      expect(sanitized.explanation).toBeDefined();
    });

    it('handles empty frame arrays by generating an initial frame', () => {
      const validated = validateFrames([]);
      expect(validated.length).toBe(1);
      expect(validated[0].stepIndex).toBe(0);
      expect(validated[0].operationType).toBe(OperationType.INIT);
    });

    it('validates adapter contract properly', () => {
      const validCheck = validateAdapter(engineDemoAdapter);
      expect(validCheck.valid).toBe(true);
      expect(validCheck.errors.length).toBe(0);

      const invalidCheck = validateAdapter({ id: 'broken' });
      expect(invalidCheck.valid).toBe(false);
      expect(invalidCheck.errors.length).toBeGreaterThan(0);
    });
  });

  describe('Playback and Stepping Controls', () => {
    it('initializes with default state on loadAdapter', () => {
      const engine = new VisualizationEngine();
      const res = engine.loadAdapter(engineDemoAdapter);

      expect(res.success).toBe(true);
      const state = engine.getState();
      expect(state.stepIndex).toBe(0);
      expect(state.totalSteps).toBeGreaterThan(1);
      expect(state.isPlaying).toBe(false);
      expect(state.isCompleted).toBe(false);
      expect(state.hasPrevious).toBe(false);
      expect(state.hasNext).toBe(true);
      engine.destroy();
    });

    it('steps forward and backward correctly', () => {
      const engine = new VisualizationEngine();
      engine.loadAdapter(engineDemoAdapter);

      // Step forward
      expect(engine.nextStep()).toBe(true);
      expect(engine.getState().stepIndex).toBe(1);
      expect(engine.getState().hasPrevious).toBe(true);

      // Step backward
      expect(engine.prevStep()).toBe(true);
      expect(engine.getState().stepIndex).toBe(0);
      expect(engine.getState().hasPrevious).toBe(false);

      // Step backward at beginning returns false
      expect(engine.prevStep()).toBe(false);
      expect(engine.getState().stepIndex).toBe(0);
      engine.destroy();
    });

    it('scrubs timeline with bounds clamping', () => {
      const engine = new VisualizationEngine();
      engine.loadAdapter(engineDemoAdapter);
      const total = engine.getState().totalSteps;

      // Scrub to middle step
      engine.goToStep(3);
      expect(engine.getState().stepIndex).toBe(3);

      // Scrub beyond bounds clamps safely
      engine.goToStep(9999);
      expect(engine.getState().stepIndex).toBe(total - 1);
      expect(engine.getState().isCompleted).toBe(true);

      engine.goToStep(-100);
      expect(engine.getState().stepIndex).toBe(0);
      engine.destroy();
    });

    it('restarts execution correctly', () => {
      const engine = new VisualizationEngine();
      engine.loadAdapter(engineDemoAdapter);

      engine.goToStep(3);
      expect(engine.getState().stepIndex).toBe(3);

      engine.restart();
      expect(engine.getState().stepIndex).toBe(0);
      expect(engine.getState().isCompleted).toBe(false);
      expect(engine.getState().isPlaying).toBe(false);
      engine.destroy();
    });
  });

  describe('Automated Playback Loop & Speed Adjustment', () => {
    it('plays automatically through frames and completes', () => {
      const engine = new VisualizationEngine({ baseInterval: 100, initialSpeed: 1 });
      engine.loadAdapter(engineDemoAdapter);

      engine.play();
      expect(engine.getState().isPlaying).toBe(true);

      // Fast forward fake timers past total duration
      vi.advanceTimersByTime(2000);

      const state = engine.getState();
      expect(state.isPlaying).toBe(false);
      expect(state.isCompleted).toBe(true);
      expect(state.stepIndex).toBe(state.totalSteps - 1);
      engine.destroy();
    });

    it('pauses playback correctly', () => {
      const engine = new VisualizationEngine({ baseInterval: 200 });
      engine.loadAdapter(engineDemoAdapter);

      engine.play();
      vi.advanceTimersByTime(250);
      expect(engine.getState().stepIndex).toBeGreaterThan(0);

      engine.pause();
      expect(engine.getState().isPlaying).toBe(false);
      const pausedStep = engine.getState().stepIndex;

      // Further time does not advance while paused
      vi.advanceTimersByTime(1000);
      expect(engine.getState().stepIndex).toBe(pausedStep);
      engine.destroy();
    });

    it('adjusts playback speed dynamically during active playback without duplicating timers', () => {
      const engine = new VisualizationEngine({ baseInterval: 400 });
      engine.loadAdapter(engineDemoAdapter);

      engine.play();
      expect(engine.getState().speed).toBe(PlaybackSpeed.NORMAL);

      // Change speed to 2x during playback
      engine.setSpeed(2);
      expect(engine.getState().speed).toBe(2);
      expect(engine.getState().isPlaying).toBe(true);

      // Advance by 200ms (at 2x, 400/2 = 200ms per step)
      vi.advanceTimersByTime(210);
      expect(engine.getState().stepIndex).toBeGreaterThanOrEqual(1);
      engine.destroy();
    });

    it('cleans up resources and stops timer when destroyed', () => {
      const engine = new VisualizationEngine({ baseInterval: 100 });
      engine.loadAdapter(engineDemoAdapter);

      engine.play();
      engine.destroy();

      expect(engine.getState().isPlaying).toBe(false);
      vi.advanceTimersByTime(500);
      // No updates occur after destroy
    });
  });

  describe('Input Replacement & Validation', () => {
    it('accepts valid custom array input and generates new frames', () => {
      const engine = new VisualizationEngine();
      engine.loadAdapter(engineDemoAdapter);

      const res = engine.setInput([10, 20, 30, 40]);
      expect(res.success).toBe(true);
      expect(engine.getState().input).toEqual([10, 20, 30, 40]);
      expect(engine.getState().stepIndex).toBe(0);
      engine.destroy();
    });

    it('rejects invalid inputs safely without crashing engine', () => {
      const engine = new VisualizationEngine();
      engine.loadAdapter(engineDemoAdapter);

      // Invalid: single element
      const res = engine.setInput([42]);
      expect(res.success).toBe(false);
      expect(res.error).toBeDefined();

      // Original input remains active
      expect(engine.getState().input).toBeDefined();
      engine.destroy();
    });
  });
});
