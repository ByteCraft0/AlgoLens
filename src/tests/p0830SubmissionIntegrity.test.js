import { describe, it, expect, vi, afterEach } from 'vitest';

import {
  compareOutputs,
  evaluateSubmission,
} from '../execution/submissionEngine.js';

import {
  createExecutionController,
} from '../execution/executionController.js';

import {
  EXECUTION_STATUS,
  EXECUTION_LOCATION,
} from '../execution/executionContract.js';

import {
  HYBRID_EXECUTION_LIMITS,
} from '../execution/executionLimits.js';

function makeCase(index = 1, overrides = {}) {
  return {
    id: `tc-${index}`,
    name: `Test ${index}`,
    stdin: String(index),
    expectedOutput: String(index * 2),
    comparisonMode: 'exact',
    ...overrides,
  };
}

function completed(stdout = '2') {
  return {
    ok: true,
    cancelled: false,
    status: EXECUTION_STATUS.COMPLETED,
    stdout,
    executionDurationMs: 1,
    executionLocation: EXECUTION_LOCATION.LOCAL,
    events: [],
  };
}

function deferred() {
  let resolve;
  let reject;

  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });

  return { promise, resolve, reject };
}

function evaluate(controller, overrides = {}) {
  return evaluateSubmission({
    controller,
    languageId: 'js-subset',
    sourceFiles: [{
      name: 'main.js',
      content: 'console.log(2);',
    }],
    entryFile: 'main.js',
    testCases: [makeCase()],
    ...overrides,
  });
}

const controllers = [];

afterEach(() => {
  for (const ctrl of controllers.splice(0)) {
    ctrl.dispose();
  }

  vi.restoreAllMocks();
});

describe('Batch 16.4.2B - Output comparison correctness', () => {
  it.each([
    ['42', '42', true],
    ['42\n', '42', false],
    [' 42', '42', false],
    ['42 ', '42', false],
    ['a\r\nb', 'a\nb', true],
    ['', '', true],
    ['0', '', false],
  ])('compares exact output correctly', (
    actual, expected, passed
  ) => {
    expect(
      compareOutputs(actual, expected, 'exact').passed
    ).toBe(passed);
  });

  it.each([
    ['42\n', '42', true],
    ['42 \t\n', '42', true],
    [' 42', '42', false],
    [' 42\n', ' 42', true],
    ['a  b', 'a b', false],
    ['a\nb', 'ab', false],
  ])('preserves significant whitespace in trailing mode', (
    actual, expected, passed
  ) => {
    expect(
      compareOutputs(actual, expected, 'trim-trailing').passed
    ).toBe(passed);
  });

  it.each([
    [' a\t b\n c ', 'a b c', true],
    ['a b', 'ab', false],
    ['\n\t ', '', true],
    ['1 2', '2 1', false],
  ])('normalizes whitespace correctly', (
    actual, expected, passed
  ) => {
    expect(
      compareOutputs(
        actual,
        expected,
        'normalize-whitespace'
      ).passed
    ).toBe(passed);
  });

  it.each([
    ['1.0000001', '1', 1e-6, true],
    ['1.001', '1', 1e-6, false],
    ['1 2', '1', 1e-6, false],
    ['value 2.001', 'value 2', 0.01, true],
    ['wrong 2', 'value 2', 0.01, false],
    ['-0', '0', 0, true],
    ['1', '1', 0, true],
    ['1.01', '1', 0, false],
    ['1e3', '1000', 0, true],
    ['NaN', 'NaN', 0, true],
    ['NaN', '0', 0, false],
    ['Infinity', '-Infinity', 0, false],
    ['1.001', '1', -1, false],
    ['1.0000001', '1', NaN, true],
    ['1.0000001', '1', 'invalid', true],
    ['', '', 0, true],
  ])('compares numeric and mixed tokens correctly', (
    actual, expected, tolerance, passed
  ) => {
    expect(
      compareOutputs(
        actual,
        expected,
        'numeric-tolerance',
        tolerance
      ).passed
    ).toBe(passed);
  });

  it('handles null output values safely', () => {
    expect(compareOutputs(null, undefined, 'exact'))
      .toEqual({
        passed: true,
        actualOutput: '',
        expectedOutput: '',
      });
  });

  it('uses trailing comparison for an unknown mode', () => {
    expect(compareOutputs('x\n', 'x', 'unknown').passed)
      .toBe(true);

    expect(compareOutputs(' x', 'x', 'unknown').passed)
      .toBe(false);
  });
});

