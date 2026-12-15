import { describe, it, expect } from 'vitest';
import { bubbleSortAdapter } from '../algorithms/sorting/bubbleSortAdapter.js';
import { insertionSortAdapter } from '../algorithms/sorting/insertionSortAdapter.js';
import { mergeSortAdapter } from '../algorithms/sorting/mergeSortAdapter.js';
import { OperationType } from '../engine/types.js';

const adapters = [
  bubbleSortAdapter,
  insertionSortAdapter,
  mergeSortAdapter,
];

const cases = [
  ['numeric boundaries', [-999, 999, 0, -999, 999]],
  ['alternating extremes', [999, -999, 999, -999, 0]],
  ['duplicate negative values', [-5, -2, -5, -1, -2]],
  ['repeated zeros', [0, -1, 0, 1, 0]],
];

describe.each(adapters)('$name boundary consistency', adapter => {
  describe.each(['asc', 'desc'])('%s order', order => {
    it.each(cases)('sorts %s without modifying input', (_, values) => {
      const input = Object.freeze([...values]);
      const expected = [...values].sort(
        (a, b) => order === 'asc' ? a - b : b - a
      );

      const frames = adapter.generateFrames(input, { order });
      const final = frames.at(-1);

      expect(final.operationType).toBe(OperationType.COMPLETE);
      expect(final.state).toEqual(expected);
      expect(input).toEqual(values);
    });
  });

  it('keeps earlier runs unchanged after subsequent executions', () => {
    const first = adapter.generateFrames([9, -2, 4, 4, 0]);
    const snapshot = structuredClone(first);

    adapter.generateFrames([3, 1, -7], { order: 'desc' });

    expect(first).toEqual(snapshot);
  });
});

describe('Cross-algorithm sorting consistency', () => {
  it.each(['asc', 'desc'])('agrees at the 50-element boundary in %s order', order => {
    const input = Array.from(
      { length: 50 },
      (_, i) => ((i * 37) % 101) - 50
    );

    const expected = [...input].sort(
      (a, b) => order === 'asc' ? a - b : b - a
    );

    for (const adapter of adapters) {
      expect(adapter.validateInput(input).isValid).toBe(true);

      const final = adapter.generateFrames(input, { order }).at(-1);

      expect(final.state).toEqual(expected);
    }
  });

  it('consistently rejects values outside supported boundaries', () => {
    for (const adapter of adapters) {
      expect(adapter.validateInput([-1000]).isValid).toBe(false);
      expect(adapter.validateInput([1000]).isValid).toBe(false);
    }
  });
});
