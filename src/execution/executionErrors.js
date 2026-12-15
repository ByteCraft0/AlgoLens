/**
 * @file executionErrors.js
 * Normalized error categories and user-facing diagnostic messages for Browser-Native Execution (P07.6).
 */

export const EXECUTION_ERROR_CODES = Object.freeze({
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  UNSUPPORTED_RUNTIME: 'UNSUPPORTED_RUNTIME',
  RUNTIME_NOT_INSTALLED: 'RUNTIME_NOT_INSTALLED',
  INTEGRITY_ERROR: 'INTEGRITY_ERROR',
  STORAGE_QUOTA_EXCEEDED: 'STORAGE_QUOTA_EXCEEDED',
  TIMEOUT: 'TIMEOUT',
  CANCELLED: 'CANCELLED',
  COMPILE_ERROR: 'COMPILE_ERROR',
  RUNTIME_ERROR: 'RUNTIME_ERROR',
  NETWORK_ERROR: 'NETWORK_ERROR',
});

export class ExecutionError extends Error {
  constructor(message, code = EXECUTION_ERROR_CODES.RUNTIME_ERROR, details = null) {
    super(message);
    this.name = code === EXECUTION_ERROR_CODES.CANCELLED ? 'AbortError' : 'ExecutionError';
    this.code = code;
    this.details = details;
  }
}

export function normalizeExecutionError(
  err,
  fallbackMessage = 'Execution failed.'
) {
  const fallback =
    typeof fallbackMessage === 'string' &&
    fallbackMessage.trim()
      ? fallbackMessage.trim().slice(0, 400)
      : 'Execution failed.';

  let name;
  let code;
  let rawMessage;

  try {
    name = err?.name;
    code = err?.code;

    rawMessage =
      typeof err === 'string'
        ? err
        : err?.message;
  } catch {
    rawMessage = null;
  }

  const message =
    typeof rawMessage === 'string'
      ? rawMessage
          .replace(/\s+/g, ' ')
          .trim()
          .slice(0, 400)
      : '';

  if (
    name === 'AbortError' ||
    code === EXECUTION_ERROR_CODES.CANCELLED
  ) {
    return {
      code: EXECUTION_ERROR_CODES.CANCELLED,
      message:
        message || 'Execution was cancelled.',
    };
  }

  if (
    Object.values(EXECUTION_ERROR_CODES)
      .includes(code)
  ) {
    return {
      code,
      message: message || fallback,
    };
  }

  const lower = message.toLowerCase();

  if (
    name === 'TimeoutError' ||
    lower.includes('timed out') ||
    lower.includes('timeout') ||
    lower.includes('wall-clock limit')
  ) {
    return {
      code: EXECUTION_ERROR_CODES.TIMEOUT,
      message: message || fallback,
    };
  }

  if (
    lower.includes('integrity') ||
    lower.includes('sha-256')
  ) {
    return {
      code: EXECUTION_ERROR_CODES.INTEGRITY_ERROR,
      message: message || fallback,
    };
  }

  if (
    name === 'QuotaExceededError' ||
    lower.includes('quota')
  ) {
    return {
      code: EXECUTION_ERROR_CODES.STORAGE_QUOTA_EXCEEDED,
      message:
        'Browser storage quota exceeded. Remove unused cached runtimes in Runtime Manager.',
    };
  }

  if (
    lower.includes('network') ||
    lower.includes('failed to fetch') ||
    lower.includes('offline')
  ) {
    return {
      code: EXECUTION_ERROR_CODES.NETWORK_ERROR,
      message:
        'Download interrupted. Check your connection and retry.',
    };
  }

  return {
    code: EXECUTION_ERROR_CODES.RUNTIME_ERROR,
    message: message || fallback,
  };
}