describe('Batch 16.4.2B - Submission validation', () => {
  it.each([
    null,
    {},
    { run: true },
  ])('rejects unavailable execution controllers', async ctrl => {
    const report = await evaluate(ctrl);

    expect(report).toMatchObject({
      supported: false,
      allPassed: false,
      passedCount: 0,
      results: [],
    });
  });

  it('does not fabricate a passing empty test suite', async () => {
    const controller = { run: vi.fn() };

    const report = await evaluate(controller, {
      testCases: [],
    });

    expect(report.supported).toBe(false);
    expect(report.allPassed).toBe(false);
    expect(controller.run).not.toHaveBeenCalled();
  });

  it.each([null, false, 42, 'invalid'])(
    'rejects malformed test definition %s',
    async definition => {
      const controller = { run: vi.fn() };

      const report = await evaluate(controller, {
        testCases: [makeCase(), definition],
      });

      expect(report).toMatchObject({
        supported: false,
        allPassed: false,
        passedCount: 0,
        results: [],
      });

      expect(controller.run).not.toHaveBeenCalled();
    }
  );

  it('rejects oversized suites before executing any test', async () => {
    const controller = { run: vi.fn() };

    const testCases = Array.from({
      length: HYBRID_EXECUTION_LIMITS.MAX_TEST_CASES + 1,
    }, (_, i) => makeCase(i + 1));

    const report = await evaluate(controller, { testCases });

    expect(report.supported).toBe(false);
    expect(report.message).toContain('execution limit');
    expect(controller.run).not.toHaveBeenCalled();
  });
});

describe('Batch 16.4.2B - Submission execution reports', () => {
  it('reports all successful tests accurately', async () => {
    const controller = {
      run: vi.fn()
        .mockResolvedValueOnce(completed('2'))
        .mockResolvedValueOnce(completed('4')),
    };

    const report = await evaluate(controller, {
      testCases: [makeCase(1), makeCase(2)],
    });

    expect(report).toMatchObject({
      supported: true,
      cancelled: false,
      allPassed: true,
      passedCount: 2,
      totalCount: 2,
    });

    expect(report.results.map(r => r.passed))
      .toEqual([true, true]);

    expect(controller.run).toHaveBeenCalledTimes(2);

    expect(controller.run.mock.calls[0][0].stdin).toBe('1');
    expect(controller.run.mock.calls[1][0].stdin).toBe('2');
  });

  it('does not pass a runtime failure with matching output', async () => {
    const controller = {
      run: vi.fn().mockResolvedValue({
        ...completed('2'),
        ok: false,
        status: EXECUTION_STATUS.RUNTIME_ERROR,
        error: 'Synthetic runtime error',
      }),
    };

    const report = await evaluate(controller);

    expect(report.allPassed).toBe(false);
    expect(report.passedCount).toBe(0);

    expect(report.results[0]).toMatchObject({
      passed: false,
      actualOutput: '2',
      error: 'Synthetic runtime error',
    });
  });

  it('records mismatched expected and actual output', async () => {
    const controller = {
      run: vi.fn().mockResolvedValue(completed('99')),
    };

    const report = await evaluate(controller);

    expect(report.results[0]).toMatchObject({
      id: 'tc-1',
      passed: false,
      actualOutput: '99',
      expectedOutput: '2',
    });
  });

  it('records rejected execution and continues the remaining suite', async () => {
    const controller = {
      run: vi.fn()
        .mockRejectedValueOnce(new Error('First test failed'))
        .mockResolvedValueOnce(completed('4')),
    };

    const report = await evaluate(controller, {
      testCases: [makeCase(1), makeCase(2)],
    });

    expect(report).toMatchObject({
      cancelled: false,
      allPassed: false,
      passedCount: 1,
      totalCount: 2,
    });

    expect(report.results[0]).toMatchObject({
      passed: false,
      status: EXECUTION_STATUS.FAILED,
      error: 'First test failed',
    });

    expect(report.results[1].passed).toBe(true);
    expect(controller.run).toHaveBeenCalledTimes(2);
  });

  it.each([null, undefined, false, 'invalid', []])(
    'rejects malformed runtime result safely',
    async result => {
      const controller = {
        run: vi.fn().mockResolvedValue(result),
      };

      const report = await evaluate(controller);

      expect(report.allPassed).toBe(false);

      expect(report.results[0]).toMatchObject({
        passed: false,
        status: EXECUTION_STATUS.FAILED,
        error: 'Runtime returned an invalid execution result.',
      });
    }
  );

  it('preserves compiler diagnostics in failed test reports', async () => {
    const diagnostic = {
      severity: 'error',
      line: 1,
      message: 'Synthetic compiler diagnostic',
    };

    const controller = {
      run: vi.fn().mockResolvedValue({
        ok: false,
        status: EXECUTION_STATUS.COMPILE_ERROR,
        compilerDiagnostics: [diagnostic],
        stdout: '',
      }),
    };

    const report = await evaluate(controller);

    expect(report.results[0].error).toEqual(diagnostic);
    expect(report.results[0].passed).toBe(false);
  });
});

