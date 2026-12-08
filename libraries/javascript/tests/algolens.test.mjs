import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import * as allExports from '../src/index.js';
import * as sorting from '../src/sorting.js';
import * as searching from '../src/searching.js';
import * as slidingWindow from '../src/slidingWindow.js';
import * as strings from '../src/strings.js';
import * as twoPointers from '../src/twoPointers.js';
import * as dataStructures from '../src/dataStructures.js';
import * as treesHashing from '../src/treesHashing.js';
import * as graphs from '../src/graphs.js';
import * as advanced from '../src/advanced.js';
import { AlgoLensError, VERSION } from '../src/contracts.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const contracts = JSON.parse(fs.readFileSync(path.resolve(here, '..', '..', 'contracts', 'algorithms.json'), 'utf8'));
const fixtures = JSON.parse(fs.readFileSync(path.resolve(here, '..', '..', 'contracts', 'fixtures.json'), 'utf8'));

test('ESM library version and all 184 named exports are present', () => {
  assert.equal(VERSION, '5.0.0');
  assert.equal(contracts.algorithms.length, 184);
  for (const entry of contracts.algorithms) {
    const fnName = entry.publicApi.javascript;
    assert.equal(typeof allExports[fnName], 'function', `Missing root export ${fnName}`);
    if (entry.category === 'sorting') {
      assert.equal(typeof sorting[fnName], 'function', `Missing sorting export ${fnName}`);
    } else if (entry.category === 'searching') {
      assert.equal(typeof searching[fnName], 'function', `Missing searching export ${fnName}`);
    } else if (entry.category === 'sliding-window') {
      assert.equal(typeof slidingWindow[fnName], 'function');
    } else if (entry.category === 'strings') {
      assert.equal(typeof strings[fnName], 'function', `Missing strings export ${fnName}`);
    } else if (entry.category === 'data-structures') {
      assert.equal(typeof dataStructures[fnName], 'function', `Missing dataStructures export ${fnName}`);
    } else if (entry.category === 'trees' || entry.category === 'hashing') {
      assert.equal(typeof treesHashing[fnName], 'function', `Missing treesHashing export ${fnName}`);
    } else if (entry.category === 'graphs') {
      assert.equal(typeof graphs[fnName], 'function', `Missing graphs export ${fnName}`);
    } else if (['recursion', 'backtracking', 'greedy', 'dp'].includes(entry.category)) {
      assert.equal(typeof advanced[fnName], 'function', `Missing advanced export ${fnName}`);
    } else {
      assert.equal(typeof twoPointers[fnName], 'function', `Missing twoPointers export ${fnName}`);
    }
  }
});

test('All 25 sorting algorithms pass shared fixtures, repeated calls, and domain guards', () => {
  for (const entry of contracts.algorithms.filter((a) => a.category === 'sorting')) {
    const fn = sorting[entry.publicApi.javascript];
    const spec = fixtures.sorting[entry.id];
    for (const c of spec.valid) {
      const arr = [...c.input];
      const out = fn(arr);
      assert.equal(out, arr);
      assert.deepEqual(arr, c.expected, `${entry.id}:${c.name}`);
      fn(arr);
      assert.deepEqual(arr, c.expected);
    }
    for (const inv of spec.invalid) {
      assert.throws(() => {
        if ('bucketCount' in inv) fn([...inv.input], inv.bucketCount);
        else fn([...inv.input]);
      }, AlgoLensError);
    }
  }
  assert.throws(() => sorting.bubbleSort('bad'), AlgoLensError);
  assert.throws(() => sorting.mergeSort([1, 1.5]), AlgoLensError);
  assert.throws(() => sorting.radixSort([1, 2], 1), AlgoLensError);
});

test('All 20 searching algorithms pass shared fixtures, immutability, and invalid matrix guards', () => {
  for (const entry of contracts.algorithms.filter((a) => a.category === 'searching')) {
    const fn = searching[entry.publicApi.javascript];
    const spec = fixtures.searching[entry.id];
    for (const c of spec.valid) {
      if (spec.kind === 'matrix') {
        const mat = c.matrix.map((r) => [...r]);
        const got = fn(mat, c.target);
        assert.deepEqual(got, c.expected, `${entry.id}:${c.name}`);
        assert.deepEqual(mat, c.matrix);
      } else {
        const arr = [...c.arr];
        const got = fn(arr, c.target);
        if (c.anyOf) assert.ok(c.anyOf.includes(got), `${entry.id}:${c.name} got=${got}`);
        else assert.equal(got, c.expected, `${entry.id}:${c.name}`);
        assert.deepEqual(arr, c.arr, `${entry.id} must not mutate caller input`);
      }
    }
    for (const inv of spec.invalid || []) {
      assert.throws(() => fn(inv.matrix, inv.target), AlgoLensError);
    }
  }
  assert.throws(() => searching.jumpSearch([1, 2, 3], 2, -1), AlgoLensError);
  assert.throws(() => searching.blockSearch([1, 2, 3], 2, -1), AlgoLensError);
});

