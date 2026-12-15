import {
  describe,
  it,
  expect,
  vi,
} from 'vitest';

import {
  runDifferentialTest,
  DIFFERENTIAL_LIMITS,
} from '../intelligence/differentialTester.js';

import {
  EXECUTION_STATUS,
} from '../execution/executionContract.js';

function success(stdout = '42') {
  return {
    ok: true,
    stdout,
    executionDurationMs: 1,
  };
}

function failed(error = 'Runtime failure') {
  return {
    ok: false,
    stdout: '',
    error,
  };
}

function configuration(overrides = {}) {
  return {
    controller: {
      run: vi.fn().mockResolvedValue(
        success()
      ),
    },

    candidate: {
      languageId: 'js-subset',
      entryFile: 'fast.js',
      source: 'console.log(42);',
    },

    reference: {
      languageId: 'js-subset',
      entryFile: 'reference.js',
      source: 'console.log(42);',
      label: 'Reference implementation',
    },

    testInputs: [
      {
        name: 'Case 1',
        stdin: '1 2 3',
      },
      {
        name: 'Case 2',
        stdin: '4 5 6',
      },
    ],

    ...overrides,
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

describe('Batch 16.4.4C41 - Differential correctness', () => {
  it('reports successful completion only after all pairs match', async () => {
    const options = configuration();

    const report = await runDifferentialTest(
      options
    );

    expect(report.ok).toBe(true);
    expect(report.completed).toBe(true);
    expect(report.cancelled).toBe(false);
    expect(report.totalCases).toBe(2);
    expect(report.requestedCases).toBe(2);
    expect(report.matchedCases).toBe(2);
    expect(report.mismatches).toBe(0);
    expect(report.executionFailures).toBe(0);

    expect(options.controller.run)
      .toHaveBeenCalledTimes(4);

    expect(report.message)
      .toMatch(/not a formal proof/i);
  });

  it('executes candidate and reference on identical inputs', async () => {
    const options = configuration();

    await runDifferentialTest(options);

    const calls =
      options.controller.run.mock.calls;

    expect(calls.map(
      ([params]) => params.entryFile
    )).toEqual([
      'fast.js',
      'reference.js',
      'fast.js',
      'reference.js',
    ]);

    expect(calls.map(
      ([params]) => params.stdin
    )).toEqual([
      '1 2 3',
      '1 2 3',
      '4 5 6',
      '4 5 6',
    ]);
  });

  it('distinguishes output mismatches from matches', async () => {
    const options = configuration();

    options.controller.run
      .mockResolvedValueOnce(success('42'))
      .mockResolvedValueOnce(success('43'));

    const report = await runDifferentialTest(
      options
    );

    expect(report.ok).toBe(false);
    expect(report.completed).toBe(true);
    expect(report.matchedCases).toBe(1);
    expect(report.mismatches).toBe(1);
    expect(report.executionFailures).toBe(0);

    expect(report.results[0].outcome)
      .toBe('mismatch');
  });

  it('preserves exact input whitespace', async () => {
    const stdin = '  a \r\n b  ';

    const options = configuration({
      testInputs: [{ stdin }],
    });

    await runDifferentialTest(options);

    for (const [params] of
      options.controller.run.mock.calls) {
      expect(params.stdin).toBe(stdin);
    }
  });

  it('accepts empty standard input', async () => {
    const report = await runDifferentialTest(
      configuration({
        testInputs: [{ stdin: '' }],
      })
    );

    expect(report.ok).toBe(true);
    expect(report.totalCases).toBe(1);
  });

  it('matches legitimate empty output', async () => {
    const options = configuration();

    options.controller.run
      .mockResolvedValue(success(''));

    const report = await runDifferentialTest(
      options
    );

    expect(report.ok).toBe(true);

    expect(report.results[0].candidateOutput)
      .toBe('');
  });

  it('supports exact comparison', async () => {
    const options = configuration({
      comparisonMode: 'exact',
      testInputs: [{ stdin: '' }],
    });

    options.controller.run
      .mockResolvedValueOnce(success('42'))
      .mockResolvedValueOnce(success('42\n'));

    const report = await runDifferentialTest(
      options
    );

    expect(report.mismatches).toBe(1);
  });

  it('supports trailing whitespace normalization', async () => {
    const options = configuration({
      comparisonMode: 'trim-trailing',
      testInputs: [{ stdin: '' }],
    });

    options.controller.run
      .mockResolvedValueOnce(success('42'))
      .mockResolvedValueOnce(success('42\n'));

    const report = await runDifferentialTest(
      options
    );

    expect(report.ok).toBe(true);
  });

  it('supports numeric tolerance comparisons', async () => {
    const options = configuration({
      comparisonMode: 'numeric-tolerance',
      tolerance: 0.001,
      testInputs: [{ stdin: '' }],
    });

    options.controller.run
      .mockResolvedValueOnce(success('1.0001'))
      .mockResolvedValueOnce(success('1.0002'));

    const report = await runDifferentialTest(
      options
    );

    expect(report.ok).toBe(true);
  });

  it('preserves the reference implementation label', async () => {
    const report = await runDifferentialTest(
      configuration()
    );

    expect(report.results[0].oracleLabel)
      .toBe('Reference implementation');
  });
});

describe('Batch 16.4.4C41 - Execution failures', () => {
  it('distinguishes candidate failure from output mismatch', async () => {
    const options = configuration();

    options.controller.run
      .mockResolvedValueOnce(
        failed('Candidate failed')
      );

    const report = await runDifferentialTest(
      options
    );

    expect(report.ok).toBe(false);
    expect(report.executionFailures).toBe(1);
    expect(report.mismatches).toBe(0);

    expect(report.results[0].outcome)
      .toBe('execution-failure');

    expect(report.results[0].candidateError)
      .toBe('Candidate failed');
  });

  it('distinguishes reference failure from output mismatch', async () => {
    const options = configuration();

    options.controller.run
      .mockResolvedValueOnce(success())
      .mockResolvedValueOnce(
        failed('Reference failed')
      );

    const report = await runDifferentialTest(
      options
    );

    expect(report.executionFailures).toBe(1);

    expect(report.results[0].referenceError)
      .toBe('Reference failed');
  });

  it('never matches two failed implementations', async () => {
    const options = configuration();

    options.controller.run
      .mockResolvedValue(failed());

    const report = await runDifferentialTest(
      options
    );

    expect(report.ok).toBe(false);
    expect(report.matchedCases).toBe(0);
    expect(report.executionFailures).toBe(2);
  });

  it('handles execution promise rejection', async () => {
    const options = configuration();

    options.controller.run
      .mockRejectedValueOnce(
        new Error('Synthetic rejection')
      );

    const report = await runDifferentialTest(
      options
    );

    expect(report.executionFailures).toBe(1);

    expect(report.results[0].candidateError)
      .toBe('Synthetic rejection');
  });

  it.each([
    null,
    undefined,
    [],
    42,
    'invalid',
    {},
    { ok: true },
    { ok: true, stdout: {} },
    { ok: 'true', stdout: '42' },
  ])('rejects malformed execution results', result => {
    const options = configuration();

    options.controller.run
      .mockResolvedValueOnce(result);

    return runDifferentialTest(
      options
    ).then(report => {
      expect(report.ok).toBe(false);

      expect(report.executionFailures)
        .toBe(1);
    });
  });

  it('normalizes invalid duration metrics', async () => {
    const options = configuration();

    options.controller.run
      .mockResolvedValue({
        ok: true,
        stdout: '42',
        executionDurationMs: Infinity,
      });

    const report = await runDifferentialTest(
      options
    );

    expect(report.ok).toBe(true);

    expect(report.results[0].candidateDurationMs)
      .toBeNull();

    expect(report.results[0].referenceDurationMs)
      .toBeNull();
  });
});

describe('Batch 16.4.4C41 - Cancellation ownership', () => {
  it('does not execute when already cancelled', async () => {
    const options = configuration({
      isCancelled: () => true,
    });

    const report = await runDifferentialTest(
      options
    );

    expect(report.cancelled).toBe(true);
    expect(report.ok).toBe(false);
    expect(report.totalCases).toBe(0);

    expect(options.controller.run)
      .not.toHaveBeenCalled();
  });

  it('does not start reference execution after candidate cancellation', async () => {
    const gate = deferred();

    let cancelled = false;

    const options = configuration({
      isCancelled: () => cancelled,
    });

    options.controller.run
      .mockImplementationOnce(
        () => gate.promise
      );

    const pending = runDifferentialTest(
      options
    );

    cancelled = true;
    gate.resolve(success());

    const report = await pending;

    expect(report.cancelled).toBe(true);
    expect(report.totalCases).toBe(0);

    expect(options.controller.run)
      .toHaveBeenCalledTimes(1);
  });

  it('discards a reference result after cancellation', async () => {
    let cancelled = false;

    const options = configuration({
      isCancelled: () => cancelled,
    });

    options.controller.run
      .mockResolvedValueOnce(success())
      .mockImplementationOnce(async () => {
        cancelled = true;
        return success();
      });

    const report = await runDifferentialTest(
      options
    );

    expect(report.cancelled).toBe(true);
    expect(report.totalCases).toBe(0);

    expect(options.controller.run)
      .toHaveBeenCalledTimes(2);
  });

  it('retains completed cases in partial cancellation reports', async () => {
    let cancelled = false;

    const options = configuration({
      isCancelled: () => cancelled,
    });

    options.controller.run
      .mockResolvedValueOnce(success())
      .mockResolvedValueOnce(success())
      .mockImplementationOnce(async () => {
        cancelled = true;
        return success();
      });

    const report = await runDifferentialTest(
      options
    );

    expect(report.ok).toBe(false);
    expect(report.completed).toBe(false);
    expect(report.cancelled).toBe(true);
    expect(report.totalCases).toBe(1);
    expect(report.matchedCases).toBe(1);

    expect(report.message)
      .toMatch(/cancelled after 1 of 2/i);

    expect(options.controller.run)
      .toHaveBeenCalledTimes(3);
  });

  it('recognizes explicit cancelled results', async () => {
    const options = configuration();

    options.controller.run
      .mockResolvedValueOnce({
        ok: false,
        cancelled: true,
      });

    const report = await runDifferentialTest(
      options
    );

    expect(report.cancelled).toBe(true);

    expect(options.controller.run)
      .toHaveBeenCalledTimes(1);
  });

  it('recognizes cancelled execution status', async () => {
    const options = configuration();

    options.controller.run
      .mockResolvedValueOnce({
        ok: false,
        status: EXECUTION_STATUS.CANCELLED,
      });

    const report = await runDifferentialTest(
      options
    );

    expect(report.cancelled).toBe(true);
  });

  it('recognizes AbortError rejection as cancellation', async () => {
    const options = configuration();

    options.controller.run
      .mockRejectedValueOnce(
        new DOMException(
          'Aborted',
          'AbortError'
        )
      );

    const report = await runDifferentialTest(
      options
    );

    expect(report.cancelled).toBe(true);
    expect(report.executionFailures).toBe(0);
  });

  it('fails closed if cancellation ownership cannot be established', async () => {
    const options = configuration({
      isCancelled() {
        throw new Error(
          'Ownership unavailable'
        );
      },
    });

    const report = await runDifferentialTest(
      options
    );

    expect(report.cancelled).toBe(true);

    expect(options.controller.run)
      .not.toHaveBeenCalled();
  });
});

describe('Batch 16.4.4C41 - Validation and bounds', () => {
  it.each([null, [], 42, 'invalid'])(
    'rejects malformed configuration',
    async options => {
      const report = await runDifferentialTest(
        options
      );

      expect(report.ok).toBe(false);
    }
  );

  it('rejects a missing execution controller', async () => {
    const report = await runDifferentialTest(
      configuration({
        controller: null,
      })
    );

    expect(report.ok).toBe(false);
    expect(report.totalCases).toBe(0);
  });

  it('does not report empty inventories as successful', async () => {
    const options = configuration({
      testInputs: [],
    });

    const report = await runDifferentialTest(
      options
    );

    expect(report.ok).toBe(false);
    expect(report.completed).toBe(false);
    expect(report.totalCases).toBe(0);

    expect(options.controller.run)
      .not.toHaveBeenCalled();
  });

  it('rejects oversized case inventories', async () => {
    const options = configuration({
      testInputs: Array.from(
        {
          length:
            DIFFERENTIAL_LIMITS.MAX_CASES + 1,
        },
        () => ({ stdin: '' })
      ),
    });

    const report = await runDifferentialTest(
      options
    );

    expect(report.ok).toBe(false);

    expect(options.controller.run)
      .not.toHaveBeenCalled();
  });

  it('accepts the exact case limit', async () => {
    const options = configuration({
      testInputs: Array.from(
        {
          length:
            DIFFERENTIAL_LIMITS.MAX_CASES,
        },
        () => ({ stdin: '' })
      ),
    });

    const report = await runDifferentialTest(
      options
    );

    expect(report.ok).toBe(true);
    expect(report.totalCases).toBe(20);

    expect(options.controller.run)
      .toHaveBeenCalledTimes(40);
  });

  it.each([
    null,
    {},
    [],
    { stdin: null },
    { stdin: 123 },
    { stdin: {} },
  ])('rejects malformed input before execution', async item => {
    const options = configuration({
      testInputs: [
        { stdin: 'valid' },
        item,
      ],
    });

    const report = await runDifferentialTest(
      options
    );

    expect(report.ok).toBe(false);

    expect(options.controller.run)
      .not.toHaveBeenCalled();
  });

  it('rejects sparse input inventories', async () => {
    const options = configuration({
      testInputs: new Array(2),
    });

    const report = await runDifferentialTest(
      options
    );

    expect(report.ok).toBe(false);

    expect(options.controller.run)
      .not.toHaveBeenCalled();
  });

  it('accepts the exact input byte limit', async () => {
    const report = await runDifferentialTest(
      configuration({
        testInputs: [{
          stdin: 'x'.repeat(
            DIFFERENTIAL_LIMITS.MAX_INPUT_BYTES
          ),
        }],
      })
    );

    expect(report.ok).toBe(true);
  });

  it('rejects input above the byte limit', async () => {
    const options = configuration({
      testInputs: [{
        stdin: 'x'.repeat(
          DIFFERENTIAL_LIMITS.MAX_INPUT_BYTES + 1
        ),
      }],
    });

    const report = await runDifferentialTest(
      options
    );

    expect(report.ok).toBe(false);

    expect(options.controller.run)
      .not.toHaveBeenCalled();
  });

  it('enforces UTF-8 input limits', async () => {
    const options = configuration({
      testInputs: [{
        stdin: '\u00e9'.repeat(3000),
      }],
    });

    const report = await runDifferentialTest(
      options
    );

    expect(report.ok).toBe(false);

    expect(options.controller.run)
      .not.toHaveBeenCalled();
  });

  it('rejects unknown comparison modes', async () => {
    const report = await runDifferentialTest(
      configuration({
        comparisonMode: 'unknown',
      })
    );

    expect(report.ok).toBe(false);
  });

  it.each([
    -1,
    Infinity,
    NaN,
    '0.1',
    null,
  ])('rejects invalid tolerance', async tolerance => {
    const report = await runDifferentialTest(
      configuration({ tolerance })
    );

    expect(report.ok).toBe(false);
  });

  it('rejects invalid cancellation callbacks', async () => {
    const report = await runDifferentialTest(
      configuration({
        isCancelled: true,
      })
    );

    expect(report.ok).toBe(false);
  });
});

describe('Batch 16.4.4C41 - Implementation snapshots', () => {
  it.each([
    null,
    {},
    { languageId: 'js-subset' },
    {
      languageId: 'js-subset',
      entryFile: '',
      source: '',
    },
  ])('rejects invalid implementations', async candidate => {
    const options = configuration({
      candidate,
    });

    const report = await runDifferentialTest(
      options
    );

    expect(report.ok).toBe(false);

    expect(options.controller.run)
      .not.toHaveBeenCalled();
  });

  it('supports explicit multi-file implementations', async () => {
    const files = [
      {
        name: 'main.c',
        content: 'int main(void) { return 0; }',
      },
      {
        name: 'helper.c',
        content: 'int helper(void) { return 1; }',
      },
    ];

    const options = configuration({
      candidate: {
        languageId: 'c',
        entryFile: 'main.c',
        sourceFiles: files,
      },
    });

    const report = await runDifferentialTest(
      options
    );

    expect(report.ok).toBe(true);

    expect(
      options.controller.run.mock.calls[0][0]
        .sourceFiles
    ).toEqual(files);
  });

  it('rejects missing entrypoint files', async () => {
    const options = configuration({
      candidate: {
        languageId: 'c',
        entryFile: 'missing.c',
        sourceFiles: [{
          name: 'main.c',
          content: '',
        }],
      },
    });

    const report = await runDifferentialTest(
      options
    );

    expect(report.ok).toBe(false);
  });

  it('rejects duplicate source filenames', async () => {
    const options = configuration({
      candidate: {
        languageId: 'c',
        entryFile: 'main.c',
        sourceFiles: [
          { name: 'main.c', content: '' },
          { name: 'main.c', content: '' },
        ],
      },
    });

    const report = await runDifferentialTest(
      options
    );

    expect(report.ok).toBe(false);
  });

  it('preserves implementation and input snapshots across awaits', async () => {
    const gate = deferred();

    const options = configuration();

    options.controller.run
      .mockImplementationOnce(
        () => gate.promise
      );

    const pending = runDifferentialTest(
      options
    );

    options.reference.source =
      'changed reference';

    options.candidate.source =
      'changed candidate';

    options.testInputs[1].stdin =
      'changed input';

    gate.resolve(success());

    const report = await pending;

    expect(report.ok).toBe(true);

    const calls =
      options.controller.run.mock.calls;

    expect(calls[1][0].sourceFiles[0].content)
      .toBe('console.log(42);');

    expect(calls[2][0].sourceFiles[0].content)
      .toBe('console.log(42);');

    expect(calls[2][0].stdin)
      .toBe('4 5 6');
  });
});