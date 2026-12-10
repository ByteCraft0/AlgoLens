import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect } from 'vitest';
import { CURRICULUM_COUNTS, getCurriculumSummary } from '../data/curriculumSummary.js';
import { getAllCurriculumEntries } from '../data/curriculumMeta.js';
import { PlaybackSpeed as EngineSpeed, ALLOWED_SPEEDS as EngineAllowedSpeeds, VisualizationEngine } from '../engine/VisualizationEngine.js';
import { PlaybackSpeed, ALLOWED_SPEEDS } from '../engine/constants.js';
import { sanitizeFrame } from '../engine/frameValidator.js';
import { createBoundedCache } from '../utils/boundedCache.js';
import { loadSortingAdapterById } from '../algorithms/sorting/lazySortingLoader.js';
import { loadSearchingAdapterById } from '../algorithms/searching/lazySearchingLoader.js';
import { loadTwoPointerAdapterById } from '../algorithms/twoPointers/lazyTwoPointerLoader.js';

describe('P02.1–P02.4 Architecture Boundaries, Bounded Caches & Lifecycle Determinism', () => {
  it('matches lightweight CURRICULUM_COUNTS against the authoritative 184-entry registry', () => {
    const entries = getAllCurriculumEntries();
    const summary = getCurriculumSummary();

    expect(entries).toHaveLength(184);
    expect(summary.totalCurriculumEntries).toBe(184);
    expect(summary.totalActiveWorkspaces).toBe(185);
    expect(summary.totalNativeSources).toBe(920);
    expect(summary.laboratories).toHaveLength(9);

    const byKey = {};
    for (const e of entries) {
      byKey[e.familyKey] = (byKey[e.familyKey] || 0) + 1;
    }

    expect(CURRICULUM_COUNTS.sorting).toBe(byKey.sorting);
    expect(CURRICULUM_COUNTS.searching).toBe(byKey.searching);
    expect(CURRICULUM_COUNTS.twoPointers).toBe(byKey.twoPointers);
    expect(CURRICULUM_COUNTS.slidingWindow).toBe(byKey.slidingWindow);
    expect(CURRICULUM_COUNTS.strings).toBe(byKey.strings);
    expect(CURRICULUM_COUNTS.dataStructures).toBe(byKey.dataStructures);
    expect(CURRICULUM_COUNTS.trees).toBe(byKey.trees);
    expect(CURRICULUM_COUNTS.hashing).toBe(byKey.hashing);
    expect(CURRICULUM_COUNTS.graphs).toBe(byKey.graphs);
    expect(CURRICULUM_COUNTS.advanced).toBe(byKey.advanced);
  });

  it('preserves clean architectural boundaries without circular or eager startup leaks', () => {
    const readSrc = (relPath) => fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');

    const summarySrc = readSrc('src/data/curriculumSummary.js');
    expect(summarySrc).not.toContain('sortingCatalogue');
    expect(summarySrc).not.toContain('lessonLoader');
    expect(summarySrc).not.toContain('sourceRegistry');

    const constantsSrc = readSrc('src/engine/constants.js');
    expect(constantsSrc).not.toMatch(/import\s+.*VisualizationEngine/);
    expect(EngineSpeed).toEqual(PlaybackSpeed);
    expect(EngineAllowedSpeeds).toEqual(ALLOWED_SPEEDS);

    const lazySortingWs = readSrc('src/components/workspace/LazySortingWorkspace.jsx');
    expect(lazySortingWs).not.toContain('adapterLoader');

    const advancedCtx = readSrc('src/context/AdvancedStudioContext.jsx');
    expect(advancedCtx).not.toContain('contracts.js');

    const dsAdapter = readSrc('src/algorithms/dataStructures/adapter.js');
    expect(dsAdapter).not.toContain('implementations/*/*.c');
  });

  it('enforces LRU capacity bounds in createBoundedCache', () => {
    const cache = createBoundedCache(3);
    cache.set('a', 1);
    cache.set('b', 2);
    cache.set('c', 3);
    expect(cache.size).toBe(3);

    // Promote 'a' to most-recently-used so 'b' becomes LRU
    expect(cache.get('a')).toBe(1);

    cache.set('d', 4);
    expect(cache.size).toBe(3);
    expect(cache.has('b')).toBe(false);
    expect(cache.has('a')).toBe(true);
    expect(cache.has('c')).toBe(true);
    expect(cache.has('d')).toBe(true);

    cache.delete('c');
    expect(cache.size).toBe(2);
    cache.clear();
    expect(cache.size).toBe(0);
  });

  it('shares frozen empty sub-objects in sanitizeFrame without mutability leaks', () => {
    const f1 = sanitizeFrame({ state: [3, 1, 2], description: 'Step 1' }, 0);
    const f2 = sanitizeFrame({ state: [1, 3, 2], description: 'Step 2' }, 1);

    expect(f1.pointers).toBe(f2.pointers);
    expect(f1.activeIndices).toBe(f2.activeIndices);
    expect(f1.auxData).toBe(f2.auxData);
    expect(Object.isFrozen(f1.pointers)).toBe(true);
    expect(Object.isFrozen(f1.activeIndices)).toBe(true);
    expect(Object.isFrozen(f1.auxData)).toBe(true);
  });

  it('maintains deterministic playback and releases resources across 60 simulated workspace transitions', async () => {
    const [bubbleAdapter, binaryAdapter, twoSumAdapter] = await Promise.all([
      loadSortingAdapterById('bubble-sort'),
      loadSearchingAdapterById('binary-search-iterative'),
      loadTwoPointerAdapterById('pair-with-target-sum'),
    ]);

    const adapters = [bubbleAdapter, binaryAdapter, twoSumAdapter];
    expect(adapters.every(Boolean)).toBe(true);

    const baselineBubble = bubbleAdapter.generateFrames([8, 3, 5, 1, 9, 2]);
    const engines = [];

    for (let i = 0; i < 60; i += 1) {
      const adapter = adapters[i % adapters.length];
      const engine = new VisualizationEngine({ initialSpeed: 1 });
      const notifications = [];
      const unsub = engine.subscribe((state) => {
        notifications.push(state.currentStepIndex);
      });

      const loadRes = engine.loadAdapter(
        adapter,
        adapter.id === 'bubble-sort' ? [8, 3, 5, 1, 9, 2] : adapter.defaultInput
      );
      expect(loadRes.success).toBe(true);

      const stateMid = Math.floor(engine.frames.length / 2);
      engine.nextStep();
      engine.goToStep(stateMid);
      const midSnapshot = JSON.stringify(engine.frames[engine.currentStepIndex].state);
      engine.nextStep();
      engine.prevStep();
      expect(JSON.stringify(engine.frames[engine.currentStepIndex].state)).toBe(midSnapshot);
      engine.restart();
      expect(engine.currentStepIndex).toBe(0);

      if (adapter.id === 'bubble-sort') {
        expect(engine.frames.length).toBe(baselineBubble.length);
        expect(engine.frames[engine.frames.length - 1].state).toEqual([1, 2, 3, 5, 8, 9]);
      }

      unsub();
      engine.destroy();
      expect(engine.isDestroyed).toBe(true);
      expect(engine.frames).toEqual([]);
      expect(engine.adapter).toBeNull();
      expect(notifications.length).toBeGreaterThan(0);
      engines.push(engine);
    }

    expect(engines.every((e) => e.isDestroyed && e.frames.length === 0)).toBe(true);
  });
});
