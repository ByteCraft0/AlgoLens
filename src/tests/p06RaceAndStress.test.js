import { describe, it, expect, beforeEach } from 'vitest';
import {
  ARRAY_DISTRIBUTIONS,
  SEARCH_CONFIGURATIONS,
  GRAPH_CONFIGURATIONS,
  STRING_CONFIGURATIONS,
  generateArrayInput,
  generateSearchInput,
  generateGraphInput,
  generateStringInput,
} from '../experiment/inputGenerators.js';
import { getChallengingInputProfile } from '../experiment/challengingInputs.js';
import {
  verifySortingOutput,
  verifySearchingOutput,
  verifyGraphShortestPath,
  verifyStringMatchOutput,
} from '../experiment/correctnessOracles.js';
import { validateRaceCompatibility } from '../experiment/algorithmRegistry.js';
import {
  computeBenchmarkStats,
  cloneExperimentInput,
  runAlgorithmRace,
} from '../experiment/raceEngine.js';
import { buildSizeSchedule, runStressTest } from '../experiment/stressTestEngine.js';
import { createExperimentWorkerClient } from '../experiment/experimentWorkerClient.js';
import {
  sanitizeCsvCell,
  buildExperimentCsvExport,
  buildExperimentJsonExport,
} from '../experiment/experimentExport.js';
import {
  listRecentExperiments,
  saveExperimentSummary,
  clearExperimentHistory,
} from '../experiment/experimentStorage.js';
import { loadRaceStressBank } from '../learning/questionBankLoader.js';
import { setActiveAccountScope } from '../services/storageService.js';

