/**
 * @file executionContract.js
 * Versioned Hybrid Execution Request & Result Contract (P07.4).
 * Enforces strict input validation, filename safety (no path traversal),
 * and normalized result shapes with 'N/A' for unavailable measurements.
 */

import { HYBRID_EXECUTION_LIMITS } from './executionLimits.js';
import { EXECUTION_ERROR_CODES, ExecutionError } from './executionErrors.js';

export const EXECUTION_CONTRACT_VERSION = '1.0.0';

export const EXECUTION_MODES = Object.freeze({
  RUN: 'run',
  SUBMIT: 'submit',
  TRACE: 'trace',
});

export const EXECUTION_STATUS = Object.freeze({
  COMPLETED: 'completed',
  COMPILE_ERROR: 'compile_error',
  RUNTIME_ERROR: 'runtime_error',
  TIMEOUT: 'timeout',
  CANCELLED: 'cancelled',
  UNAVAILABLE: 'unavailable',
  FAILED: 'failed',
});

export const EXECUTION_LOCATION = Object.freeze({
  LOCAL: 'local',
  REMOTE: 'remote',
  NONE: 'none',
});

const VALID_LANGUAGES = new Set(['js-subset', 'python', 'c', 'cpp', 'java']);
const VALID_MODES = new Set([EXECUTION_MODES.RUN, EXECUTION_MODES.SUBMIT, EXECUTION_MODES.TRACE]);
const VALID_PREFERENCES = new Set(['auto', 'local', 'remote']);
const SAFE_FILENAME_REGEX = /^[A-Za-z0-9._-]{1,64}$/;
const SAFE_REQUEST_ID_REGEX = /^[A-Za-z0-9._-]{1,128}$/;

export const ALLOWED_EXTENSIONS_BY_LANGUAGE = Object.freeze({
  'js-subset': Object.freeze(['.js', '.mjs']),
  python: Object.freeze(['.py']),
  c: Object.freeze(['.c', '.h']),
  cpp: Object.freeze(['.cpp', '.cc', '.cxx', '.h', '.hpp', '.hh', '.hxx']),
  java: Object.freeze(['.java']),
});

export const SINGLE_FILE_ONLY_LANGUAGES = Object.freeze(new Set(['js-subset']));

let requestCounter = 0;

export function generateRequestId(prefix = 'exec') {
  requestCounter += 1;
  return `${prefix}-${Date.now()}-${requestCounter}`;
}

/**
 * Validates a single source filename and rejects path traversal, directory separators,
 * hidden dotfiles, or control characters.
 */
export function validateSourceFilename(filename) {
  const raw = String(filename || '').trim();
  if (!raw) {
    return { valid: false, reason: 'Filename cannot be empty.' };
  }
  if (raw.includes('..') || raw.includes('/') || raw.includes('\\') || raw.includes('\0')) {
    return { valid: false, reason: `Invalid filename "${raw}": path traversal and separators are not allowed.` };
  }
  if (raw.startsWith('.') || raw.startsWith('-')) {
    return { valid: false, reason: `Invalid filename "${raw}": hidden or flag-prefixed filenames are not allowed.` };
  }
  if (!SAFE_FILENAME_REGEX.test(raw)) {
    return {
      valid: false,
      reason: `Invalid filename "${raw}": only letters, numbers, '.', '_', and '-' (max ${HYBRID_EXECUTION_LIMITS.MAX_FILENAME_LENGTH} chars) are permitted.`,
    };
  }
  if (raw.length > HYBRID_EXECUTION_LIMITS.MAX_FILENAME_LENGTH) {
    return { valid: false, reason: 'Filename contains control characters or exceeds the filename limit.' };
  }
  return { valid: true, filename: raw };
}

/**
 * Sanitizes runtime configuration: only allows bounded safe educational options,
 * never arbitrary shell commands, compiler flags, filesystem paths, or env vars.
 */
function sanitizeRuntimeConfig(config) {
  if (!config || typeof config !== 'object') {
    return { standard: null, optimization: null };
  }
  const forbiddenKeys = ['command', 'shell', 'flags', 'compilerFlags', 'env', 'envVars', 'cwd', 'path', 'args'];
  for (const key of forbiddenKeys) {
    if (key in config && config[key] !== undefined && config[key] !== null) {
      throw new ExecutionError(
        `Unsupported runtime configuration field "${key}". Arbitrary flags, paths, and shell commands are not permitted.`,
        EXECUTION_ERROR_CODES.VALIDATION_ERROR
      );
    }
  }
  return {
    standard: typeof config.standard === 'string' ? config.standard.slice(0, 24) : null,
    remoteConsentGranted: Boolean(config.remoteConsentGranted),
  };
}

