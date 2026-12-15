import { describe, it, expect } from 'vitest';

import {
  analyzeComplexity,
} from '../intelligence/complexityAnalyzer.js';

function analyze(source, language = 'js-subset') {
  return analyzeComplexity(source, language);
}

function worst(source, language = 'js-subset') {
  return analyze(source, language)
    .timeComplexity.worst;
}

describe('C63B2 - Recurrence integrity', () => {
  it('recognizes linear decrement recursion', () => {
    const result = analyze(`
      function f(n) {
        if (n <= 0) return 0;
        return f(n - 1);
      }
    `);

    expect(result.timeComplexity.worst)
      .toBe('O(n)');

    expect(result.recursionDepth)
      .toBe('O(n)');

    expect(result.auxiliarySpace)
      .toBe('O(n)');
  });

  it('recognizes single-branch halving recursion', () => {
    const result = analyze(`
      function f(n) {
        if (n <= 1) return 0;
        return f(n / 2);
      }
    `);

    expect(result.timeComplexity.worst)
      .toBe('O(log n)');

    expect(result.recursionDepth)
      .toBe('O(log n)');
  });

  it('recognizes binary halving with constant combine work', () => {
    const result = analyze(`
      function f(n) {
        if (n <= 1) return 1;
        return f(n / 2) + f(n / 2);
      }
    `);

    expect(result.timeComplexity.worst)
      .toBe('O(n)');

    expect(result.recursionDepth)
      .toBe('O(log n)');

    expect(result.auxiliarySpace)
      .toBe('O(log n)');
  });

  it('recognizes Fibonacci-style exponential upper bounds', () => {
    expect(worst(`
      function fib(n) {
        if (n <= 1) return n;
        return fib(n - 1) + fib(n - 2);
      }
    `)).toBe('O(2^n)');
  });

  it('does not assume recursion with unchanged input terminates', () => {
    expect(worst(`
      function f(n) {
        if (n <= 1) return 0;
        return f(n);
      }
    `)).toBe('Unknown');
  });

  it('does not classify division by one as halving', () => {
    expect(worst(`
      function f(n) {
        if (n <= 1) return 0;
        return f(n / 1);
      }
    `)).toBe('Unknown');
  });

  it('does not classify arbitrary recursive progression', () => {
    expect(worst(`
      function f(n) {
        if (n <= 1) return 0;
        return f(transform(n));
      }
    `)).toBe('Unknown');
  });

  it('requires recognizable base-case evidence', () => {
    expect(worst(`
      function f(n) {
        return f(n - 1);
      }
    `)).toBe('Unknown');
  });

  it('does not assume a cache name proves memoization', () => {
    expect(worst(`
      function f(n) {
        let cache = 0;
        if (n <= 1) return cache;
        return f(n - 1) + f(n - 2);
      }
    `)).toBe('Unknown');
  });

  it('does not assume constant per-call work when a loop exists', () => {
    expect(worst(`
      function f(n) {
        if (n <= 1) return 0;
        for (let i = 0; i < n; i++) {
          sum += i;
        }
        return f(n / 2);
      }
    `)).toBe('Unknown');
  });

  it('does not infer multi-parameter recurrences without evidence', () => {
    expect(worst(`
      function f(n, m) {
        if (n <= 1) return m;
        return f(n - 1, m);
      }
    `)).toBe('Unknown');
  });

  it('does not combine multiple recursive functions into one recurrence', () => {
    expect(worst(`
      function f(n) {
        if (n <= 1) return 0;
        return f(n - 1);
      }

      function g(n) {
        if (n <= 1) return 0;
        return g(n / 2);
      }
    `)).toBe('Unknown');
  });

  it('recognizes single-line recursive function bodies', () => {
    expect(worst(
      'function f(n) { if (n <= 1) return 0; return f(n - 1); }'
    )).toBe('O(n)');
  });

  it('does not attribute later function calls to an earlier function', () => {
    const result = analyze(`
      function f(n) {
        return n + 1;
      }

      function g(n) {
        return f(n);
      }
    `);

    expect(result.recursionDepth)
      .toBe('None');

    expect(
      result.evidenceLines.some(
        item => item.role === 'recursion'
      )
    ).toBe(false);
  });

  it('ignores recursive calls inside comments', () => {
    const result = analyze(`
      function f(n) {
        // return f(n - 1);
        return n;
      }
    `);

    expect(result.recursionDepth)
      .toBe('None');
  });

  it('ignores recursive calls inside string literals', () => {
    const result = analyze(`
      function f(n) {
        return "f(n - 1)";
      }
    `);

    expect(result.recursionDepth)
      .toBe('None');
  });

  it('recognizes C recursion', () => {
    expect(worst(`
      int f(int n) {
        if (n <= 1) return 0;
        return f(n - 1);
      }
    `, 'c')).toBe('O(n)');
  });

  it('recognizes Java recursion', () => {
    expect(worst(`
      static int f(int n) {
        if (n <= 1) return 0;
        return f(n / 2);
      }
    `, 'java')).toBe('O(log n)');
  });

  it('recognizes Python decrement recursion', () => {
    expect(worst(`
def f(n):
    if n <= 1:
        return 0
    return f(n - 1)
`, 'python')).toBe('O(n)');
  });

  it('recognizes Python floor-halving recursion', () => {
    expect(worst(`
def f(n):
    if n <= 1:
        return 0
    return f(n // 2)
`, 'python')).toBe('O(log n)');
  });

  it('does not infer recursive best and average cases', () => {
    const result = analyze(`
      function f(n) {
        if (n <= 1) return 0;
        return f(n - 1);
      }
    `);

    expect(result.timeComplexity.best)
      .toBe('Unknown');

    expect(result.timeComplexity.average)
      .toBe('Unknown');

    expect(result.confidence)
      .toBe('Medium');
  });
});

