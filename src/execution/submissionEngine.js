/**
 * @file submissionEngine.js
 * Evaluates a program against a compatible test specification using the unified execution controller.
 * Never fabricates pass results when no test cases exist.
 */

import { EXECUTION_MODES, EXECUTION_STATUS } from './executionContract.js';
import { HYBRID_EXECUTION_LIMITS } from './executionLimits.js';

export function compareOutputs(actualRaw, expectedRaw, mode = 'trim-trailing', tolerance = 1e-6) {
  const actualNorm = String(actualRaw ?? '').replace(/\r\n/g, '\n');
  const expectedNorm = String(expectedRaw ?? '').replace(/\r\n/g, '\n');

  if (mode === 'exact') {
    return { passed: actualNorm === expectedNorm, actualOutput: actualNorm, expectedOutput: expectedNorm };
  }
  if (mode === 'normalize-whitespace') {
    const a = actualNorm.trim().replace(/\s+/g, ' ');
    const e = expectedNorm.trim().replace(/\s+/g, ' ');
    return { passed: a === e, actualOutput: a, expectedOutput: e };
  }
  if (mode === 'numeric-tolerance') {
    const aTokens = actualNorm.trim().split(/\s+/).filter(Boolean);
    const eTokens = expectedNorm.trim().split(/\s+/).filter(Boolean);
    if (aTokens.length !== eTokens.length) {
      return { passed: false, actualOutput: actualNorm.trim(), expectedOutput: expectedNorm.trim() };
    }
    const tol = typeof tolerance === 'number' && Number.isFinite(tolerance) ? Math.max(0, tolerance) : 1e-6;
    const ok = aTokens.every((tok, idx) => {
      const aNum = Number(tok);
      const eNum = Number(eTokens[idx]);
      if (Number.isFinite(aNum) && Number.isFinite(eNum)) {
        return Math.abs(aNum - eNum) <= tol;
      }
      return tok === eTokens[idx];
    });
    return { passed: ok, actualOutput: actualNorm.trim(), expectedOutput: expectedNorm.trim() };
  }

  // Ignore trailing whitespace while preserving leading whitespace.
  const a = actualNorm.trimEnd();
  const e = expectedNorm.trimEnd();
  return { passed: a === e, actualOutput: a, expectedOutput: e };
}

export async function evaluateSubmission({
  controller,
  languageId,
  sourceFiles,
  entryFile,
  testCases = [],
  runtimeConfig = {},
  isCancelled = () => false,
}) {
  if (
    typeof controller?.run !== 'function' ||
    !Array.isArray(testCases) ||
    testCases.length === 0
  ) {
    return {
      supported: false,
      allPassed: false,
      passedCount: 0,
      totalCount: 0,
      results: [],
      message: 'No automated test suite is attached to this file. Use Run to execute with custom input.',
    };
  }

  const invalidReport = (message) => ({
    supported: false,
    allPassed: false,
    cancelled: false,
    passedCount: 0,
    totalCount: testCases.length,
    results: [],
    message,
  });

  if (testCases.length > HYBRID_EXECUTION_LIMITS.MAX_TEST_CASES) {
    return invalidReport(
      `Test suite exceeds the ${HYBRID_EXECUTION_LIMITS.MAX_TEST_CASES}-case execution limit.`
    );
  }

  if (
    testCases.some(tc =>
      !tc || typeof tc !== 'object' || Array.isArray(tc)
    )
  ) {
    return invalidReport('Invalid test case definition.');
  }

  const results = [];
  let passedCount = 0;
  let cancelled = false;

  for (let i = 0; i < testCases.length; i += 1) {
    if (isCancelled()) {
      cancelled = true;
      break;
    }
    const tc = testCases[i];
    const stdinValue = tc.stdin !== undefined ? tc.stdin : (tc.rawInput || '');
    let res;

    try {
      res = await controller.run({
        languageId,
        sourceFiles,
        entryFile,
        stdin: stdinValue,
        mode: EXECUTION_MODES.RUN,
        runtimeConfig,
      });
    } catch (err) {
      res = {
        ok: false,
        cancelled: err?.name === 'AbortError',
        status: err?.name === 'AbortError'
          ? EXECUTION_STATUS.CANCELLED
          : EXECUTION_STATUS.FAILED,
        error: err instanceof Error
          ? err.message
          : 'Test execution failed unexpectedly.',
        stdout: '',
        executionDurationMs: 'N/A',
      };
    }

    if (isCancelled()) {
      cancelled = true;
      break;
    }

    if (!res || typeof res !== 'object' || Array.isArray(res)) {
      res = {
        ok: false,
        status: EXECUTION_STATUS.FAILED,
        error: 'Runtime returned an invalid execution result.',
        stdout: '',
        executionDurationMs: 'N/A',
      };
    }

    if (res.cancelled || res.status === EXECUTION_STATUS.CANCELLED) {
      cancelled = true;
      results.push({
        caseNumber: i + 1,
        id: tc.id || `tc-${i + 1}`,
        name: tc.name || `Test Case ${i + 1}`,
        input: stdinValue,
        expectedOutput: tc.expectedOutput,
        actualOutput: '',
        passed: false,
        status: EXECUTION_STATUS.CANCELLED,
        comparisonMode: tc.comparisonMode || 'trim-trailing',
        error: res.error || 'Cancelled',
        durationMs: res.executionDurationMs,
      });
      break;
    }

    const compMode = tc.comparisonMode || 'trim-trailing';
    const cmp = compareOutputs(res.stdout, tc.expectedOutput, compMode, tc.tolerance);
    const passed = Boolean(res.ok) && cmp.passed;
    if (passed) passedCount += 1;

    results.push({
      caseNumber: i + 1,
      id: tc.id || `tc-${i + 1}`,
      name: tc.name || `Test Case ${i + 1}`,
      input: stdinValue,
      expectedOutput: cmp.expectedOutput,
      actualOutput: cmp.actualOutput,
      passed,
      status: res.status,
      comparisonMode: compMode,
      error: res.error || (res.compilerDiagnostics?.[0] ?? null),
      durationMs: res.executionDurationMs,
      timeout: res.timeout,
    });
  }

  return {
    supported: true,
    cancelled,
    allPassed:
      !cancelled &&
      results.length === testCases.length &&
      passedCount === testCases.length,
    passedCount,
    totalCount: testCases.length,
    results,
    message: cancelled
      ? `Submission cancelled. ${passedCount} of ${testCases.length} test cases passed.`
      : passedCount === testCases.length
        ? `All ${testCases.length} test cases passed.`
        : `${passedCount} of ${testCases.length} test cases passed.`,
  };
}