/**
 * Creates and validates a versioned execution request.
 */
export function createExecutionRequest(params = {}) {
  const requestId = typeof params.requestId === 'string' && params.requestId.trim()
    ? params.requestId.trim()
    : generateRequestId(params.mode === EXECUTION_MODES.SUBMIT ? 'sub' : 'run');
  if (!SAFE_REQUEST_ID_REGEX.test(requestId)) {
    throw new ExecutionError(
      'Invalid requestId: only alphanumeric characters, ".", "_", and "-" (max 128 chars) are permitted.',
      EXECUTION_ERROR_CODES.VALIDATION_ERROR
    );
  }

  const languageId = String(params.languageId || 'js-subset').trim();
  if (!VALID_LANGUAGES.has(languageId)) {
    throw new ExecutionError(
      `Unsupported language "${languageId}".`,
      EXECUTION_ERROR_CODES.UNSUPPORTED_RUNTIME
    );
  }

  const mode = String(params.mode || EXECUTION_MODES.RUN).trim();
  if (!VALID_MODES.has(mode)) {
    throw new ExecutionError(
      `Unsupported execution mode "${mode}".`,
      EXECUTION_ERROR_CODES.VALIDATION_ERROR
    );
  }

  const runtimePreference = VALID_PREFERENCES.has(params.runtimePreference)
    ? params.runtimePreference
    : 'auto';

  const rawFiles = Array.isArray(params.sourceFiles) && params.sourceFiles.length > 0
    ? params.sourceFiles
    : [{ name: params.entryFile || defaultEntryFilename(languageId), content: params.source ?? '' }];

  if (rawFiles.length > HYBRID_EXECUTION_LIMITS.MAX_FILES_PER_REQUEST) {
    throw new ExecutionError(
      `Too many source files (${rawFiles.length}). Maximum allowed is ${HYBRID_EXECUTION_LIMITS.MAX_FILES_PER_REQUEST}.`,
      EXECUTION_ERROR_CODES.VALIDATION_ERROR
    );
  }

  if (SINGLE_FILE_ONLY_LANGUAGES.has(languageId) && rawFiles.length > 1) {
    throw new ExecutionError(
      `Language "${languageId}" supports single-file execution only (${rawFiles.length} files provided).`,
      EXECUTION_ERROR_CODES.VALIDATION_ERROR
    );
  }

  const allowedExts = ALLOWED_EXTENSIONS_BY_LANGUAGE[languageId] || [];
  const seenNames = new Set();
  const encoder = new TextEncoder();

  const sourceFiles = rawFiles.map((f) => {
    const fnCheck = validateSourceFilename(f?.name);
    if (!fnCheck.valid) {
      throw new ExecutionError(fnCheck.reason, EXECUTION_ERROR_CODES.VALIDATION_ERROR);
    }
    const lowerName = fnCheck.filename.toLowerCase();
    if (seenNames.has(lowerName)) {
      throw new ExecutionError(
        `Duplicate source filename "${fnCheck.filename}" is not allowed.`,
        EXECUTION_ERROR_CODES.VALIDATION_ERROR
      );
    }
    seenNames.add(lowerName);

    if (!allowedExts.some((ext) => lowerName.endsWith(ext))) {
      throw new ExecutionError(
        `Unsupported file extension for "${fnCheck.filename}" in ${languageId} (allowed: ${allowedExts.join(', ')}).`,
        EXECUTION_ERROR_CODES.VALIDATION_ERROR
      );
    }

    const content = String(f?.content ?? '');
    if (encoder.encode(content).byteLength > HYBRID_EXECUTION_LIMITS.MAX_SOURCE_LENGTH) {
      throw new ExecutionError(
        `Source file "${fnCheck.filename}" exceeds the ${HYBRID_EXECUTION_LIMITS.MAX_SOURCE_LENGTH} byte limit.`,
        EXECUTION_ERROR_CODES.VALIDATION_ERROR
      );
    }
    return {
      name: fnCheck.filename,
      content,
    };
  });

  const projectSize = sourceFiles.reduce((total, file) => total + new TextEncoder().encode(file.content).byteLength, 0);
  if (projectSize > HYBRID_EXECUTION_LIMITS.MAX_PROJECT_SIZE) {
    throw new ExecutionError(
      `Project exceeds the ${HYBRID_EXECUTION_LIMITS.MAX_PROJECT_SIZE} byte total source limit.`,
      EXECUTION_ERROR_CODES.VALIDATION_ERROR
    );
  }

  const entryFileCheck = validateSourceFilename(params.entryFile || sourceFiles[0].name);
  if (!entryFileCheck.valid) {
    throw new ExecutionError(entryFileCheck.reason, EXECUTION_ERROR_CODES.VALIDATION_ERROR);
  }
  const entryFile = entryFileCheck.filename;
  if (!sourceFiles.some((f) => f.name === entryFile)) {
    throw new ExecutionError(
      `Entry file "${entryFile}" is not present in sourceFiles.`,
      EXECUTION_ERROR_CODES.VALIDATION_ERROR
    );
  }

  const stdin = String(params.stdin ?? params.rawInput ?? '');
  if (new TextEncoder().encode(stdin).byteLength > HYBRID_EXECUTION_LIMITS.MAX_INPUT_SIZE) {
    throw new ExecutionError(
      `Standard input exceeds the ${HYBRID_EXECUTION_LIMITS.MAX_INPUT_SIZE} character limit.`,
      EXECUTION_ERROR_CODES.VALIDATION_ERROR
    );
  }

  const rawTestCases = Array.isArray(params.testCases) ? params.testCases : [];
  if (rawTestCases.length > HYBRID_EXECUTION_LIMITS.MAX_TEST_CASES) {
    throw new ExecutionError(
      `Too many test cases (${rawTestCases.length}). Maximum allowed is ${HYBRID_EXECUTION_LIMITS.MAX_TEST_CASES}.`,
      EXECUTION_ERROR_CODES.VALIDATION_ERROR
    );
  }

  const testCases = rawTestCases.map((tc, idx) => ({
    name: String(tc?.name || `Test Case ${idx + 1}`).slice(0, 120),
    rawInput: String(tc?.rawInput ?? ''),
    expectedOutput: String(tc?.expectedOutput ?? '').slice(0, HYBRID_EXECUTION_LIMITS.MAX_OUTPUT_CHARS),
  }));
  if (testCases.some((testCase) => new TextEncoder().encode(testCase.rawInput).byteLength > HYBRID_EXECUTION_LIMITS.MAX_INPUT_SIZE)) {
    throw new ExecutionError(
      `Test case input exceeds the ${HYBRID_EXECUTION_LIMITS.MAX_INPUT_SIZE} character limit.`,
      EXECUTION_ERROR_CODES.VALIDATION_ERROR
    );
  }

  const runtimeConfig = sanitizeRuntimeConfig(params.runtimeConfig);

  return Object.freeze({
    contractVersion: EXECUTION_CONTRACT_VERSION,
    requestId,
    languageId,
    runtimePreference,
    sourceFiles,
    entryFile,
    stdin,
    mode,
    testCases,
    cancellationId: String(params.cancellationId || requestId),
    runtimeConfig,
  });
}

