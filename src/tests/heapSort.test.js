import React from 'react';
import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import {
  heapSortAdapter,
  sortWithIdentityTags,
  isHeapPropertySatisfied,
} from '../algorithms/sorting/heapSortAdapter.js';
import { bubbleSortAdapter } from '../algorithms/sorting/bubbleSortAdapter.js';
import { OperationType } from '../engine/types.js';
import { MAX_EXECUTION_FRAMES, validateFrames } from '../engine/frameValidator.js';
import { VisualizationEngine } from '../engine/VisualizationEngine.js';
import { ThemeProvider } from '../context/ThemeContext.jsx';
import { SettingsProvider, useSettings } from '../context/SettingsContext.jsx';
import { AlgorithmWorkspace } from '../components/workspace/AlgorithmWorkspace.jsx';
import { ArrayVisualizer } from '../visualizers/ArrayVisualizer.jsx';
import cSourceRaw from '../../implementations/c/heap_sort.c?raw';
import {
  assertAdapterContract,
  assertFrameContract,
  generateSeededArray,
} from './helpers/sortingContractHelpers.js';

describe('Phase 01.5: Heap Sort (Canonical C Max-Heap + Recursive Heapify)', () => {
  describe('Canonical C Fidelity & Exact Reference Metrics', () => {
    it('passes the unified sorting adapter contract and embeds exact canonical C source', () => {
      assertAdapterContract(heapSortAdapter);
      expect(heapSortAdapter.code.c).toBe(cSourceRaw);
      expect(heapSortAdapter.code.cpp).toContain('void heapify');
      expect(heapSortAdapter.code.javascript).toContain('function heapify');
      expect(heapSortAdapter.code.python).toContain('def heapify');
      expect(heapSortAdapter.code.java).toContain('public static void heapify');
    });

    it('matches exact default output, reference metrics, and execution checkpoints on [38, 27, 43, 3, 9, 82, 10]', () => {
      const input = [...heapSortAdapter.defaultInput];
      const snapshotBefore = [...input];

      const frames = validateFrames(heapSortAdapter.generateFrames(input));
      expect(input).toEqual(snapshotBefore); // input immutability
      assertFrameContract(frames, input, { order: 'asc' });

      const finalFrame = frames[frames.length - 1];
      expect(finalFrame.operationType).toBe(OperationType.COMPLETE);
      expect(finalFrame.state).toEqual([3, 9, 10, 27, 38, 43, 82]);

      // Verify exact canonical metrics (Section 7)
      expect(finalFrame.stats.comparisons).toBe(19);
      expect(finalFrame.stats.swaps).toBe(15);
      expect(finalFrame.stats.reads).toBe(68);
      expect(finalFrame.stats.writes).toBe(30);
      expect(finalFrame.stats.custom.distinctSwaps).toBe(15);
      expect(finalFrame.stats.custom.selfSwaps).toBe(0);
      expect(finalFrame.stats.custom.heapifyCalls).toBe(18);
      expect(finalFrame.stats.custom.topLevelHeapifyCalls).toBe(9);
      expect(finalFrame.stats.custom.recursiveHeapifyCalls).toBe(9);
      expect(finalFrame.stats.custom.buildIterations).toBe(3);
      expect(finalFrame.stats.custom.extractions).toBe(6);
      expect(finalFrame.stats.custom.heapifySwaps).toBe(9);
      expect(finalFrame.stats.custom.extractionSwaps).toBe(6);
      expect(finalFrame.stats.custom.maxActiveHeapifyFrames).toBe(3);
      expect(finalFrame.stats.custom.maxHeapifyRecursionDepth).toBe(2);
      expect(finalFrame.stats.custom.auxiliaryAllocations).toBe(0);

      // Verify Stage A build-complete & Stage B shrinking extraction checkpoints (Section 8)
      const findCheckpoint = (cp) =>
        frames.find((f) => f.metadata?.heap?.checkpoint === cp);

      expect(findCheckpoint('build-complete').state).toEqual([82, 27, 43, 3, 9, 38, 10]);
      expect(findCheckpoint('extract-6').state).toEqual([43, 27, 38, 3, 9, 10, 82]);
      expect(findCheckpoint('extract-5').state).toEqual([38, 27, 10, 3, 9, 43, 82]);
      expect(findCheckpoint('extract-4').state).toEqual([27, 9, 10, 3, 38, 43, 82]);
      expect(findCheckpoint('extract-3').state).toEqual([10, 9, 3, 27, 38, 43, 82]);
      expect(findCheckpoint('extract-2').state).toEqual([9, 3, 10, 27, 38, 43, 82]);
      expect(findCheckpoint('extract-1').state).toEqual([3, 9, 10, 27, 38, 43, 82]);

      // Verify heap property holds cleanly at build-complete and every extraction-complete boundary
      for (const cp of ['build-complete', 'extract-6', 'extract-5', 'extract-4', 'extract-3', 'extract-2', 'extract-1']) {
        const frame = findCheckpoint(cp);
        const hSize = frame.metadata.heap.heapSize;
        expect(isHeapPropertySatisfied(frame.state, hSize, 'asc')).toBe(true);
      }
    });
  });

  describe('Heap Invariants, Edge Cases, Descending Variant & Instability', () => {
    it('is strictly deterministic across repeated runs and freezes every frame deeply', () => {
      const a = validateFrames(heapSortAdapter.generateFrames([12, 5, 19, 3, 12, 8]));
      const b = validateFrames(heapSortAdapter.generateFrames([12, 5, 19, 3, 12, 8]));
      expect(a).toEqual(b);
      for (const frame of a) {
        expect(Object.isFrozen(frame)).toBe(true);
        expect(Object.isFrozen(frame.state)).toBe(true);
        expect(Object.isFrozen(frame.metadata.treeHeap)).toBe(true);
      }
    });

    it('handles empty, singleton, two-element, sorted, reverse, negative, all-equal, duplicate-heavy, and random inputs', () => {
      const inputs = [
        [],
        [42],
        [9, 3],
        [3, 9],
        [1, 2, 3, 4, 5, 6],
        [6, 5, 4, 3, 2, 1],
        [-25, 0, 18, -25, 7, -3, 12],
        [5, 5, 5, 5, 5, 5],
        [4, 2, 4, 1, 2, 4, 1],
        generateSeededArray(20, { seed: 2027, min: -100, max: 100 }),
      ];

      for (const arr of inputs) {
        expect(heapSortAdapter.validateInput(arr).isValid).toBe(true);
        const ascFrames = validateFrames(heapSortAdapter.generateFrames(arr, { order: 'asc' }));
        assertFrameContract(ascFrames, arr, { order: 'asc' });

        const descFrames = validateFrames(
          heapSortAdapter.generateFrames({ array: arr, order: 'desc' })
        );
        assertFrameContract(descFrames, arr, { order: 'desc' });
      }
    });

    it('executes all-equal inputs in Theta(n) without heapify-internal swaps or recursive heapify calls', () => {
      const frames = validateFrames(heapSortAdapter.generateFrames([7, 7, 7, 7, 7, 7]));
      const last = frames[frames.length - 1];
      expect(last.state).toEqual([7, 7, 7, 7, 7, 7]);
      expect(last.stats.custom.recursiveHeapifyCalls).toBe(0);
      expect(last.stats.custom.heapifySwaps).toBe(0);
    });

    it('demonstrates instability rigorously with tracked element identities [2A, 2B, 1] -> [1, 2B, 2A]', () => {
      const tracked = [
        { value: 2, id: '2A' },
        { value: 2, id: '2B' },
        { value: 1, id: '1' },
      ];
      const sorted = sortWithIdentityTags(tracked, 'asc');
      expect(sorted.map((x) => x.id)).toEqual(['1', '2B', '2A']);

      const frames = validateFrames(heapSortAdapter.generateFrames([2, 2, 1]));
      const finalFrame = frames[frames.length - 1];
      expect(finalFrame.state).toEqual([1, 2, 2]);
      expect(finalFrame.metadata.elementTags).toEqual(['', 'B', 'A']);
    });

    it('verifies synchronized parent-child links, shrinking boundaries, finalized suffixes, and multi-language codeLines', () => {
      const frames = validateFrames(heapSortAdapter.generateFrames(heapSortAdapter.defaultInput));
      let prevHeapSize = heapSortAdapter.defaultInput.length;

      for (const frame of frames) {
        const { heap, treeHeap, codeLines } = frame.metadata;
        expect(heap.heapSize).toBeLessThanOrEqual(prevHeapSize);
        prevHeapSize = heap.heapSize;

        // Every finalized index strictly resides in [heapSize..n-1]
        for (const fIdx of frame.finalizedIds) {
          expect(fIdx).toBeGreaterThanOrEqual(heap.heapSize);
        }

        // Verify valid parent-child tree node relationships
        if (treeHeap) {
          for (const node of treeHeap.nodes) {
            expect(node.value).toBe(frame.state[node.arrayIndex]);
            const left = 2 * node.arrayIndex + 1;
            const right = 2 * node.arrayIndex + 2;
            expect(node.leftId).toBe(left < frame.state.length ? `heap-${left}` : null);
            expect(node.rightId).toBe(right < frame.state.length ? `heap-${right}` : null);
          }
        }

        // CodeLine coverage across all 5 languages
        for (const lang of ['c', 'cpp', 'javascript', 'python', 'java']) {
          expect(typeof codeLines[lang]).toBe('number');
          expect(codeLines[lang]).toBeGreaterThanOrEqual(1);
        }
      }
    });

    it('stays well within MAX_EXECUTION_FRAMES = 5000 for n = 50 sorted, reverse, all-equal, and seeded random', { timeout: 15000 }, () => {
      const ascending50 = Array.from({ length: 50 }, (_, i) => i + 1);
      const descending50 = Array.from({ length: 50 }, (_, i) => 50 - i);
      const allEqual50 = Array.from({ length: 50 }, () => 15);
      const random50 = generateSeededArray(50, { seed: 5050, min: -200, max: 500 });

      for (const dataset of [ascending50, descending50, allEqual50, random50]) {
        const frames = validateFrames(heapSortAdapter.generateFrames(dataset));
        expect(frames.length).toBeLessThanOrEqual(MAX_EXECUTION_FRAMES);
        assertFrameContract(frames, dataset, { order: 'asc' });
      }
    });

    it('supports reversible forward/backward playback via VisualizationEngine', () => {
      const engine = new VisualizationEngine();
      const loaded = engine.loadAdapter(heapSortAdapter, [38, 27, 43, 3, 9, 82, 10]);
      expect(loaded.success).toBe(true);

      const initialState = [...engine.getState().currentFrame.state];
      engine.goToStep(20);
      const step20State = [...engine.getState().currentFrame.state];
      engine.prevStep();
      engine.nextStep();
      expect(engine.getState().currentFrame.state).toEqual(step20State);

      engine.goToStep(0);
      expect(engine.getState().currentFrame.state).toEqual(initialState);
      engine.destroy();
    });
  });

  describe('Workspace UI, Synchronized Tree/Array Selection & Reduced Motion', () => {
    beforeEach(() => {
      window.localStorage.clear();
    });

    it('renders synchronized ArrayVisualizer, TreeHeapVisualizer, CallStackPanel, and handles bidirectional selection + switching', async () => {
      const user = userEvent.setup();

      render(
        React.createElement(
          ThemeProvider,
          null,
          React.createElement(
            SettingsProvider,
            null,
            React.createElement(
              MemoryRouter,
              { initialEntries: ['/workspace/sorting/heap-sort'] },
              React.createElement(
                Routes,
                null,
                React.createElement(Route, {
                  path: '/workspace/sorting/heap-sort',
                  element: React.createElement(AlgorithmWorkspace, { adapter: heapSortAdapter }),
                }),
                React.createElement(Route, {
                  path: '/workspace/sorting/bubble-sort',
                  element: React.createElement(AlgorithmWorkspace, { adapter: bubbleSortAdapter }),
                })
              )
            )
          )
        )
      );

      expect(screen.getByRole('heading', { name: 'Heap Sort' })).toBeInTheDocument();
      expect(screen.getByTestId('heap-subarray-bar')).toBeInTheDocument();
      expect(screen.getByTestId('tree-heap-visualizer')).toBeInTheDocument();
      expect(screen.getAllByTestId('call-stack-panel').length).toBeGreaterThan(0);
      expect(screen.queryByTestId('recursion-tree-panel')).not.toBeInTheDocument();

      // Clicking tree node [2] highlights synchronized array bar [2]
      await user.click(screen.getByTestId('tree-node-heap-2'));
      expect(screen.getByTestId('tree-synced-selected')).toBeInTheDocument();
      expect(screen.getByTestId('array-synced-selected')).toBeInTheDocument();

      // Step forward cleanly through heap construction & extraction
      await user.click(screen.getByRole('button', { name: /next step/i }));
      expect(screen.getAllByTestId('call-stack-heapify-count').length).toBeGreaterThan(0);

      // Toggle Bars / Cells view cleanly
      await user.click(screen.getByRole('button', { name: 'Cells' }));
      expect(screen.getByTestId('array-cell-view')).toBeInTheDocument();

      // Switch cleanly to Bubble Sort without leaving stale heap panels
      await user.click(screen.getByRole('link', { name: 'Bubble Sort' }));
      await waitFor(() => {
        expect(screen.getByRole('heading', { name: 'Bubble Sort' })).toBeInTheDocument();
      });
      expect(screen.queryByTestId('tree-heap-visualizer')).not.toBeInTheDocument();
      expect(screen.queryByTestId('heap-subarray-bar')).not.toBeInTheDocument();
    });

    it('respects reducedMotion setting inside ArrayVisualizer transitions', async () => {
      const user = userEvent.setup();

      function ReducedMotionHarness() {
        const { updateSettings } = useSettings();
        return React.createElement(
          React.Fragment,
          null,
          React.createElement(
            'button',
            { type: 'button', onClick: () => updateSettings({ reducedMotion: true }) },
            'Enable Reduced Motion'
          ),
          React.createElement(ArrayVisualizer, { state: [10, 20, 30], activeIds: [0] })
        );
      }

      const { container } = render(
        React.createElement(
          SettingsProvider,
          null,
          React.createElement(ReducedMotionHarness, null)
        )
      );

      expect(container.querySelector('.transition-all')).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: /enable reduced motion/i }));
      expect(container.querySelector('rect.transition-all')).not.toBeInTheDocument();
    });
  });
});
