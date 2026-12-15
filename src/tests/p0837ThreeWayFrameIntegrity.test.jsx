import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';

import {
  threeWayQuickSortAdapter,
} from '../algorithms/sorting/threeWayQuickSortAdapter.js';

import {
  PartitionInfoPanel,
} from '../visualizers/PartitionInfoPanel.jsx';

describe('Three-way Quick Sort execution-frame integrity', () => {
  it.each([
    ['asc', [5, 2, 5, 8, 1, 5, 9]],
    ['desc', [5, 2, 5, 8, 1, 5, 9]],
    ['asc', [4, 4, 4, 4, 4]],
    ['desc', [4, 4, 4, 4, 4]],
    ['asc', [-5, 2, 0, -5, 9]],
    ['desc', [-5, 2, 0, -5, 9]],
  ])('preserves all partition regions in %s order for %j', (order, input) => {
    const frames = threeWayQuickSortAdapter.generateFrames(
      { array: input, order },
      { order }
    );

    const expected = [...input].sort(
      (a, b) => order === 'desc' ? b - a : a - b
    );

    expect(frames.length).toBeGreaterThan(2);
    expect(frames.at(-1).state).toEqual(expected);

    const active = frames.filter(frame =>
      Number.isInteger(frame.metadata?.partition?.low)
    );

    expect(active.length).toBeGreaterThan(0);

    const leftComparison = order === 'desc' ? '>' : '<';
    const rightComparison = order === 'desc' ? '<' : '>';

    const view = render(<PartitionInfoPanel partition={null} />);

    for (const frame of active) {
      const p = frame.metadata.partition;
      const { low, high, lt, i, gt, pivotValue } = p;
      const state = frame.state;

      expect(lt).toBeGreaterThanOrEqual(low);
      expect(i).toBeGreaterThanOrEqual(lt);
      expect(i).toBeLessThanOrEqual(gt + 1);
      expect(gt).toBeLessThanOrEqual(high);

      for (let k = low; k < lt; k += 1) {
        expect(order === 'desc'
          ? state[k] > pivotValue
          : state[k] < pivotValue
        ).toBe(true);
      }

      for (let k = lt; k < i; k += 1) {
        expect(state[k]).toBe(pivotValue);
      }

      for (let k = gt + 1; k <= high; k += 1) {
        expect(order === 'desc'
          ? state[k] < pivotValue
          : state[k] > pivotValue
        ).toBe(true);
      }

      if (frame.explanation.includes('goes left')) {
        expect(frame.explanation).toContain(
          `goes left (${leftComparison} pivot`
        );
      }

      if (frame.explanation.includes('goes right')) {
        expect(frame.explanation).toContain(
          `goes right (${rightComparison} pivot`
        );
      }

      view.rerender(<PartitionInfoPanel partition={p} />);

      expect(
        screen.getByTestId('partition-return-pi')
      ).toHaveTextContent(
        i === lt ? 'Empty' : `[${lt}..${i - 1}]`
      );

      if (p.stage === 'partition-return') {
        expect(i).toBe(gt + 1);

        for (let k = lt; k <= gt; k += 1) {
          expect(frame.finalizedIds).toContain(k);
        }
      }
    }
  });
});