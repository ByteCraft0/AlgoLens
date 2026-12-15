import {
  EXECUTION_MODES,
  EXECUTION_STATUS,
} from '../execution/executionContract.js';

import {
  compareOutputs,
} from '../execution/submissionEngine.js';

export const DIFFERENTIAL_LIMITS = Object.freeze({
  MAX_CASES: 20,
  MAX_INPUT_BYTES: 4096,
});

const COMPARISON_MODES = new Set([
  'exact',
  'trim-trailing',
  'normalize-whitespace',
  'numeric-tolerance',
]);

function isRecord(value) {
  return Boolean(
    value &&
    typeof value === 'object' &&
    !Array.isArray(value)
  );
}

function emptyReport(message, requestedCases = 0) {
  return {
    ok: false,
    cancelled: false,
    completed: false,
    requestedCases,
    totalCases: 0,
    matchedCases: 0,
    mismatches: 0,
    executionFailures: 0,
    results: [],
    message,
  };
}

function prepareImplementation(value) {
  if (
    !isRecord(value) ||
    typeof value.languageId !== 'string' ||
    !value.languageId.trim() ||
    typeof value.entryFile !== 'string' ||
    !value.entryFile.trim()
  ) return null;

  const files = value.sourceFiles ??
    [{
      name: value.entryFile,
      content: value.source,
    }];

  if (
    !Array.isArray(files) ||
    files.length === 0 ||
    files.length > 20
  ) return null;

  const names = new Set();
  const sourceFiles = [];

  for (const file of files) {
    if (
      !isRecord(file) ||
      typeof file.name !== 'string' ||
      !file.name.trim() ||
      typeof file.content !== 'string' ||
      names.has(file.name)
    ) return null;

    names.add(file.name);

    sourceFiles.push({
      name: file.name,
      content: file.content,
    });
  }

  if (!names.has(value.entryFile)) return null;

  return {
    languageId: value.languageId,
    entryFile: value.entryFile,
    sourceFiles,
    label:
      typeof value.label === 'string' &&
      value.label.trim()
        ? value.label
        : 'Explicit Reference Implementation',
  };
}

function executionFailure(message) {
  return {
    ok: false,
    cancelled: false,
    stdout: '',
    error: message,
    executionDurationMs: null,
  };
}

function normalizeExecutionResult(result) {
  if (!isRecord(result)) {
    return executionFailure(
      'Execution returned an invalid response.'
    );
  }

  const cancelled =
    result.cancelled === true ||
    result.status === EXECUTION_STATUS.CANCELLED;

  const validOutput =
    typeof result.stdout === 'string';

  const ok =
    result.ok === true &&
    validOutput &&
    !cancelled;

  return {
    ok,
    cancelled,
    stdout: validOutput
      ? result.stdout
      : '',
    error:
      typeof result.error === 'string' &&
      result.error
        ? result.error
        : ok
          ? null
          : cancelled
            ? 'Execution cancelled.'
            : !validOutput
              ? 'Execution returned invalid output.'
              : 'Execution failed.',
    executionDurationMs:
      Number.isFinite(result.executionDurationMs) &&
      result.executionDurationMs >= 0
        ? result.executionDurationMs
        : null,
  };
}

async function executeImplementation(
  controller,
  implementation,
  stdin
) {
  try {
    const result = await controller.run({
      languageId: implementation.languageId,

      sourceFiles: implementation.sourceFiles.map(
        file => ({ ...file })
      ),

      entryFile: implementation.entryFile,
      stdin,
      mode: EXECUTION_MODES.RUN,
    });

    return normalizeExecutionResult(result);
  } catch (error) {
    if (error?.name === 'AbortError') {
      return {
        ...executionFailure(
          'Execution cancelled.'
        ),
        cancelled: true,
      };
    }

    return executionFailure(
      error instanceof Error
        ? error.message
        : 'Execution failed unexpectedly.'
    );
  }
}

