import { describe, expect, it, vi } from 'vitest';
import { analyzeComplexity } from '../intelligence/complexityAnalyzer.js';
import { detectEducationalBugs } from '../intelligence/bugDetector.js';
import { generateDataset } from '../intelligence/testGenerator.js';
import { runDifferentialTest } from '../intelligence/differentialTester.js';
import { buildVisualizationFromTrace } from '../intelligence/sourceVisualizer.js';

describe('P07.8 Algorithm Intelligence Engine', () => {
  it('classifies constant, logarithmic, linear, linearithmic, quadratic, exponential, and unknown complexity accurately', () => {
    expect(analyzeComplexity('const x = 1 + 2;', 'js-subset').timeComplexity.worst).toBe('O(1)');

    const bsearch = `
      let lo = 0, hi = arr.length - 1;
      while (lo <= hi) {
        let mid = Math.floor((lo + hi) / 2);
        if (arr[mid] === target) return mid;
        if (arr[mid] < target) lo = mid + 1;
        else hi = mid - 1;
      }
    `;
    expect(analyzeComplexity(bsearch, 'js-subset').timeComplexity.worst).toBe('O(log n)');

    const singleLoop = `for (let i = 0; i < n; i++) { sum += arr[i]; }`;
    expect(analyzeComplexity(singleLoop, 'js-subset').timeComplexity.worst).toBe('O(n)');

    // Constant-bounded inner loop must NOT be misclassified as O(n^2)
    const outerLinearInnerConst = `
      for (int i = 0; i < n; i++) {
        for (int j = 0; j < 4; j++) {
          sum += j;
        }
      }
    `;
    expect(analyzeComplexity(outerLinearInnerConst, 'c').timeComplexity.worst).toBe('O(n)');

    const nestedLinear = `
      for (int i = 0; i < n; i++) {
        for (int j = 0; j < n; j++) {
          sum += i * j;
        }
      }
    `;
    expect(analyzeComplexity(nestedLinear, 'c').timeComplexity.worst).toBe('O(n²)');

    const cppSort = `
      #include <algorithm>
      #include <vector>
      void f(std::vector<int>& v) { std::sort(v.begin(), v.end()); }
    `;
    expect(analyzeComplexity(cppSort, 'cpp').timeComplexity.worst).toBe('O(n log n)');

    const fibExp = `
      def fib(n):
        if n <= 1:
          return n
        return fib(n - 1) + fib(n - 2)
    `;
    expect(analyzeComplexity(fibExp, 'python').timeComplexity.worst).toBe('O(2^n)');

    // Unrecognized while loop returns Unknown
    const unknownWhile = `while (hasNext()) { process(); }`;
    expect(analyzeComplexity(unknownWhile, 'js-subset').timeComplexity.worst).toBe('Unknown');
  });

  it('detects educational bugs and provides explicit user-applied quick fixes', () => {
    const cCode = 'int main(void) {\n  if (x = 5) {\n    printf("%d", 10 / 0);\n  }\n  return 0;\n}';
    const findings = detectEducationalBugs(cCode, 'c', 'main.c');
    expect(findings.some((f) => f.id.startsWith('assign-in-cond'))).toBe(true);
    expect(findings.some((f) => f.id.startsWith('div-zero'))).toBe(true);
    const stdioFix = findings.find((f) => f.id === 'c-missing-stdio');
    expect(stdioFix).toBeTruthy();
    expect(stdioFix.quickFix.apply(cCode).startsWith('#include <stdio.h>')).toBe(true);

    const cppBits = '#include <bits/stdc++.h>\nint main() { return 0; }';
    const cppFindings = detectEducationalBugs(cppBits, 'cpp', 'main.cpp');
    const bitsFix = cppFindings.find((f) => f.id === 'cpp-bits-stdcpp');
    expect(bitsFix).toBeTruthy();
    expect(bitsFix.quickFix.apply(cppBits)).toContain('#include <vector>');
  });

  it('generates deterministic seeded datasets without fabricating expected outputs', () => {
    const a1 = generateDataset({ structure: 'int-array', preset: 'random', size: 10, seed: 123, count: 2 });
    const a2 = generateDataset({ structure: 'int-array', preset: 'random', size: 10, seed: 123, count: 2 });
    expect(a1).toEqual(a2);
    expect(a1[0].data).toHaveLength(10);
    expect(a1[0].expectedOutputSource).toMatch(/none/i);

    const sorted = generateDataset({ structure: 'int-array', preset: 'sorted', size: 8, seed: 7 });
    const arr = sorted[0].data;
    for (let i = 1; i < arr.length; i += 1) {
      expect(arr[i]).toBeGreaterThanOrEqual(arr[i - 1]);
    }

    const graph = generateDataset({ structure: 'graph', preset: 'sparse-graph', size: 6, seed: 9 });
    expect(graph[0].data.nodes).toBe(6);
    expect(graph[0].data.edges.length).toBeGreaterThanOrEqual(5);
  });

  it('runs differential testing against an explicit reference implementation', async () => {
    const mockCtrl = {
      run: vi.fn(async ({ entryFile, stdin }) => ({
        ok: true,
        stdout: entryFile === 'fast.js' ? `sum:${stdin}` : `sum:${stdin}`,
        executionDurationMs: 2,
      })),
    };
    const report = await runDifferentialTest({
      controller: mockCtrl,
      candidate: { languageId: 'js-subset', entryFile: 'fast.js', source: '' },
      reference: { languageId: 'js-subset', entryFile: 'brute.js', source: '', label: 'brute.js' },
      testInputs: [{ name: 'Case 1', stdin: '1 2 3' }],
    });
    expect(report.ok).toBe(true);
    expect(report.mismatches).toBe(0);
  });

  it('builds visualization frames only from real JS traces and discloses unsupported languages', () => {
    const unsupported = buildVisualizationFromTrace({ events: [] }, 'c');
    expect(unsupported.supported).toBe(false);

    const viz = buildVisualizationFromTrace(
      {
        events: [
          { line: 1, kind: 'step', variables: { arr: [3, 1, 2], i: 0 }, consoleOutput: [] },
          { line: 2, kind: 'step', variables: { arr: [1, 3, 2], i: 1 }, consoleOutput: ['swapped'] },
        ],
      },
      'js-subset'
    );
    expect(viz.supported).toBe(true);
    expect(viz.totalFrames).toBe(2);
    expect(viz.frames[1].arrays[0].changedIndices).toEqual([0, 1]);
  });
});
