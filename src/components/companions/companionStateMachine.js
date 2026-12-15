/**
 * @file companionStateMachine.js
 * Deterministic, priority-aware behaviour state machine for AlgoLens Companions.
 */

export const COMPANION_STATES = Object.freeze({
  IDLE: 'Idle',
  WALKING: 'Walking',
  SITTING: 'Sitting',
  SLEEPING: 'Sleeping',
  CURIOUS: 'Curious',
  THINKING: 'Thinking',
  CELEBRATING: 'Celebrating',
  CLICK_REACTION: 'ClickReaction',
  ARRIVAL: 'Arrival',
  ERROR_RECOVERY: 'ErrorRecovery',
});

export const COMPANION_STATE_PRIORITY = Object.freeze({
  [COMPANION_STATES.IDLE]: 1,
  [COMPANION_STATES.WALKING]: 1,
  [COMPANION_STATES.SITTING]: 1,
  [COMPANION_STATES.SLEEPING]: 1,
  [COMPANION_STATES.CURIOUS]: 2,
  [COMPANION_STATES.THINKING]: 2,
  [COMPANION_STATES.ARRIVAL]: 3,
  [COMPANION_STATES.CLICK_REACTION]: 4,
  [COMPANION_STATES.ERROR_RECOVERY]: 4,
  [COMPANION_STATES.CELEBRATING]: 5,
});

export const COMPANION_STATE_DURATIONS_MS = Object.freeze({
  [COMPANION_STATES.WALKING]: 2600,
  [COMPANION_STATES.SITTING]: 3400,
  [COMPANION_STATES.SLEEPING]: 4600,
  [COMPANION_STATES.CURIOUS]: 1800,
  [COMPANION_STATES.THINKING]: 2200,
  [COMPANION_STATES.ARRIVAL]: 1100,
  [COMPANION_STATES.CLICK_REACTION]: 1200,
  [COMPANION_STATES.ERROR_RECOVERY]: 1800,
  [COMPANION_STATES.CELEBRATING]: 1600,
});

/**
 * Checks whether a requested behaviour state is permitted by the user's preferences
 * and the selected animal's supported behaviours.
 */
export function isBehaviourPermitted(nextState, prefs = {}, supportedBehaviours = null) {
  if (prefs.companionEnabled === false || prefs.companionIntensity === 'off') {
    return false;
  }
  if (
    Array.isArray(supportedBehaviours) &&
    nextState !== COMPANION_STATES.ARRIVAL &&
    nextState !== COMPANION_STATES.ERROR_RECOVERY &&
    !supportedBehaviours.includes(nextState)
  ) {
    return false;
  }
  switch (nextState) {
    case COMPANION_STATES.IDLE:
      return prefs.companionIdleEnabled !== false;
    case COMPANION_STATES.WALKING:
      return prefs.companionWalkingEnabled !== false && !prefs.reducedMotion;
    case COMPANION_STATES.SLEEPING:
      return prefs.companionSleepingEnabled !== false;
    case COMPANION_STATES.CURIOUS:
      return prefs.companionHoverReactionsEnabled !== false;
    case COMPANION_STATES.CLICK_REACTION:
      return prefs.companionClickReactionsEnabled !== false;
    case COMPANION_STATES.ARRIVAL:
      return prefs.companionNavigationReactionsEnabled !== false;
    case COMPANION_STATES.CELEBRATING:
    case COMPANION_STATES.ERROR_RECOVERY:
      return (
        prefs.companionExecutionReactionsEnabled !== false ||
        prefs.companionAchievementReactionsEnabled !== false
      );
    case COMPANION_STATES.SITTING:
    case COMPANION_STATES.THINKING:
      return true;
    default:
      return true;
  }
}

export function createCompanionController({
  onStateChange,
  preferences = {},
  supportedBehaviours = null,
} = {}) {
  let state = COMPANION_STATES.IDLE;
  let seqId = 0;
  let timer = null;
  let disposed = false;
  let prefs = { ...preferences };
  let supported = supportedBehaviours;

  function clearTimer() {
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
  }

  function emitState(next) {
    if (disposed || state === next) return;
    state = next;
    onStateChange?.(state);
  }

  function trigger(nextState, { force = false, durationMs = null } = {}) {
    if (disposed) return false;
    if (!isBehaviourPermitted(nextState, prefs, supported)) {
      if (nextState !== COMPANION_STATES.IDLE) return false;
      emitState(COMPANION_STATES.IDLE);
      return true;
    }

    const currentPrio = COMPANION_STATE_PRIORITY[state] || 1;
    const nextPrio = COMPANION_STATE_PRIORITY[nextState] || 1;
    if (!force && state !== COMPANION_STATES.IDLE && nextPrio < currentPrio) {
      return false;
    }

    clearTimer();
    seqId += 1;
    const mySeq = seqId;
    emitState(nextState);

    if (nextState !== COMPANION_STATES.IDLE) {
      const waitMs =
        typeof durationMs === 'number'
          ? durationMs
          : COMPANION_STATE_DURATIONS_MS[nextState] || 1600;
      timer = setTimeout(() => {
        timer = null;
        if (disposed || seqId !== mySeq) return;
        emitState(COMPANION_STATES.IDLE);
      }, waitMs);
    }
    return true;
  }

  function updatePreferences(nextPrefs, nextSupported = supported) {
    prefs = { ...prefs, ...nextPrefs };
    supported = nextSupported;
    if (prefs.companionEnabled === false || prefs.companionIntensity === 'off') {
      clearTimer();
      seqId += 1;
      emitState(COMPANION_STATES.IDLE);
      return;
    }
    if (!isBehaviourPermitted(state, prefs, supported)) {
      clearTimer();
      seqId += 1;
      emitState(COMPANION_STATES.IDLE);
    }
  }

  function dispose() {
    disposed = true;
    clearTimer();
    seqId += 1;
  }

  return {
    getState: () => state,
    trigger,
    updatePreferences,
    dispose,
  };
}