export async function runDifferentialTest(
  options = {}
) {
  if (!isRecord(options)) {
    return emptyReport(
      'Invalid differential test configuration.'
    );
  }

  const {
    controller,
    candidate,
    reference,
    testInputs = [],
    comparisonMode = 'trim-trailing',
    tolerance = 1e-6,
    isCancelled = () => false,
  } = options;

  if (
    !controller ||
    typeof controller.run !== 'function'
  ) {
    return emptyReport(
      'Execution controller is unavailable.'
    );
  }

  const candidateSnapshot =
    prepareImplementation(candidate);

  const referenceSnapshot =
    prepareImplementation(reference);

  if (
    !candidateSnapshot ||
    !referenceSnapshot
  ) {
    return emptyReport(
      'Invalid candidate or reference implementation.'
    );
  }

  if (!COMPARISON_MODES.has(comparisonMode)) {
    return emptyReport(
      'Unsupported output comparison mode.'
    );
  }

  if (
    typeof tolerance !== 'number' ||
    !Number.isFinite(tolerance) ||
    tolerance < 0
  ) {
    return emptyReport(
      'Invalid numeric comparison tolerance.'
    );
  }

  if (typeof isCancelled !== 'function') {
    return emptyReport(
      'Invalid cancellation callback.'
    );
  }

  if (
    !Array.isArray(testInputs) ||
    testInputs.length === 0
  ) {
    return emptyReport(
      'At least one differential test input is required.'
    );
  }

  if (
    testInputs.length >
    DIFFERENTIAL_LIMITS.MAX_CASES
  ) {
    return emptyReport(
      `Differential testing supports at most ${DIFFERENTIAL_LIMITS.MAX_CASES} cases.`,
      testInputs.length
    );
  }

  const inputs = [];

  for (let index = 0;
       index < testInputs.length;
       index += 1) {
    const item = testInputs[index];

    if (
      !isRecord(item) ||
      typeof item.stdin !== 'string'
    ) {
      return emptyReport(
        `Differential input ${index + 1} is invalid.`,
        testInputs.length
      );
    }

    if (
      new TextEncoder().encode(item.stdin).length >
      DIFFERENTIAL_LIMITS.MAX_INPUT_BYTES
    ) {
      return emptyReport(
        `Differential input ${index + 1} exceeds the input byte limit.`,
        testInputs.length
      );
    }

    inputs.push({
      stdin: item.stdin,
      name:
        typeof item.name === 'string' &&
        item.name.trim()
          ? item.name.slice(0, 120)
          : `Seeded Case #${index + 1}`,
    });
  }

  const results = [];

  let matchedCases = 0;
  let mismatches = 0;
  let executionFailures = 0;
  let cancelled = false;

  function cancellationRequested() {
    try {
      return Boolean(isCancelled());
    } catch {
      // Failure to establish ownership is fail-closed.
      return true;
    }
  }

  for (let index = 0;
       index < inputs.length;
       index += 1) {
    if (cancellationRequested()) {
      cancelled = true;
      break;
    }

    const item = inputs[index];

    const candidateResult =
      await executeImplementation(
        controller,
        candidateSnapshot,
        item.stdin
      );

    if (
      cancellationRequested() ||
      candidateResult.cancelled
    ) {
      cancelled = true;
      break;
    }

    const referenceResult =
      await executeImplementation(
        controller,
        referenceSnapshot,
        item.stdin
      );

    if (
      cancellationRequested() ||
      referenceResult.cancelled
    ) {
      cancelled = true;
      break;
    }

    let matched = false;
    let outcome;
    let candidateOutput =
      candidateResult.stdout;

    let referenceOutput =
      referenceResult.stdout;

    if (
      !candidateResult.ok ||
      !referenceResult.ok
    ) {
      outcome = 'execution-failure';
      executionFailures += 1;
    } else {
      const comparison = compareOutputs(
        candidateResult.stdout,
        referenceResult.stdout,
        comparisonMode,
        tolerance
      );

      candidateOutput =
        comparison.actualOutput;

      referenceOutput =
        comparison.expectedOutput;

      matched = comparison.passed === true;

      if (matched) {
        outcome = 'match';
        matchedCases += 1;
      } else {
        outcome = 'mismatch';
        mismatches += 1;
      }
    }

    results.push({
      caseNumber: index + 1,
      name: item.name,
      stdin: item.stdin,
      matched,
      outcome,

      candidateOk: candidateResult.ok,
      referenceOk: referenceResult.ok,

      candidateOutput,
      referenceOutput,

      candidateError: candidateResult.error,
      referenceError: referenceResult.error,

      candidateDurationMs:
        candidateResult.executionDurationMs,

      referenceDurationMs:
        referenceResult.executionDurationMs,

      oracleLabel:
        referenceSnapshot.label,
    });
  }

  const completed =
    !cancelled &&
    results.length === inputs.length;

  const ok =
    completed &&
    mismatches === 0 &&
    executionFailures === 0;

  let message;

  if (cancelled) {
    message =
      `Differential testing cancelled after ${results.length} of ${inputs.length} completed cases.`;
  } else if (ok) {
    message =
      `All ${matchedCases} differential cases matched (${matchedCases} finite checks; not a formal proof).`;
  } else {
    message =
      `${matchedCases} matched, ${mismatches} mismatched, and ${executionFailures} execution failures across ${results.length} of ${inputs.length} cases.`;
  }

  return {
    ok,
    cancelled,
    completed,
    requestedCases: inputs.length,
    totalCases: results.length,
    matchedCases,
    mismatches,
    executionFailures,
    results,
    message,
  };
}