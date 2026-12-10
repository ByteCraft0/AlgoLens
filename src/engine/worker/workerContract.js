/**
 * @file workerContract.js
 * Typed/validated message contracts and thresholds for background Web Worker execution.
 * Only allows registered algorithm IDs (never arbitrary code execution).
 */

export const WorkerTaskType = Object.freeze({
  EXECUTE_SORTING: 'execute-sorting',
  COMPARE_SORTING: 'compare-sorting',
  CANCEL: 'cancel',
});

export const WorkerResponseType = Object.freeze({
  RESULT: 'result',
  ERROR: 'error',
  CANCELLED: 'cancelled',
});

export const WORKER_THRESHOLDS = Object.freeze({
  MIN_SORT_ARRAY_LENGTH: 24,
  MIN_COMPARE_ALGORITHMS: 4,
  MIN_COMPARE_ARRAY_LENGTH: 16,
  DEFAULT_TIMEOUT_MS: 8000,
  MAX_CONCURRENT_WORKERS: 1,
});

const VALID_TASK_TYPES = new Set(Object.values(WorkerTaskType));
const VALID_RESPONSE_TYPES = new Set(Object.values(WorkerResponseType));

/**
 * Determine whether a single sorting run benefits from worker offloading.
 */
export function shouldUseSortingWorker(inputLength) {
  return Number(inputLength) >= WORKER_THRESHOLDS.MIN_SORT_ARRAY_LENGTH;
}

/**
 * Determine whether a sorting comparison run benefits from worker offloading.
 */
export function shouldUseComparisonWorker(algorithmCount, inputLength) {
  return (
    Number(algorithmCount) >= WORKER_THRESHOLDS.MIN_COMPARE_ALGORITHMS ||
    Number(inputLength) >= WORKER_THRESHOLDS.MIN_COMPARE_ARRAY_LENGTH
  );
}

/**
 * Validate outbound worker request messages.
 * @param {any} msg
 * @returns {{ valid: boolean, error?: string }}
 */
export function validateWorkerRequest(msg) {
  if (!msg || typeof msg !== 'object') {
    return { valid: false, error: 'Worker request must be a non-null object.' };
  }
  if (typeof msg.requestId !== 'string' || !msg.requestId.trim()) {
    return { valid: false, error: 'Worker request requires a non-empty string requestId.' };
  }
  if (!VALID_TASK_TYPES.has(msg.type)) {
    return { valid: false, error: `Unsupported worker task type: ${String(msg.type)}` };
  }
  if (msg.type === WorkerTaskType.EXECUTE_SORTING) {
    if (!msg.payload || typeof msg.payload.algorithmId !== 'string' || !msg.payload.algorithmId.trim()) {
      return { valid: false, error: 'EXECUTE_SORTING requires a valid algorithmId.' };
    }
  }
  if (msg.type === WorkerTaskType.COMPARE_SORTING) {
    if (!msg.payload || !Array.isArray(msg.payload.adapterIds) || !Array.isArray(msg.payload.input)) {
      return { valid: false, error: 'COMPARE_SORTING requires adapterIds[] and input[].' };
    }
  }
  return { valid: true };
}

/**
 * Validate inbound worker response messages.
 * @param {any} msg
 * @returns {{ valid: boolean, error?: string }}
 */
export function validateWorkerResponse(msg) {
  if (!msg || typeof msg !== 'object') {
    return { valid: false, error: 'Malformed worker response.' };
  }
  if (typeof msg.requestId !== 'string' || !msg.requestId.trim()) {
    return { valid: false, error: 'Worker response missing requestId.' };
  }
  if (!VALID_RESPONSE_TYPES.has(msg.type)) {
    return { valid: false, error: `Unknown worker response type: ${String(msg.type)}` };
  }
  return { valid: true };
}
