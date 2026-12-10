/**
 * @file VisualizationEngine.js
 * Framework-independent visualization engine and playback controller.
 */

import { validateFrames, validateAdapter } from './frameValidator.js';
import { PlaybackSpeed, ALLOWED_SPEEDS } from './constants.js';

export { PlaybackSpeed, ALLOWED_SPEEDS };

export class VisualizationEngine {
  /**
   * @param {Object} [options]
   * @param {number} [options.baseInterval=800] Base step duration in milliseconds for 1x speed
   * @param {number} [options.initialSpeed=1] Initial playback speed multiplier
   */
  constructor(options = {}) {
    this.baseInterval = options.baseInterval || 800;
    this.speed = ALLOWED_SPEEDS.includes(options.initialSpeed) ? options.initialSpeed : PlaybackSpeed.NORMAL;
    
    this.adapter = null;
    this.currentInput = null;
    this.frames = [];
    this.currentStepIndex = 0;
    this.isPlaying = false;
    this.isCompleted = false;
    this.status = 'uninitialized'; // 'uninitialized' | 'ready' | 'playing' | 'paused' | 'completed' | 'invalid' | 'error'

    this._timerId = null;
    this._listeners = new Set();
    this._isDestroyed = false;
  }

  /**
   * Subscribe to engine state change events.
   * @param {(state: VisualizationEngineState) => void} listener
   * @returns {() => void} Unsubscribe function
   */
  subscribe(listener) {
    if (this._isDestroyed) return () => {};
    if (typeof listener !== 'function') return () => {};
    this._listeners.add(listener);
    // Immediately emit current state
    listener(this.getState());
    return () => {
      this._listeners.delete(listener);
    };
  }

  /**
   * Emits state to all subscribed listeners.
   * @private
   */
  _emit() {
    if (this._isDestroyed) return;
    const state = this.getState();
    for (const listener of this._listeners) {
      try {
        listener(state);
      } catch (err) {
        console.error('[AlgoLens Engine] Listener error:', err);
      }
    }
  }

  /**
   * Compute honest execution lifecycle status.
   */
  _deriveStatus() {
    if (this.status === 'invalid' || this.status === 'error') return this.status;
    if (!this.adapter || this.frames.length === 0) return 'uninitialized';
    if (this.isPlaying) return 'playing';
    if (this.isCompleted) return 'completed';
    if (this.currentStepIndex > 0) return 'paused';
    return 'ready';
  }

  /**
   * Get immutable snapshot of current engine state.
   */
  getState() {
    const totalSteps = this.frames.length;
    const currentFrame = this.frames[this.currentStepIndex] || null;
    const status = this._deriveStatus();

    return {
      stepIndex: this.currentStepIndex,
      totalSteps,
      currentFrame,
      isPlaying: this.isPlaying,
      isCompleted: this.isCompleted,
      status,
      speed: this.speed,
      hasPrevious: this.currentStepIndex > 0,
      hasNext: this.currentStepIndex < totalSteps - 1,
      input: this.currentInput,
      adapterId: this.adapter?.id || null,
      adapterName: this.adapter?.name || null,
    };
  }

  /**
   * Load an algorithm adapter and generate deterministic execution frames.
   * @param {import('./types.js').AlgorithmAdapter} adapter
   * @param {any} [customInput]
   * @returns {{ success: boolean, error?: string }}
   */
  loadAdapter(adapter, customInput = null) {
    if (this._isDestroyed) {
      return { success: false, error: 'Cannot load adapter on a destroyed engine.' };
    }
    this._sessionId = (this._sessionId || 0) + 1;
    this.pause();

    const validation = validateAdapter(adapter);
    if (!validation.valid) {
      console.error('[AlgoLens Engine] Invalid adapter:', validation.errors);
      this.status = 'error';
      return { success: false, error: validation.errors.join('; ') };
    }

    this.adapter = adapter;
    const targetInput = customInput !== null ? customInput : adapter.defaultInput;
    const inputValidation = adapter.validateInput(targetInput);

    if (!inputValidation.isValid) {
      this.status = 'invalid';
      return { success: false, error: inputValidation.error || 'Invalid input.' };
    }

    const sanitizedInput = inputValidation.sanitizedInput !== undefined ? inputValidation.sanitizedInput : targetInput;
    this.currentInput = sanitizedInput;

    try {
      const rawFrames = adapter.generateFrames(sanitizedInput);
      this.frames = validateFrames(rawFrames);
      this.currentStepIndex = 0;
      this.isCompleted = false;
      this.status = 'ready';
      this._emit();
      return { success: true };
    } catch (err) {
      console.error('[AlgoLens Engine] Error generating frames:', err);
      this.frames = validateFrames([]);
      this.currentStepIndex = 0;
      this.isCompleted = false;
      this.status = 'error';
      this._emit();
      return { success: false, error: err.message || 'Frame generation failed.' };
    }
  }

  /**
   * Update or replace the current input without switching adapter.
   * @param {any} newInput
   * @returns {{ success: boolean, error?: string }}
   */
  setInput(newInput) {
    if (!this.adapter) {
      return { success: false, error: 'No adapter loaded.' };
    }
    return this.loadAdapter(this.adapter, newInput);
  }