describe('Batch 16.4.2B - Submission cancellation', () => {
  it('does not start execution when already cancelled', async () => {
    const controller = { run: vi.fn() };

    const report = await evaluate(controller, {
      isCancelled: () => true,
    });

    expect(report).toMatchObject({
      cancelled: true,
      allPassed: false,
      passedCount: 0,
      results: [],
    });

    expect(controller.run).not.toHaveBeenCalled();
  });

  it('discards success arriving after cancellation', async () => {
    const gate = deferred();
    let cancelled = false;

    const controller = {
      run: vi.fn(() => gate.promise),
    };

    const pending = evaluate(controller, {
      testCases: [makeCase(1), makeCase(2)],
      isCancelled: () => cancelled,
    });

    cancelled = true;
    gate.resolve(completed('2'));

    const report = await pending;

    expect(report).toMatchObject({
      cancelled: true,
      allPassed: false,
      passedCount: 0,
      results: [],
    });

    expect(controller.run).toHaveBeenCalledTimes(1);
  });

  it('preserves completed tests when a later test is cancelled', async () => {
    const controller = {
      run: vi.fn()
        .mockResolvedValueOnce(completed('2'))
        .mockResolvedValueOnce({
          ok: false,
          cancelled: true,
          status: EXECUTION_STATUS.CANCELLED,
        }),
    };

    const report = await evaluate(controller, {
      testCases: [
        makeCase(1),
        makeCase(2),
        makeCase(3),
      ],
    });

    expect(report).toMatchObject({
      cancelled: true,
      allPassed: false,
      passedCount: 1,
      totalCount: 3,
    });

    expect(report.results).toHaveLength(2);
    expect(report.results[0].passed).toBe(true);

    expect(report.results[1]).toMatchObject({
      passed: false,
      status: EXECUTION_STATUS.CANCELLED,
    });

    expect(controller.run).toHaveBeenCalledTimes(2);
  });

  it('stops evaluation after a rejected AbortError', async () => {
    const error = new Error('Aborted');
    error.name = 'AbortError';

    const controller = {
      run: vi.fn().mockRejectedValue(error),
    };

    const report = await evaluate(controller, {
      testCases: [makeCase(1), makeCase(2)],
    });

    expect(report.cancelled).toBe(true);
    expect(report.allPassed).toBe(false);
    expect(controller.run).toHaveBeenCalledTimes(1);
  });

  it('does not expose obsolete rejection after cancellation', async () => {
    const gate = deferred();
    let cancelled = false;

    const controller = {
      run: vi.fn(() => gate.promise),
    };

    const pending = evaluate(controller, {
      isCancelled: () => cancelled,
    });

    cancelled = true;
    gate.reject(new Error('Obsolete failure'));

    const report = await pending;

    expect(report.cancelled).toBe(true);
    expect(report.results).toEqual([]);
    expect(report.passedCount).toBe(0);
  });
});

