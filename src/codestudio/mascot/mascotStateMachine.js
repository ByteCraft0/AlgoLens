/**
 * @file mascotStateMachine.js
 * Centralized, interrupt-safe animation state machine for WebByte (P07.1 Developer Studio).
 * Connects route entry and real code execution lifecycle without ever blocking or delaying execution.
 */

export const MASCOT_STATES = Object.freeze({
  HIDDEN: 'Hidden',
  DESCENDING: 'Descending',
  SETTLING: 'Settling',
  WINKING: 'Winking',
  HANGING_IDLE: 'HangingIdle',
  PREPARING_SHOT: 'PreparingShot',
  SHOOTING: 'Shooting',
  WEB_EXPANDING: 'WebExpanding',
  AWAITING_RESULT: 'AwaitingResult',
  REVEALING_RESULT: 'RevealingResult',
  RETURNING_TO_IDLE: 'ReturningToIdle',
  CANCELLED: 'Cancelled',
  ERROR: 'Error',
});

export const MASCOT_TIMINGS = Object.freeze({
  DESCENDING_MS: 480,
  SETTLING_MS: 420,
  WINKING_MS: 360,
  PREPARING_SHOT_MS: 140,
  SHOOTING_MS: 160,
  WEB_EXPANDING_MS: 300,
  REVEALING_RESULT_MS: 280,
  RETURNING_TO_IDLE_MS: 220,
  CANCELLED_HOLD_MS: 240,
  ERROR_HOLD_MS: 320,
});

export function isWebOverlayVisible(state) {
  return (
    state === MASCOT_STATES.SHOOTING ||
    state === MASCOT_STATES.WEB_EXPANDING ||
    state === MASCOT_STATES.AWAITING_RESULT ||
    state === MASCOT_STATES.REVEALING_RESULT
  );
}

/**
 * Creates an interrupt-safe controller managing WebByte's lifecycle.
 */
