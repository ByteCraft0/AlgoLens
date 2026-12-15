import { describe, expect, it, vi, beforeEach } from 'vitest';
import { BENCHMARK_ALGORITHMS, getBenchmarkAlgorithmById } from '../benchmark/benchmarkCatalog.js';
import { computeTimingStats, runCrossLanguageBenchmark } from '../benchmark/benchmarkEngine.js';
import {
  clearBenchmarkHistory,
  deleteBenchmarkHistoryItem,
  exportBenchmarkCsv,
  exportBenchmarkJson,
  listBenchmarkHistory,
  saveBenchmarkResult,
} from '../benchmark/benchmarkHistory.js';
import { setActiveAccountScope } from '../services/storageService.js';

describe('P07.9 Cross-Language Benchmark Laboratory', () => {
  beforeEach(() => {
    setActiveAccountScope('p079-test-user');
    clearBenchmarkHistory();
  });

  it('builds identical logical datasets and valid oracles across curated benchmark algorithms', () => {
    for (const algo of BENCHMARK_ALGORITHMS) {
      const ds = algo.buildDataset(50, 'random', 42);
      expect(ds.size).toBe(50);
      expect(typeof ds.stdin).toBe('string');
      expect(typeof ds.expected).toBe('string');
      expect(Object.keys(algo.sources)).toEqual(
        expect.arrayContaining(['c', 'cpp', 'java', 'python', 'js-subset'])
      );
    }
  });

  it('computes timing stats accurately and separates warmup from measured iterations', async () => {
    const stats = computeTimingStats([10, 20, 30, 40, 50]);
    expect(stats.min).toBe(10);
    expect(stats.max).toBe(50);
    expect(stats.mean).toBe(30);
    expect(stats.median).toBe(30);
    expect(stats.p95).toBe(50);

    const algo = getBenchmarkAlgorithmById('prefix-sum');
    const ds = algo.buildDataset(20, 'random', 42);
    const mockCtrl = {
      run: vi.fn(async ({ languageId }) => ({
        ok: true,
        status: 'completed',
        stdout: languageId === 'python' ? ds.expected : `${ds.expected}\n`,
        compileDurationMs: languageId === 'c' ? 120 : 0,
        executionDurationMs: languageId === 'c' ? 5 : 15,
        totalDurationMs: languageId === 'c' ? 125 : 15,
      })),
    };

    const res = await runCrossLanguageBenchmark({
      controller: mockCtrl,
      algorithm: algo,
      languages: ['c', 'python'],
      size: 20,
      distribution: 'random',
      seed: 42,
      warmupRuns: 1,
      measuredRuns: 2,
    });

    expect(res.results).toHaveLength(2);
    const cRes = res.results.find((r) => r.languageId === 'c');
    expect(cRes.correctness).toBe('passed');
    expect(cRes.warmupIterations).toHaveLength(1);
    expect(cRes.measuredIterations).toHaveLength(2);
    expect(cRes.compileStats.mean).toBe(120);
    expect(cRes.execStats.mean).toBe(5);
  });

  it('does not fabricate timing metrics for failed or mismatched runs', async () => {
    const algo = getBenchmarkAlgorithmById('prefix-sum');
    const mockCtrl = {
      run: vi.fn(async () => ({
        ok: true,
        status: 'completed',
        stdout: 'WRONG_OUTPUT',
        executionDurationMs: 12,
      })),
    };
    const res = await runCrossLanguageBenchmark({
      controller: mockCtrl,
      algorithm: algo,
      languages: ['js-subset'],
      size: 20,
      warmupRuns: 0,
      measuredRuns: 2,
    });
    expect(res.results[0].correctness).toBe('output_mismatch');
    expect(res.results[0].execStats).toBeNull();
  });

  it('persists account-scoped benchmark history and exports CSV and JSON', () => {
    const sample = {
      id: 'b-1',
      timestamp: '2026-12-12T00:00:00Z',
      algorithmId: 'prefix-sum',
      algorithmName: 'Prefix Sum Accumulation',
      dataset: { size: 100, distribution: 'random', seed: 42 },
      results: [
        {
          languageId: 'js-subset',
          status: 'ok',
          correctness: 'passed',
          compileStats: { mean: 0 },
          execStats: { mean: 12.5, median: 12, min: 11, max: 14, stdDev: 1.1 },
          totalStats: { mean: 12.5 },
        },
      ],
    };
    saveBenchmarkResult(sample, 'My Run');
    expect(listBenchmarkHistory()).toHaveLength(1);
    expect(exportBenchmarkCsv(sample)).toContain('prefix-sum,100,random,42,js-subset,ok,passed,0,12.5');
    expect(JSON.parse(exportBenchmarkJson(sample)).result.id).toBe('b-1');

    deleteBenchmarkHistoryItem('b-1');
    expect(listBenchmarkHistory()).toHaveLength(0);
  });
});