test('All 14 two-pointer algorithms pass shared fixtures, immutability, overflow, and domain checks', () => {
  const tp = fixtures.twoPointers;

  for (const c of tp['pair-with-target-sum'].valid) {
    const arr = [...c.arr];
    assert.deepEqual(twoPointers.pairWithTargetSum(arr, c.target), c.expected);
    assert.deepEqual(arr, c.arr);
  }
  for (const c of tp['container-with-most-water'].valid) {
    assert.equal(twoPointers.containerWithMostWater(c.arr), c.expected);
  }
  for (const inv of tp['container-with-most-water'].invalid) {
    assert.throws(() => twoPointers.containerWithMostWater(inv.arr), AlgoLensError);
  }
  for (const c of tp['trapping-rain-water'].valid) {
    assert.equal(twoPointers.trappingRainWater(c.arr), c.expected);
  }
  for (const inv of tp['trapping-rain-water'].invalid) {
    assert.throws(() => twoPointers.trappingRainWater(inv.arr), AlgoLensError);
  }
  for (const c of tp['reverse-array'].valid) {
    const arr = [...c.arr];
    twoPointers.reverseArray(arr);
    assert.deepEqual(arr, c.expected);
  }
  for (const c of tp['sorted-squares'].valid) {
    const arr = [...c.arr];
    assert.deepEqual(twoPointers.sortedSquares(arr), c.expected);
    assert.deepEqual(arr, c.arr);
  }
  for (const c of tp['remove-duplicates-sorted-array'].valid) {
    const arr = [...c.arr];
    const k = twoPointers.removeDuplicatesSortedArray(arr);
    assert.equal(k, c.expectedLen);
    assert.deepEqual(arr.slice(0, k), c.expectedPrefix);
  }
  for (const c of tp['remove-element'].valid) {
    const arr = [...c.arr];
    const k = twoPointers.removeElement(arr, c.target);
    assert.equal(k, c.expectedLen);
    assert.deepEqual(arr.slice(0, k), c.expectedPrefix);
  }
  for (const c of tp['move-zeroes'].valid) {
    const arr = [...c.arr];
    twoPointers.moveZeroes(arr);
    assert.deepEqual(arr, c.expected);
  }
  for (const c of tp['merge-two-sorted-arrays'].valid) {
    assert.deepEqual(twoPointers.mergeTwoSortedArrays(c.a, c.b), c.expected);
  }
  for (const c of tp['intersection-sorted-arrays'].valid) {
    assert.deepEqual(twoPointers.intersectionSortedArrays(c.a, c.b), c.expected);
  }
  for (const c of tp['three-sum'].valid) {
    const arr = [...c.arr];
    assert.deepEqual(twoPointers.threeSum(arr, c.target), c.expected);
    assert.deepEqual(arr, c.arr);
  }
  for (const c of tp['four-sum'].valid) {
    const arr = [...c.arr];
    assert.deepEqual(twoPointers.fourSum(arr, c.target), c.expected);
    assert.deepEqual(arr, c.arr);
  }
  for (const c of tp['dutch-national-flag'].valid) {
    const arr = [...c.arr];
    twoPointers.dutchNationalFlag(arr);
    assert.deepEqual(arr, c.expected);
  }
  for (const inv of tp['dutch-national-flag'].invalid) {
    assert.throws(() => twoPointers.dutchNationalFlag([...inv.arr]), AlgoLensError);
  }
  for (const c of tp['partition-array'].valid) {
    const arr = [...c.arr];
    const b = twoPointers.partitionArray(arr, c.pivot);
    assert.equal(b, c.expectedBoundary);
    assert.ok(arr.slice(0, b).every((x) => x < c.pivot));
    assert.ok(arr.slice(b).every((x) => x >= c.pivot));
  }
});

test('sliding-window results match shared fixtures', () => {
  for (const entry of contracts.algorithms.filter(a => a.category === 'sliding-window')) {
    for (const sample of fixtures.slidingWindow[entry.id].invalid) assert.throws(() => slidingWindow[entry.publicApi.javascript](...sample.args));
    for (const sample of fixtures.slidingWindow[entry.id].valid) {
      assert.deepEqual(slidingWindow[entry.publicApi.javascript](...sample.args), sample.expected, entry.id);
    }
  }
});

test('string algorithms results match shared fixtures', () => {
  for (const entry of contracts.algorithms.filter(a => a.category === 'strings')) {
    for (const sample of fixtures.strings[entry.id].invalid) {
      assert.throws(() => strings[entry.publicApi.javascript](...sample.args), RangeError);
    }
    for (const sample of fixtures.strings[entry.id].valid) {
      assert.deepEqual(strings[entry.publicApi.javascript](...sample.args), sample.expected, `${entry.id}/${sample.name}`);
    }
  }
});
