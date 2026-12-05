import { describe, expect, it } from 'vitest';
import * as api from '../../libraries/javascript/src/slidingWindow.js';

// Exhaustive enumeration deliberately ignores the production window strategy.
function windows(input, size) {
  const result = [];
  for (let start = 0; start < input.length; start++) {
    for (let end = start + 1; end <= input.length; end++) {
      const length = end - start;
      if (size === undefined || length === size) {
        result.push({ start, end, length, items: input.slice(start, end) });
      }
    }
  }
  return result;
}

function bestWindow(input, predicate, shortest = false) {
  const matches = windows(input).filter(({ items }) => predicate(items));
  matches.sort((a, b) => (shortest ? a.length - b.length : b.length - a.length) || a.start - b.start);
  if (!matches.length) return null;
  const { start, end, length, items } = matches[0];
  return typeof input === 'string' ? { start, end, length, substring: items } : { start, end, length };
}

function* sequences(alphabet, limit, prefix = []) {
  yield prefix;
  if (prefix.length < limit) {
    for (const value of alphabet) yield* sequences(alphabet, limit, [...prefix, value]);
  }
}

const sum = values => values.reduce((total, n) => total + n, 0);
const empty = { start: 0, end: 0, length: 0 };
const emptyText = { ...empty, substring: '' };

describe('Sliding-window native JavaScript APIs against exhaustive small inputs', () => {
  it('checks rolling totals, earliest ties, candidate expiration and frequency removal', () => {
    for (const values of sequences([-2, 0, 3], 4)) {
      for (let k = 1; k <= values.length; k++) {
        const candidates = windows(values, k);
        const totals = candidates.map(w => sum(w.items));
        const maximum = Math.max(...totals);
        const start = totals.indexOf(maximum);
        expect(api.maximumSumSubarrayK(values, k)).toEqual({ start, end: start + k, sum: maximum });
        expect(api.maximumAverageSubarray(values, k)).toEqual({ start, end: start + k, average: maximum / k });
        expect(api.firstNegativeInWindow(values, k)).toEqual(candidates.map(w => w.items.find(v => v < 0) ?? null));
        expect(api.countDistinctInWindow(values, k)).toEqual(candidates.map(w => new Set(w.items).size));
        expect(api.slidingWindowMaximum(values, k)).toEqual(candidates.map(w => Math.max(...w.items)));
        expect(api.slidingWindowMinimum(values, k)).toEqual(candidates.map(w => Math.min(...w.items)));
      }
      expect(api.fruitIntoBaskets(values)).toEqual(bestWindow(values, a => new Set(a).size <= 2) ?? empty);
    }
  });

  it('checks shortest positive windows and longest windows within the zero budget', () => {
    for (const bits of sequences([0, 1], 5)) {
      const positive = bits.map(value => value + 1);
      for (const target of [1, 3, 7, 20]) {
        expect(api.minimumSizeSubarraySum(positive, target)).toEqual(bestWindow(positive, a => sum(a) >= target, true));
      }
      for (const k of [0, 1, 2, 8]) {
        expect(api.maximumConsecutiveOnesIii(bits, k)).toEqual(bestWindow(bits, a => a.filter(v => !v).length <= k) ?? empty);
      }
    }
  });

  it('checks exact distinct counts, valid replacement witnesses, multiplicity and overlapping matches', () => {
    for (const sequence of sequences(['a', 'b', 'c'], 4)) {
      const source = sequence.join('');
      expect(api.longestSubstringWithoutRepeating(source)).toEqual(bestWindow(source, s => new Set(s).size === s.length) ?? emptyText);
      for (const k of [0, 1, 2, 4]) {
        expect(api.longestSubstringKDistinct(source, k)).toEqual(k ? bestWindow(source, s => new Set(s).size === k) : emptyText);
        const valid = s => [...s].some(char => [...s].filter(x => x !== char).length <= k);
        expect(api.longestRepeatingCharacterReplacement(source, k)).toEqual(bestWindow(source, valid) ?? emptyText);
      }
      for (const pattern of ['', 'a', 'aa', 'ab', 'abb', 'z']) {
        const covers = s => [...pattern].every(c => [...s].filter(x => x === c).length >= [...pattern].filter(x => x === c).length);
        expect(api.minimumWindowSubstring(source, pattern)).toEqual(pattern ? bestWindow(source, covers, true) : emptyText);
        const starts = pattern ? windows(source, pattern.length).filter(w => covers(w.items)).map(w => w.start)
          : Array.from({ length: source.length + 1 }, (_, i) => i);
        expect(api.findAllAnagrams(source, pattern)).toEqual(starts);
        expect(api.permutationInString(source, pattern)).toEqual({ found: starts.length > 0, index: starts[0] ?? -1 });
      }
    }
  });

  it('rejects unsupported domains', () => {
    expect(api.maximumSumSubarrayK([-2147483648, 2147483647, 2147483647], 2))
      .toEqual({ start: 1, end: 3, sum: 4294967294 });
    expect(api.maximumSumSubarrayK([-2147483648, -2147483648], 2).sum).toBe(-4294967296);
    expect(() => api.maximumSumSubarrayK([2147483648], 1)).toThrow();
    expect(() => api.maximumSumSubarrayK(Array(2), 1)).toThrow();
    expect(() => api.minimumSizeSubarraySum([1, -1], 1)).toThrow();
    expect(() => api.maximumConsecutiveOnesIii([0, 2], 0)).toThrow();
    expect(() => api.maximumAverageSubarray([], 1)).toThrow();
    expect(() => api.longestSubstringWithoutRepeating('🍋')).toThrow();
  });
});