describe('P06 Race & Stress-Test Arena', () => {
  beforeEach(() => {
    window.localStorage.clear();
    setActiveAccountScope('p06-test-user');
    clearExperimentHistory();
  });

  it('generates deterministic inputs across all distributions and configurations', () => {
    for (const dist of ARRAY_DISTRIBUTIONS) {
      const a = generateArrayInput({ distribution: dist.id, size: 18, seed: 123 });
      const b = generateArrayInput({ distribution: dist.id, size: 18, seed: 123 });
      expect(a).toEqual(b);
      expect(a.length).toBe(18);
    }

    for (const cfg of SEARCH_CONFIGURATIONS) {
      const s1 = generateSearchInput({ configuration: cfg.id, size: 15, seed: 77, requiresSorted: true });
      const s2 = generateSearchInput({ configuration: cfg.id, size: 15, seed: 77, requiresSorted: true });
      expect(s1).toEqual(s2);
    }

    for (const gCfg of GRAPH_CONFIGURATIONS) {
      const g1 = generateGraphInput({ configuration: gCfg.id, nodeCount: 8, seed: 9 });
      const g2 = generateGraphInput({ configuration: gCfg.id, nodeCount: 8, seed: 9 });
      expect(g1).toEqual(g2);
    }

    for (const strCfg of STRING_CONFIGURATIONS) {
      const st1 = generateStringInput({ configuration: strCfg.id, length: 20, seed: 5 });
      const st2 = generateStringInput({ configuration: strCfg.id, length: 20, seed: 5 });
      expect(st1).toEqual(st2);
    }
  });

  it('validates race compatibility and rejects incompatible selections with clear reasons', () => {
    expect(validateRaceCompatibility('sorting', ['bubble-sort']).compatible).toBe(false);
    expect(
      validateRaceCompatibility('sorting', [
        'bubble-sort',
        'selection-sort',
        'insertion-sort',
        'merge-sort',
        'quick-sort-lomuto',
        'heap-sort',
        'tim-sort',
      ]).compatible
    ).toBe(false);

    expect(
      validateRaceCompatibility('searching', ['linear-search', 'lower-bound']).compatible
    ).toBe(false);

    const mixedSorted = validateRaceCompatibility('searching', [
      'linear-search',
      'binary-search-iterative',
    ]);
    expect(mixedSorted.compatible).toBe(true);
    expect(mixedSorted.warnings.length).toBeGreaterThan(0);

    const unsortedRejected = validateRaceCompatibility(
      'searching',
      ['linear-search', 'binary-search-iterative'],
      { isSorted: false }
    );
    expect(unsortedRejected.compatible).toBe(false);
  });

  it('verifies independent correctness oracles across sorting, searching, graphs, and strings', () => {
    expect(verifySortingOutput({ input: [3, 1, 2], output: [1, 2, 3], seed: 1 }).passed).toBe(true);
    const badOrder = verifySortingOutput({ input: [3, 1, 2], output: [3, 1, 2], seed: 1 });
    expect(badOrder.passed).toBe(false);
    expect(badOrder.violatedInvariant).toBe('NONDECREASING_ORDER');

    const badMultiset = verifySortingOutput({ input: [3, 1, 2], output: [1, 1, 3], seed: 1 });
    expect(badMultiset.passed).toBe(false);
    expect(badMultiset.violatedInvariant).toBe('MULTISET_PRESERVATION');

    expect(
      verifySearchingOutput({
        input: [2, 4, 4, 9],
        target: 4,
        returnedIndex: 1,
        semantics: 'first-occurrence',
      }).passed
    ).toBe(true);

    expect(
      verifySearchingOutput({
        input: [2, 4, 4, 9],
        target: 4,
        returnedIndex: 2,
        semantics: 'first-occurrence',
      }).passed
    ).toBe(false);

    const graph = {
      nodes: [{ id: 0 }, { id: 1 }, { id: 2 }],
      edges: [
        { from: 0, to: 1, weight: 2 },
        { from: 1, to: 2, weight: 3 },
        { from: 0, to: 2, weight: 10 },
      ],
      source: 0,
      target: 2,
    };
    expect(verifyGraphShortestPath({ graph, path: [0, 1, 2], reportedCost: 5 }).passed).toBe(true);
    expect(verifyGraphShortestPath({ graph, path: [0, 2], reportedCost: 10 }).passed).toBe(false);

    expect(
      verifyStringMatchOutput({ text: 'ababa', pattern: 'aba', matches: [0, 2] }).passed
    ).toBe(true);
  });

  it('runs a multi-algorithm sorting race with independent input copies and benchmark stats', async () => {
    const original = [9, 3, 7, 1, 5, 8, 2];
    const snapshot = [...original];
    const result = await runAlgorithmRace({
      domain: 'sorting',
      algorithmIds: ['bubble-sort', 'insertion-sort', 'merge-sort'],
      input: original,
      seed: 42,
      warmupRuns: 1,
      measuredRuns: 3,
    });

    expect(original).toEqual(snapshot);
    expect(result.participants.length).toBe(3);
    for (const p of result.participants) {
      expect(p.oracle.passed).toBe(true);
      expect(p.metrics.steps).toBeGreaterThan(0);
      expect(p.metrics.comparisons).toBeGreaterThan(0);
      expect(p.benchmark.count).toBe(3);
    }

    const stats = computeBenchmarkStats([1, 2, 3, 4, 5]);
    expect(stats.median).toBe(3);
    expect(stats.iqr).toBe(2);
    expect(cloneExperimentInput('sorting', original)).not.toBe(original);
  });

  it('provides challenging-input intelligence and runs bounded stress-test sweeps', () => {
    const profile = getChallengingInputProfile('quick-sort-lomuto');
    expect(profile.recommendedDistribution).toBe('sorted-ascending');
    expect(profile.classification).toMatch(/Worst Case/i);

    const schedule = buildSizeSchedule({ minSize: 10, maxSize: 160, stepStrategy: 'geometric', points: 5 });
    expect(schedule[0]).toBe(10);
    expect(schedule[schedule.length - 1]).toBe(160);

    const report = runStressTest({
      algorithmId: 'merge-sort',
      distribution: 'sorted-descending',
      minSize: 10,
      maxSize: 80,
      points: 4,
      repetitions: 2,
      seed: 11,
    });
    expect(report.allPassed).toBe(true);
    expect(report.rows.length).toBe(4);
    expect(report.rows[3].comparisons).toBeGreaterThan(report.rows[0].comparisons);
  });

  it('supports cancellation and protects CSV/JSON exports from formula injection', async () => {
    const client = createExperimentWorkerClient({ workerFactory: () => null });
    const p = client.runStressTest({
      algorithmId: 'bubble-sort',
      minSize: 10,
      maxSize: 40,
      points: 3,
      repetitions: 1,
    });
    client.cancelAll();
    await expect(p).rejects.toThrow(/cancelled/i);
    client.dispose();

    expect(sanitizeCsvCell('=CMD("calc")')).toBe('"\'=CMD(""calc"")"');
    expect(sanitizeCsvCell('+1+1')).toBe("'+1+1");
    expect(sanitizeCsvCell('@SUM(A1)')).toBe("'@SUM(A1)");

    const csv = buildExperimentCsvExport({
      headers: ['algo', 'formula'],
      rows: [['merge-sort', '=1+1']],
    });
    expect(csv).toContain("'=1+1");

    const json = JSON.parse(
      buildExperimentJsonExport({
        kind: 'race',
        algorithmIds: ['merge-sort'],
        distribution: 'uniform-random',
        seed: 42,
        inputSizes: [20],
        repetitions: 3,
        methodology: 'test',
        results: [],
      })
    );
    expect(json.algolensVersion).toBe('5.0.0');
    expect(JSON.stringify(json)).not.toContain('email');
  });

  it('persists account-scoped experiment summaries and loads P06 practice challenges', async () => {
    saveExperimentSummary({
      kind: 'race',
      title: 'Test Race',
      domain: 'sorting',
      algorithmIds: ['bubble-sort', 'merge-sort'],
      summary: 'Test summary',
    });
    expect(listRecentExperiments().length).toBe(1);

    setActiveAccountScope('other-p06-user');
    expect(listRecentExperiments().length).toBe(0);

    const challenges = await loadRaceStressBank();
    expect(challenges.length).toBe(6);
    expect(new Set(challenges.map((c) => c.id)).size).toBe(6);
  });
});