export function createMascotController({ onStateChange, reducedMotion = false, enabled = true } = {}) {
  let state = MASCOT_STATES.HIDDEN;
  let seqId = 0;
  let activeRunId = null;
  let executionSettled = false;
  let executionOutcome = null; // 'success' | 'error' | 'cancelled'
  let entrancePlayed = false;
  let disposed = false;
  let isReducedMotion = Boolean(reducedMotion);
  let isEnabled = Boolean(enabled);
  const timers = new Set();

  function clearTimers() {
    for (const t of timers) {
      clearTimeout(t);
    }
    timers.clear();
  }

  function setState(nextState) {
    if (disposed || state === nextState) return;
    state = nextState;
    onStateChange?.(state);
  }

  function schedule(fn, delayMs, expectedSeq) {
    const id = setTimeout(() => {
      timers.delete(id);
      if (disposed || seqId !== expectedSeq) return;
      fn();
    }, delayMs);
    timers.add(id);
    return id;
  }

  function startEntrance() {
    if (disposed) return;
    if (!isEnabled) {
      clearTimers();
      setState(MASCOT_STATES.HIDDEN);
      return;
    }
    if (entrancePlayed) return;
    entrancePlayed = true;

    clearTimers();
    seqId += 1;
    const mySeq = seqId;

    if (isReducedMotion) {
      setState(MASCOT_STATES.HANGING_IDLE);
      return;
    }

    setState(MASCOT_STATES.DESCENDING);
    schedule(() => {
      setState(MASCOT_STATES.SETTLING);
      schedule(() => {
        setState(MASCOT_STATES.WINKING);
        schedule(() => {
          setState(MASCOT_STATES.HANGING_IDLE);
        }, MASCOT_TIMINGS.WINKING_MS, mySeq);
      }, MASCOT_TIMINGS.SETTLING_MS, mySeq);
    }, MASCOT_TIMINGS.DESCENDING_MS, mySeq);
  }

  function finishReveal(mySeq, outcome) {
    if (outcome === 'error') {
      setState(MASCOT_STATES.ERROR);
      schedule(() => {
        setState(MASCOT_STATES.RETURNING_TO_IDLE);
        schedule(() => {
          setState(MASCOT_STATES.HANGING_IDLE);
        }, MASCOT_TIMINGS.RETURNING_TO_IDLE_MS, mySeq);
      }, MASCOT_TIMINGS.ERROR_HOLD_MS, mySeq);
      return;
    }

    setState(MASCOT_STATES.REVEALING_RESULT);
    schedule(() => {
      setState(MASCOT_STATES.RETURNING_TO_IDLE);
      schedule(() => {
        setState(MASCOT_STATES.HANGING_IDLE);
      }, MASCOT_TIMINGS.RETURNING_TO_IDLE_MS, mySeq);
    }, MASCOT_TIMINGS.REVEALING_RESULT_MS, mySeq);
  }

  function startExecution(runId) {
    if (disposed) return;
    activeRunId = runId;
    executionSettled = false;
    executionOutcome = null;

    if (!isEnabled) {
      setState(MASCOT_STATES.HIDDEN);
      return;
    }

    clearTimers();
    seqId += 1;
    const mySeq = seqId;
    entrancePlayed = true;

    if (isReducedMotion) {
      setState(MASCOT_STATES.AWAITING_RESULT);
      return;
    }

    setState(MASCOT_STATES.PREPARING_SHOT);
    schedule(() => {
      setState(MASCOT_STATES.SHOOTING);
      schedule(() => {
        setState(MASCOT_STATES.WEB_EXPANDING);
        schedule(() => {
          if (executionSettled) {
            finishReveal(mySeq, executionOutcome);
          } else {
            setState(MASCOT_STATES.AWAITING_RESULT);
          }
        }, MASCOT_TIMINGS.WEB_EXPANDING_MS, mySeq);
      }, MASCOT_TIMINGS.SHOOTING_MS, mySeq);
    }, MASCOT_TIMINGS.PREPARING_SHOT_MS, mySeq);
  }

  function completeExecution(runId, { ok = true } = {}) {
    if (disposed || runId !== activeRunId) return;
    executionSettled = true;
    executionOutcome = ok ? 'success' : 'error';

    if (!isEnabled) return;

    if (isReducedMotion) {
      setState(MASCOT_STATES.HANGING_IDLE);
      return;
    }

    if (state === MASCOT_STATES.AWAITING_RESULT) {
      clearTimers();
      seqId += 1;
      finishReveal(seqId, executionOutcome);
    }
  }

  function cancelExecution(runId) {
    if (disposed) return;
    if (runId && activeRunId && runId !== activeRunId) return;
    executionSettled = true;
    executionOutcome = 'cancelled';

    if (!isEnabled) return;

    clearTimers();
    seqId += 1;
    const mySeq = seqId;

    if (isReducedMotion) {
      setState(MASCOT_STATES.HANGING_IDLE);
      return;
    }

    setState(MASCOT_STATES.CANCELLED);
    schedule(() => {
      setState(MASCOT_STATES.RETURNING_TO_IDLE);
      schedule(() => {
        setState(MASCOT_STATES.HANGING_IDLE);
      }, MASCOT_TIMINGS.RETURNING_TO_IDLE_MS, mySeq);
    }, MASCOT_TIMINGS.CANCELLED_HOLD_MS, mySeq);
  }

  function updatePreferences({ reducedMotion: nextReduced, enabled: nextEnabled }) {
    if (typeof nextReduced === 'boolean') isReducedMotion = nextReduced;
    if (typeof nextEnabled === 'boolean') isEnabled = nextEnabled;

    if (!isEnabled) {
      clearTimers();
      seqId += 1;
      setState(MASCOT_STATES.HIDDEN);
      return;
    }

    if (state === MASCOT_STATES.HIDDEN && entrancePlayed) {
      setState(MASCOT_STATES.HANGING_IDLE);
    } else if (state === MASCOT_STATES.HIDDEN && !entrancePlayed) {
      startEntrance();
    }
  }

  function dispose() {
    disposed = true;
    clearTimers();
    seqId += 1;
    activeRunId = null;
  }

  return {
    getState: () => state,
    startEntrance,
    startExecution,
    completeExecution,
    cancelExecution,
    updatePreferences,
    dispose,
  };
}
