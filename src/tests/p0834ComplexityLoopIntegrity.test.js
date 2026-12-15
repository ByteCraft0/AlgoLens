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

describe('C63B1 - Loop complexity composition', () => {
  it('recognizes constant-time source', () => {
    expect(worst('let x = 1 + 2;'))
      .toBe('O(1)');
  });

  it('recognizes an additive linear loop', () => {
    expect(worst(`
      for (let i = 0; i < n; i++) {
        sum += i;
      }
    `)).toBe('O(n)');
  });

  it('recognizes multiplicative progression in a for-loop header', () => {
    expect(worst(`
      for (let i = 1; i < n; i *= 2) {
        sum += i;
      }
    `)).toBe('O(log n)');
  });

  it('does not multiply sequential linear and logarithmic loops', () => {
    expect(worst(`
      for (let i = 0; i < n; i++) {
        sum += i;
      }

      for (let j = 1; j < n; j *= 2) {
        sum += j;
      }
    `)).toBe('O(n)');
  });

  it('does not multiply sequential logarithmic and linear loops', () => {
    expect(worst(`
      for (let i = 1; i < n; i *= 2) {
        sum += i;
      }

      for (let j = 0; j < n; j++) {
        sum += j;
      }
    `)).toBe('O(n)');
  });

  it('recognizes a nested linear and logarithmic loop', () => {
    expect(worst(`
      for (let i = 0; i < n; i++) {
        for (let j = 1; j < n; j *= 2) {
          sum += j;
        }
      }
    `)).toBe('O(n log n)');
  });

  it('recognizes nested logarithmic loops', () => {
    expect(worst(`
      for (let i = 1; i < n; i *= 2) {
        for (let j = 1; j < n; j *= 2) {
          sum += j;
        }
      }
    `)).toBe('O(log² n)');
  });

  it('recognizes two nested linear loops', () => {
    expect(worst(`
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
          sum += i * j;
        }
      }
    `)).toBe('O(n²)');
  });

  it('recognizes three nested linear loops', () => {
    expect(worst(`
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
          for (let k = 0; k < n; k++) {
            sum += k;
          }
        }
      }
    `)).toBe('O(n³)');
  });

  it('does not cap four nested linear loops at cubic complexity', () => {
    expect(worst(`
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
          for (let k = 0; k < n; k++) {
            for (let m = 0; m < n; m++) {
              sum += m;
            }
          }
        }
      }
    `)).toBe('O(n⁴)');
  });

  it('preserves polynomial and logarithmic factors together', () => {
    expect(worst(`
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
          for (let k = 1; k < n; k *= 2) {
            sum += k;
          }
        }
      }
    `)).toBe('O(n² log n)');
  });

  it('recognizes fixed numeric bounds above 64', () => {
    expect(worst(`
      for (let i = 0; i < 1000; i++) {
        sum += i;
      }
    `)).toBe('O(1)');
  });

  it('does not multiply a constant inner loop by n', () => {
    expect(worst(`
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < 500; j++) {
          sum += j;
        }
      }
    `)).toBe('O(n)');
  });

  it('handles sequential single-line loops', () => {
    expect(worst(`
      for (let i = 0; i < n; i++) { sum += i; }
      for (let j = 0; j < n; j++) { sum += j; }
    `)).toBe('O(n)');
  });

  it('does not claim recognized loops prove average or best cases', () => {
    const result = analyze(`
      for (let i = 0; i < n; i++) {
        sum += i;
      }
    `);

    expect(result.timeComplexity)
      .toMatchObject({
        worst: 'O(n)',
        best: 'Unknown',
        average: 'Unknown',
      });

    expect(result.assumptions.length)
      .toBeGreaterThan(0);
  });
});

