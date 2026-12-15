/**
 * @file mascotStateMachine.js
 * Centralized, interrupt-safe animation state machine for WebByte (Developer Studio).
 * Connects route entry, route exit, click pendulum, and real code execution lifecycle
 * without ever blocking or delaying navigation or execution.
 */

export const MASCOT_STATES = Object.freeze({
  HIDDEN: 'Hidden',
  DESCENDING: 'Descending',
  SETTLING: 'Settling',
  WINKING: 'Winking',
  HANGING_IDLE: 'HangingIdle',
  CLICK_SWING: 'ClickSwing',
  EXITING: 'Exiting',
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
  DESCENDING_MS: 4700,
  SETTLING_MS: 650,
  WINKING_MS: 380,
  EXITING_MS: 2100,
  CLICK_SWING_MS: 2100,
  PREPARING_SHOT_MS: 140,
  SHOOTING_MS: 160,
  WEB_EXPANDING_MS: 300,
  REVEALING_RESULT_MS: 280,
  RETURNING_TO_IDLE_MS: 220,
  CANCELLED_HOLD_MS: 240,
  ERROR_HOLD_MS: 320,
});

const SPEED_MULTIPLIERS = {
  fast: 0.65,
  balanced: 1,
  cinematic: 1.28,
};

export function getScaledMascotDuration(baseMs, speed = 'balanced') {
  const factor =
    Object.hasOwn(SPEED_MULTIPLIERS, speed)
      ? SPEED_MULTIPLIERS[speed]
      : 1;

  const duration =
    typeof baseMs === 'number' &&
    Number.isFinite(baseMs)
      ? Math.max(0, baseMs)
      : 0;

  return Math.round(duration * factor);
}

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
export function createMascotController({
  onStateChange,
  onSwingBoost,
  reducedMotion = false,
  enabled = false,
  entranceEnabled = true,
  exitEnabled = true,
  clickSwingEnabled = true,
  idleEnabled = true,
  executionWebEnabled = true,
  intensity = 'standard',
  speed = 'balanced',
} = {}) {
  let state = MASCOT_STATES.HIDDEN;
  let seqId = 0;
  let swingCount = 0;
  let activeRunId = null;
  let executionSettled = false;
  let executionOutcome = null; // 'success' | 'error' | 'cancelled'
  let entrancePlayed = false;
  let disposed = false;
  let isReducedMotion = Boolean(reducedMotion);
  let isEnabled = Boolean(enabled);
  let isEntranceEnabled = Boolean(entranceEnabled);
  let isExitEnabled = Boolean(exitEnabled);
  let isClickSwingEnabled = Boolean(clickSwingEnabled);
  let isIdleEnabled = Boolean(idleEnabled);
  let isExecutionWebEnabled = Boolean(executionWebEnabled);
  let currentIntensity = intensity || 'standard';
  let currentSpeed = speed || 'balanced';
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
    if (
      disposed ||
      seqId !== expectedSeq
    ) return null;

    const id = setTimeout(() => {
      timers.delete(id);
      if (disposed || seqId !== expectedSeq) return;
      fn();
    }, delayMs);
    timers.add(id);
    return id;
  }

  function scaled(ms) {
    return getScaledMascotDuration(ms, currentSpeed);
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

    if (isReducedMotion || !isEntranceEnabled) {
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
    }, scaled(MASCOT_TIMINGS.DESCENDING_MS), mySeq);
  }

  function startExit() {
    if (disposed) return 0;

    activeRunId = null;
    executionSettled = true;
    executionOutcome = null;

    clearTimers();
    seqId += 1;
    const mySeq = seqId;

    if (!isEnabled || !isExitEnabled || isReducedMotion || state === MASCOT_STATES.HIDDEN) {
      setState(MASCOT_STATES.HIDDEN);
      return 0;
    }

    const duration = scaled(MASCOT_TIMINGS.EXITING_MS);
    setState(MASCOT_STATES.EXITING);
    schedule(() => {
      setState(MASCOT_STATES.HIDDEN);
    }, duration, mySeq);
    return duration;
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
    if (
      disposed ||
      runId == null ||
      state === MASCOT_STATES.EXITING
    ) return;

    if (
      activeRunId === runId &&
      !executionSettled
    ) return;

    activeRunId = runId;
    executionSettled = false;
    executionOutcome = null;

    if (!isEnabled) {
      setState(MASCOT_STATES.HIDDEN);
      return;
    }

    if (!isExecutionWebEnabled) {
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
    if (
      disposed ||
      activeRunId === null ||
      runId !== activeRunId ||
      executionSettled ||
      state === MASCOT_STATES.EXITING
    ) return;
    executionSettled = true;
    executionOutcome = ok ? 'success' : 'error';

    if (!isEnabled || !isExecutionWebEnabled) return;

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
    if (
      disposed ||
      activeRunId === null ||
      executionSettled ||
      state === MASCOT_STATES.EXITING
    ) return;

    if (
      runId != null &&
      runId !== activeRunId
    ) return;
    executionSettled = true;
    executionOutcome = 'cancelled';

    if (!isEnabled || !isExecutionWebEnabled) return;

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

  function triggerClickSwing() {
    if (disposed || !isEnabled || !isClickSwingEnabled) return false;
    if (
      state !== MASCOT_STATES.HANGING_IDLE &&
      state !== MASCOT_STATES.WINKING &&
      state !== MASCOT_STATES.SETTLING &&
      state !== MASCOT_STATES.CLICK_SWING &&
      state !== MASCOT_STATES.RETURNING_TO_IDLE
    ) {
      return false;
    }
    if (isReducedMotion || currentIntensity === 'minimal') return false;

    clearTimers();
    seqId += 1;
    swingCount += 1;
    const mySeq = seqId;
    if (state === MASCOT_STATES.CLICK_SWING) {
      onSwingBoost?.(swingCount);
    } else {
      setState(MASCOT_STATES.CLICK_SWING);
      onSwingBoost?.(swingCount);
    }
    schedule(() => {
      setState(MASCOT_STATES.HANGING_IDLE);
    }, scaled(MASCOT_TIMINGS.CLICK_SWING_MS), mySeq);
    return true;
  }

  function updatePreferences({
    reducedMotion: nextReduced,
    enabled: nextEnabled,
    entranceEnabled: nextEntrance,
    exitEnabled: nextExit,
    clickSwingEnabled: nextClickSwing,
    idleEnabled: nextIdle,
    executionWebEnabled: nextExecWeb,
    intensity: nextIntensity,
    speed: nextSpeed,
  } = {}) {
    if (disposed) return;
    if (typeof nextReduced === 'boolean') isReducedMotion = nextReduced;
    if (typeof nextEnabled === 'boolean') isEnabled = nextEnabled;
    if (typeof nextEntrance === 'boolean') isEntranceEnabled = nextEntrance;
    if (typeof nextExit === 'boolean') isExitEnabled = nextExit;
    if (typeof nextClickSwing === 'boolean') isClickSwingEnabled = nextClickSwing;
    if (typeof nextIdle === 'boolean') isIdleEnabled = nextIdle;
    if (typeof nextExecWeb === 'boolean') isExecutionWebEnabled = nextExecWeb;
    if (typeof nextIntensity === 'string') currentIntensity = nextIntensity;
    if (typeof nextSpeed === 'string') currentSpeed = nextSpeed;

    if (!isEnabled) {
      clearTimers();
      seqId += 1;
      setState(MASCOT_STATES.HIDDEN);
      return;
    }

    const entranceActive =
      state === MASCOT_STATES.DESCENDING ||
      state === MASCOT_STATES.SETTLING ||
      state === MASCOT_STATES.WINKING;

    const executionAnimationActive =
      state === MASCOT_STATES.PREPARING_SHOT ||
      state === MASCOT_STATES.SHOOTING ||
      state === MASCOT_STATES.WEB_EXPANDING ||
      state === MASCOT_STATES.AWAITING_RESULT ||
      state === MASCOT_STATES.REVEALING_RESULT ||
      state === MASCOT_STATES.RETURNING_TO_IDLE ||
      state === MASCOT_STATES.ERROR ||
      state === MASCOT_STATES.CANCELLED;

    if (
      state === MASCOT_STATES.EXITING &&
      (isReducedMotion || !isExitEnabled)
    ) {
      clearTimers();
      seqId += 1;
      setState(MASCOT_STATES.HIDDEN);
      return;
    }

    if (
      isReducedMotion ||
      (entranceActive && !isEntranceEnabled) ||
      (
        state === MASCOT_STATES.CLICK_SWING &&
        (
          !isClickSwingEnabled ||
          currentIntensity === 'minimal'
        )
      ) ||
      (
        executionAnimationActive &&
        !isExecutionWebEnabled
      )
    ) {
      clearTimers();
      seqId += 1;
      entrancePlayed = true;

      const awaiting =
        isExecutionWebEnabled &&
        activeRunId !== null &&
        !executionSettled;

      setState(
        awaiting
          ? MASCOT_STATES.AWAITING_RESULT
          : MASCOT_STATES.HANGING_IDLE
      );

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
    isIdleEnabled: () => isIdleEnabled,
    startEntrance,
    startExit,
    triggerClickSwing,
    startExecution,
    completeExecution,
    cancelExecution,
    updatePreferences,
    dispose,
  };
}
