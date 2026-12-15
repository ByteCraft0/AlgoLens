/**
 * @file adaptiveLoadingEngine.js
 * Application-wide Adaptive Loading Engine (P07.4).
 * Implements the 5 loading levels (0: Instant, 1: Micro, 2: Structural, 3: Execution, 4: Recovery)
 * and 9 unified operation lifecycle states without ever fabricating progress percentages.
 */

export const LOADING_LEVELS = Object.freeze({
  INSTANT: 0, // < 150ms: no loading UI
  MICRO: 1, // >= 150ms: component/button-level indicator
  STRUCTURAL: 2, // >= 420ms: destination-specific skeleton
  EXECUTION: 3, // runtime init, compile, run, benchmark, submit
  RECOVERY: 4, // failed, cancelled, or timed-out with retry
});

export const OPERATION_STATES = Object.freeze({
  IDLE: 'idle',
  SCHEDULED: 'scheduled',
  LOADING: 'loading',
  INITIALIZING: 'initializing',
  PROCESSING: 'processing',
  COMPLETED: 'completed',
  FAILED: 'failed',
  CANCELLED: 'cancelled',
  TIMED_OUT: 'timed_out',
});

export const ADAPTIVE_THRESHOLDS = Object.freeze({
  SILENT_MS: 150,
  STRUCTURAL_MS: 420,
});

let opSeq = 0;

export function createOperationId(category = 'op') {
  opSeq += 1;
  return `${category}-${Date.now()}-${opSeq}`;
}

export function createAdaptiveLoadingStore() {
  const operations = new Map();
  const listeners = new Set();

  function emit() {
    const snapshot = getSnapshot();
    for (const fn of listeners) {
      try {
        fn(snapshot);
      } catch {
        // Ignore subscriber errors
      }
    }
  }

  function startOperation({
    operationId = createOperationId('op'),
    category = 'general',
    level = LOADING_LEVELS.MICRO,
    stage = 'Starting...',
    cancellable = false,
    onCancel = null,
    onRetry = null,
    initialState = OPERATION_STATES.SCHEDULED,
  } = {}) {
    const now = Date.now();
    const record = {
      operationId,
      category,
      level,
      state: initialState,
      stage,
      startTime: now,
      updatedAt: now,
      elapsedMs: 0,
      progress: null, // Strictly null unless genuine progress is reported
      progressAvailable: false,
      cancellable: Boolean(cancellable),
      onCancel: typeof onCancel === 'function' ? onCancel : null,
      onRetry: typeof onRetry === 'function' ? onRetry : null,
      errorCategory: null,
      errorMessage: null,
    };
    operations.set(operationId, record);
    emit();
    return operationId;
  }

  function updateOperation(operationId, patch = {}) {
    const existing = operations.get(operationId);
    if (!existing) return null;
    // Prevent stale updates after terminal states unless explicitly resetting to SCHEDULED/LOADING
    const isTerminal =
      existing.state === OPERATION_STATES.COMPLETED ||
      existing.state === OPERATION_STATES.CANCELLED;
    if (isTerminal && patch.state !== OPERATION_STATES.LOADING && patch.state !== OPERATION_STATES.SCHEDULED) {
      return existing;
    }

    const now = Date.now();
    const hasProgress = typeof patch.progress === 'number' && Number.isFinite(patch.progress);
    const next = {
      ...existing,
      ...patch,
      updatedAt: now,
      elapsedMs: Math.max(0, now - existing.startTime),
      progress: hasProgress ? Math.max(0, Math.min(100, patch.progress)) : existing.progress,
      progressAvailable: hasProgress ? true : existing.progressAvailable,
    };
    operations.set(operationId, next);
    emit();
    return next;
  }

  function completeOperation(operationId, stage = 'Completed') {
    const res = updateOperation(operationId, {
      state: OPERATION_STATES.COMPLETED,
      stage,
      progress: operations.get(operationId)?.progressAvailable ? 100 : null,
    });
    return res;
  }

  function failOperation(operationId, { errorCategory = 'RUNTIME_ERROR', errorMessage = 'Operation failed.', timedOut = false } = {}) {
    return updateOperation(operationId, {
      state: timedOut ? OPERATION_STATES.TIMED_OUT : OPERATION_STATES.FAILED,
      level: LOADING_LEVELS.RECOVERY,
      stage: timedOut ? 'Timed out' : 'Failed',
      errorCategory,
      errorMessage,
    });
  }

  function cancelOperation(operationId) {
    const existing = operations.get(operationId);
    if (!existing) return null;
    try {
      existing.onCancel?.();
    } catch {
      // Ignore cancel handler errors
    }
    const next = {
      ...existing,
      state: OPERATION_STATES.CANCELLED,
      stage: 'Cancelled',
      updatedAt: Date.now(),
      elapsedMs: Math.max(0, Date.now() - existing.startTime),
    };
    operations.set(operationId, next);
    emit();
    return next;
  }

  function clearOperation(operationId) {
    if (operations.delete(operationId)) {
      emit();
    }
  }

  function clearByCategory(category) {
    let changed = false;
    for (const [id, op] of operations.entries()) {
      if (op.category === category) {
        operations.delete(id);
        changed = true;
      }
    }
    if (changed) emit();
  }

  function clearAll() {
    if (operations.size > 0) {
      operations.clear();
      emit();
    }
  }

  function getOperation(operationId) {
    return operations.get(operationId) || null;
  }

  function getSnapshot() {
    const list = Array.from(operations.values());
    const active = list.filter(
      (op) =>
        op.state === OPERATION_STATES.SCHEDULED ||
        op.state === OPERATION_STATES.LOADING ||
        op.state === OPERATION_STATES.INITIALIZING ||
        op.state === OPERATION_STATES.PROCESSING
    );
    return {
      operations: list,
      activeCount: active.length,
      hasActive: active.length > 0,
    };
  }

  function subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }

  return {
    startOperation,
    updateOperation,
    completeOperation,
    failOperation,
    cancelOperation,
    clearOperation,
    clearByCategory,
    clearAll,
    getOperation,
    getSnapshot,
    subscribe,
  };
}

export const sharedAdaptiveLoadingStore = createAdaptiveLoadingStore();