describe('C63B1 - While-loop progression', () => {
  it('recognizes additive progression of the condition variable', () => {
    expect(worst(`
      while (i < n) {
        i++;
      }
    `)).toBe('O(n)');
  });

  it('recognizes multiplicative progression of the condition variable', () => {
    expect(worst(`
      while (i < n) {
        i *= 2;
      }
    `)).toBe('O(log n)');
  });

  it('does not infer logarithmic complexity from a variable named mid', () => {
    expect(worst(`
      while (i < n) {
        let mid = i;
        i++;
      }
    `)).toBe('O(n)');
  });

  it('does not infer logarithmic complexity from an unrelated variable update', () => {
    expect(worst(`
      while (i < n) {
        other *= 2;
        i++;
      }
    `)).toBe('O(n)');
  });

  it('does not inspect unrelated operations after a loop', () => {
    expect(worst(`
      while (i < n) {
        i++;
      }

      i *= 2;
    `)).toBe('O(n)');
  });

  it('requires recognized progression rather than a comparison alone', () => {
    expect(worst(`
      while (i < n) {
        process();
      }
    `)).toBe('Unknown');
  });

  it('does not hide unknown loops behind known loops', () => {
    expect(worst(`
      for (let i = 0; i < n; i++) {
        sum += i;
      }

      while (hasNext()) {
        process();
      }
    `)).toBe('Unknown');
  });

  it('does not claim unbounded for-loops have linear cost', () => {
    expect(worst(`
      for (;;) {
        process();
      }
    `)).toBe('Unknown');
  });

  it('requires recognized evidence for binary search', () => {
    expect(worst(`
      while (lo <= hi) {
        let mid = Math.floor((lo + hi) / 2);
        if (arr[mid] < target) lo = mid + 1;
        else hi = mid - 1;
      }
    `)).toBe('O(log n)');
  });
});

describe('C63B1 - Python loop composition', () => {
  it('recognizes input-dependent range loops', () => {
    expect(worst(`
for i in range(n):
    total += i
`, 'python')).toBe('O(n)');
  });

  it('recognizes constant numeric ranges', () => {
    expect(worst(`
for i in range(1000):
    total += i
`, 'python')).toBe('O(1)');
  });

  it('recognizes nested Python loops', () => {
    expect(worst(`
for i in range(n):
    for j in range(n):
        total += i * j
`, 'python')).toBe('O(n²)');
  });

  it('recognizes sequential Python loops', () => {
    expect(worst(`
for i in range(n):
    total += i

for j in range(n):
    total += j
`, 'python')).toBe('O(n)');
  });

  it('recognizes iteration over a named collection', () => {
    expect(worst(`
for value in values:
    total += value
`, 'python')).toBe('O(n)');
  });

  it('recognizes additive while-loop progression', () => {
    expect(worst(`
while i < n:
    i += 1
`, 'python')).toBe('O(n)');
  });

  it('recognizes halving through Python floor division', () => {
    expect(worst(`
while n > 1:
    n //= 2
`, 'python')).toBe('O(log n)');
  });
});

describe('C63B1 - Shared lexical masking', () => {
  it('ignores commented loops', () => {
    expect(worst(`
      // for (let i = 0; i < n; i++) {}
      let x = 1;
    `)).toBe('O(1)');
  });

  it('ignores multiline comment contents', () => {
    expect(worst(`
      /*
      for (let i = 0; i < n; i++) {
        sum += i;
      }
      */
      let x = 1;
    `)).toBe('O(1)');
  });

  it('ignores JavaScript template-literal contents', () => {
    const source =
      'let text = `\nfor (let i = 0; i < n; i++) {}\n`;';

    expect(worst(source)).toBe('O(1)');
  });

  it('ignores Python multiline string contents', () => {
    expect(worst(`
"""
for i in range(n):
    process()
"""
x = 1
`, 'python')).toBe('O(1)');
  });

  it('preserves evidence line coordinates', () => {
    const result = analyze(
      '// ignored\n\nfor (let i = 0; i < n; i++) {\n sum += i;\n}'
    );

    expect(result.evidenceLines)
      .toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            line: 3,
          }),
        ])
      );
  });

  it('discloses the limitation of combining sorting with loops', () => {
    const result = analyze(`
      for (let i = 0; i < n; i++) {
        arr.sort();
      }
    `);

    expect(result.timeComplexity.worst)
      .toBe('Unknown');

    expect(result.warnings.length)
      .toBeGreaterThan(0);
  });
});