export function defaultEntryFilename(languageId) {
  switch (languageId) {
    case 'python':
      return 'main.py';
    case 'c':
      return 'main.c';
    case 'cpp':
      return 'main.cpp';
    case 'java':
      return 'Main.java';
    default:
      return 'main.js';
  }
}

/**
 * Normalizes any runtime/provider response into the unified P07.4 execution result contract.
 * Unavailable measurements are strictly set to 'N/A' — never fabricated.
 */
export function normalizeExecutionResult(raw = {}, meta = {}) {
  raw = raw && typeof raw === 'object' ? raw : {};
  meta = meta && typeof meta === 'object' ? meta : {};
  const stdoutStr =
    typeof raw.stdout === 'string'
      ? raw.stdout
      : Array.isArray(raw.output)
        ? raw.output.join('\n')
        : '';
  const stderrStr =
    typeof raw.stderr === 'string'
      ? raw.stderr
      : Array.isArray(raw.stderr)
        ? raw.stderr.join('\n')
        : '';

  const boundedStdout = stdoutStr.slice(0, HYBRID_EXECUTION_LIMITS.MAX_OUTPUT_CHARS);
  const boundedStderr = stderrStr.slice(0, HYBRID_EXECUTION_LIMITS.MAX_OUTPUT_CHARS);

  const outputLines = boundedStdout
    ? boundedStdout.split(/\r?\n/).filter((_, idx, arr) => idx < arr.length - 1 || arr[idx] !== '')
    : [];

  const cancelled =
    raw.cancelled === true ||
    raw.status === EXECUTION_STATUS.CANCELLED;

  const timeout =
    !cancelled &&
    (
      raw.timeout === true ||
      raw.timedOut === true ||
      raw.status === EXECUTION_STATUS.TIMEOUT
    );

  const suppliedStatus =
    Object.values(EXECUTION_STATUS)
      .includes(raw.status)
        ? raw.status
        : null;

  const ok =
    raw.ok === true &&
    !timeout &&
    !cancelled &&
    (
      suppliedStatus === null ||
      suppliedStatus === EXECUTION_STATUS.COMPLETED
    );

  let status;

  if (cancelled) {
    status = EXECUTION_STATUS.CANCELLED;
  } else if (timeout) {
    status = EXECUTION_STATUS.TIMEOUT;
  } else if (ok) {
    status = EXECUTION_STATUS.COMPLETED;
  } else if (
    suppliedStatus &&
    suppliedStatus !== EXECUTION_STATUS.COMPLETED
  ) {
    status = suppliedStatus;
  } else if (
    Array.isArray(raw.compilerDiagnostics) &&
    raw.compilerDiagnostics.length > 0
  ) {
    status = EXECUTION_STATUS.COMPILE_ERROR;
  } else {
    status = EXECUTION_STATUS.RUNTIME_ERROR;
  }

  return {
    contractVersion: EXECUTION_CONTRACT_VERSION,
    requestId: meta.requestId || raw.requestId || 'unknown',
    languageId: meta.languageId || raw.languageId || 'js-subset',
    status,
    ok,
    stdout: boundedStdout,
    stderr: boundedStderr,
    output: outputLines,
    compilerDiagnostics: Array.isArray(raw.compilerDiagnostics)
      ? raw.compilerDiagnostics.slice(0, HYBRID_EXECUTION_LIMITS.MAX_DIAGNOSTICS)
      : [],
    runtimeDiagnostics: Array.isArray(raw.runtimeDiagnostics)
      ? raw.runtimeDiagnostics
      : raw.error
        ? [String(raw.error)]
        : [],
    error: raw.error || null,
    exitCode: typeof raw.exitCode === 'number' ? raw.exitCode : ok ? 0 : 'N/A',
    timeout,
    cancelled,
    cancellationConfirmed: cancelled && raw.cancellationConfirmed === true,
    compileDurationMs: typeof raw.compileDurationMs === 'number' ? raw.compileDurationMs : 'N/A',
    executionDurationMs:
      typeof raw.executionDurationMs === 'number'
        ? raw.executionDurationMs
        : typeof raw.durationMs === 'number'
          ? raw.durationMs
          : 'N/A',
    memoryUsageBytes: typeof raw.memoryUsageBytes === 'number' ? raw.memoryUsageBytes : 'N/A',
    testResults: raw.testResults || null,
    runtimeName: meta.runtimeName || raw.runtimeName || 'Unknown Runtime',
    runtimeVersion: meta.runtimeVersion || raw.runtimeVersion || 'N/A',
    languageStandard: meta.languageStandard || raw.languageStandard || 'N/A',
    executionLocation: meta.executionLocation || raw.executionLocation || EXECUTION_LOCATION.NONE,
    totalDurationMs: typeof raw.totalDurationMs === 'number' ? raw.totalDurationMs : 'N/A',
    trace: raw.trace || null,
    // Compatibility fields for existing JS & Python UI consumers
    events: raw.events || raw.trace?.events || [],
    durationMs:
      typeof raw.executionDurationMs === 'number'
        ? raw.executionDurationMs
        : typeof raw.durationMs === 'number'
          ? raw.durationMs
          : 0,
    pythonVersion: raw.pythonVersion || null,
    initDurationMs: typeof raw.initDurationMs === 'number' ? raw.initDurationMs : null,
  };
}