describe('Batch 16.4.2B - Controller submission isolation', () => {
  function setup(execute) {
    const adapter = {
      execute: vi.fn(execute),
      cancel: vi.fn(() => ({
        confirmed: true,
        mode: 'terminated',
      })),
      dispose: vi.fn(),
    };

    const controller = createExecutionController({
      jsAdapter: adapter,
    });

    controllers.push(controller);

    return { controller, adapter };
  }

  const params = {
    languageId: 'js-subset',
    entryFile: 'main.js',
    sourceFiles: [{
      name: 'main.js',
      content: 'console.log(2);',
    }],
  };

  it('allows internal test executions to finish the same submission', async () => {
    const { controller, adapter } = setup(async req =>
      completed(String(Number(req.stdin) * 2))
    );

    const report = await controller.submit({
      ...params,
      testCases: [
        makeCase(1),
        makeCase(2),
        makeCase(3),
      ],
    });

    expect(report.allPassed).toBe(true);
    expect(report.passedCount).toBe(3);
    expect(report.cancelled).toBe(false);
    expect(adapter.execute).toHaveBeenCalledTimes(3);
  });

  it('invalidates a submission when an independent run starts', async () => {
    const gate = deferred();

    const { controller, adapter } = setup(req =>
      req.stdin === '1'
        ? gate.promise
        : Promise.resolve(completed('independent'))
    );

    const pendingSubmission = controller.submit({
      ...params,
      testCases: [makeCase(1), makeCase(2)],
    });

    const independent = await controller.run({
      ...params,
      requestId: 'independent',
      stdin: '99',
    });

    gate.resolve(completed('2'));

    const report = await pendingSubmission;

    expect(independent.ok).toBe(true);

    expect(report).toMatchObject({
      cancelled: true,
      allPassed: false,
      passedCount: 0,
    });

    expect(adapter.execute).toHaveBeenCalledTimes(2);
  });

  it('prevents an older submission from continuing after a newer one', async () => {
    const gate = deferred();

    const { controller, adapter } = setup(req =>
      req.stdin === '1'
        ? gate.promise
        : Promise.resolve(completed(String(Number(req.stdin) * 2)))
    );

    const first = controller.submit({
      ...params,
      testCases: [makeCase(1), makeCase(2)],
    });

    const second = await controller.submit({
      ...params,
      testCases: [makeCase(3)],
    });

    gate.resolve(completed('2'));

    expect(second.allPassed).toBe(true);

    expect(await first).toMatchObject({
      cancelled: true,
      allPassed: false,
      passedCount: 0,
    });

    expect(adapter.execute).toHaveBeenCalledTimes(2);
  });

  it('cancels the entire active submission', async () => {
    const gate = deferred();

    const { controller, adapter } = setup(() => gate.promise);

    const pending = controller.submit({
      ...params,
      testCases: [makeCase(1), makeCase(2)],
    });

    controller.cancel();

    gate.resolve(completed('2'));

    const report = await pending;

    expect(report.cancelled).toBe(true);
    expect(report.allPassed).toBe(false);
    expect(report.passedCount).toBe(0);

    expect(adapter.execute).toHaveBeenCalledTimes(1);
  });

  it('does not execute test cases after controller disposal', async () => {
    const { controller, adapter } = setup(async () =>
      completed()
    );

    const index = controllers.indexOf(controller);
    controllers.splice(index, 1);
    controller.dispose();

    const report = await controller.submit({
      ...params,
      testCases: [makeCase()],
    });

    expect(report.cancelled).toBe(true);
    expect(report.allPassed).toBe(false);
    expect(adapter.execute).not.toHaveBeenCalled();
  });
});