describe('C63B2 - Auxiliary-space integrity', () => {
  it('recognizes constant scalar storage under stated assumptions', () => {
    expect(
      analyze('let x = 1;').auxiliarySpace
    ).toBe('O(1)');
  });

  it('does not classify 2D indexing as allocation', () => {
    expect(
      analyze('let x = arr[i][j];')
        .auxiliarySpace
    ).toBe('O(1)');
  });

  it.each([
    'let arr = new Array(n);',
    'int *arr = malloc(n * sizeof(int));',
    'std::vector<int> arr(n);',
    'int arr[n];',
    'arr.push(value);',
    'arr.append(value);',
  ])('discloses allocation uncertainty for %s', source => {
    expect(
      analyze(source).auxiliarySpace
    ).toBe('Unknown');
  });

  it('does not count commented allocation expressions', () => {
    expect(
      analyze('// new Array(n)\nlet x = 1;')
        .auxiliarySpace
    ).toBe('O(1)');
  });

  it('does not count allocation expressions inside strings', () => {
    expect(
      analyze('let x = "malloc(n)";')
        .auxiliarySpace
    ).toBe('O(1)');
  });

  it('preserves uncertainty about allocation during recursion', () => {
    const result = analyze(`
      function f(n) {
        if (n <= 1) return 0;
        let arr = new Array(n);
        return f(n - 1);
      }
    `);

    expect(result.auxiliarySpace)
      .toBe('Unknown');
  });
});

describe('C63B2 - Public analysis contract', () => {
  it.each([
    null,
    undefined,
    '',
    '   ',
    42,
    {},
  ])('handles invalid source safely', source => {
    const result = analyze(source);

    expect(result.supported).toBe(false);

    expect(result.timeComplexity.worst)
      .toBe('Unknown');
  });

  it('rejects unsupported analysis languages', () => {
    const result = analyze(
      'let x = 1;',
      'unknown-language'
    );

    expect(result.supported)
      .toBe(false);

    expect(result.timeComplexity.worst)
      .toBe('Unknown');
  });

  it('preserves deterministic analysis results', () => {
    const source = `
      function f(n) {
        if (n <= 1) return 0;
        return f(n - 1);
      }
    `;

    expect(analyze(source))
      .toEqual(analyze(source));
  });

  it('discloses heuristic limitations', () => {
    const result = analyze('let x = 1;');

    expect(result.disclaimer)
      .toMatch(/heuristic/i);

    expect(result.assumptions.length)
      .toBeGreaterThan(0);
  });
});

describe('C63B2D - Nested recursive arguments', () => {
  it.each([
    'f(transform(n))',
    'f(Math.floor(n / 2))',
    'f((n - 1))',
    'f(g(h(n)))',
    'f(n - computeStep(n))',
    'f(n - 1) + f(transform(n))',
    'f(f(n - 1))',
  ])('preserves uncertainty for %s', expression => {
    const result = analyze(`
      function f(n) {
        if (n <= 1) return 0;
        return ${expression};
      }
    `);

    expect(result.timeComplexity.worst)
      .toBe('Unknown');

    expect(result.recursionDepth)
      .toBe('Unknown');

    expect(result.evidenceLines.some(
      item => item.role === 'recursion'
    )).toBe(true);
  });

  it('does not confuse unrelated calls with recursion', () => {
    const result = analyze(`
      function f(n) {
        return transform(Math.floor(n / 2));
      }
    `);

    expect(result.recursionDepth)
      .toBe('None');
  });
});