  /**
   * Calculate step interval in milliseconds based on current speed.
   * @private
   */
  _getStepInterval() {
    return Math.max(50, Math.round(this.baseInterval / this.speed));
  }

  /**
   * Clears any active playback timer.
   * @private
   */
  _clearTimer() {
    if (this._timerId !== null) {
      clearTimeout(this._timerId);
      this._timerId = null;
    }
  }

  /**
   * Schedule the next playback step.
   * @private
   */
  _scheduleNext() {
    this._clearTimer();
    if (!this.isPlaying || this._isDestroyed) return;

    if (this.currentStepIndex >= this.frames.length - 1) {
      this.isPlaying = false;
      this.isCompleted = true;
      this._emit();
      return;
    }

    const currentSession = this._sessionId;
    this._timerId = setTimeout(() => {
      if (!this.isPlaying || this._isDestroyed || this._sessionId !== currentSession) return;
      const advanced = this.nextStep(true);
      if (advanced && this.isPlaying && !this.isCompleted && this._sessionId === currentSession) {
        this._scheduleNext();
      }
    }, this._getStepInterval());
  }

  /**
   * Start playback.
   */
  play() {
    if (this._isDestroyed) return;
    if (this.frames.length === 0) return;
    if (this.isPlaying) return;

    // If already at end, restart from beginning
    if (this.currentStepIndex >= this.frames.length - 1) {
      this.currentStepIndex = 0;
      this.isCompleted = false;
    }

    this.isPlaying = true;
    this.isCompleted = false;
    this._emit();
    this._scheduleNext();
  }

  /**
   * Pause playback.
   */
  pause() {
    this._clearTimer();
    if (this.isPlaying) {
      this.isPlaying = false;
      this._emit();
    }
  }

  /**
   * Toggle between play and pause.
   */
  togglePlay() {
    if (this._isDestroyed) return;
    if (this.isPlaying) {
      this.pause();
    } else {
      this.play();
    }
  }

  /**
   * Move one step forward.
   * @param {boolean} [fromAuto=false] Whether called by internal playback scheduler
   * @returns {boolean} True if advanced, false if at end
   */
  nextStep(fromAuto = false) {
    if (this._isDestroyed) return false;
    if (!fromAuto) {
      this.pause();
    }
    this._clearTimer();
    if (this.currentStepIndex < this.frames.length - 1) {
      this.currentStepIndex += 1;
      this.isCompleted = this.frames.length > 1 && this.currentStepIndex === this.frames.length - 1;
      if (this.isCompleted) {
        this.isPlaying = false;
      }
      this._emit();
      return true;
    } else {
      this.isPlaying = false;
      this.isCompleted = this.frames.length > 1;
      this._emit();
      return false;
    }
  }

  /**
   * Move one step backward.
   * @returns {boolean} True if stepped back, false if already at beginning
   */
  prevStep() {
    if (this._isDestroyed) return false;
    this.pause();
    if (this.currentStepIndex > 0) {
      this.currentStepIndex -= 1;
      this.isCompleted = false;
      this._emit();
      return true;
    }
    return false;
  }

  /**
   * Scrub or jump to a specific step index safely with clamping.
   * @param {number} targetIndex
   */
  goToStep(targetIndex) {
    if (this._isDestroyed) return;
    this.pause();
    if (this.frames.length === 0) return;
    const clamped = Math.max(0, Math.min(Math.round(targetIndex), this.frames.length - 1));
    if (clamped !== this.currentStepIndex) {
      this.currentStepIndex = clamped;
      this.isCompleted = this.frames.length > 1 && clamped === this.frames.length - 1;
      this._emit();
    }
  }

  /**
   * Restart visualization back to step 0.
   */
  restart() {
    if (this._isDestroyed) return;
    this.pause();
    this.currentStepIndex = 0;
    this.isCompleted = false;
    this._emit();
  }

  /**
   * Set playback speed multiplier.
   * Changing speed dynamically adjusts active playback without restarting or dropping frames.
   * @param {number} newSpeed
   */
  setSpeed(newSpeed) {
    if (this._isDestroyed) return;
    if (!ALLOWED_SPEEDS.includes(newSpeed)) {
      console.warn(`[AlgoLens Engine] Unsupported speed: ${newSpeed}. Allowed: ${ALLOWED_SPEEDS.join(', ')}`);
      return;
    }
    this.speed = newSpeed;
    this._emit();

    // If currently running, reschedule timer with new speed interval
    if (this.isPlaying) {
      this._scheduleNext();
    }
  }

  /**
   * Safely terminate and clean up all resources, listeners, and timers.
   */
  destroy() {
    this._isDestroyed = true;
    this._sessionId = (this._sessionId || 0) + 1;
    this._clearTimer();
    this.isPlaying = false;
    this._listeners.clear();
    this.frames = [];
    this.adapter = null;
    this.currentInput = null;
    this.currentStepIndex = 0;
  }

  /**
   * Whether this engine instance has been destroyed.
   * @type {boolean}
   */
  get isDestroyed() {
    return this._isDestroyed;
  }
}
