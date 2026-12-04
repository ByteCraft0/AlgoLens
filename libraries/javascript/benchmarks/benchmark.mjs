import { performance } from 'node:perf_hooks';
import {
  VERSION,
  binarySearchIterative,
  bubbleSort,
  containerWithMostWater,
  countingSort,
  heapSort,
  insertionSort,
  linearSearch,
  lowerBound,
  mergeSort,
  quickSortLomuto,
  threeSum,
  timSort,
  trappingRainWater,
} from '../src/index.js';

function makeDistribution(n, dist) {
  const out = new Array(n);
  let rng = 42;
  if (dist === 'sorted') {
    for (let i = 0; i < n; i++) out[i] = i;
  } else if (dist === 'reverse') {
    for (let i = 0; i < n; i++) out[i] = n - i;
  } else if (dist === 'duplicates') {
    for (let i = 0; i < n; i++) {
      rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0;
      out[i] = rng % 16;
    }
  } else {
    for (let i = 0; i < n; i++) {
      rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0;
      out[i] = rng % 10000;
    }
  }
  return out;
}

function summarize(id, category, dist, n, samples, warmup, reps) {
  const sorted = [...samples].sort((a, b) => a - b);
  return {
    id,
    category,
    distribution: dist,
    n,
    warmup,
    reps,
    min_us: Number(sorted[0].toFixed(3)),
    median_us: Number(sorted[Math.floor(reps / 2)].toFixed(3)),
    max_us: Number(sorted[reps - 1].toFixed(3)),
  };
}

const sorts = [
  ['bubble-sort', bubbleSort],
  ['insertion-sort', insertionSort],
  ['merge-sort', mergeSort],
  ['quick-sort-lomuto', quickSortLomuto],
  ['heap-sort', heapSort],
  ['tim-sort', timSort],
  ['counting-sort', countingSort],
];

const warmup = 2;
const reps = 7;
const results = [];

for (const [id, fn] of sorts) {
  for (const dist of ['random', 'sorted', 'reverse', 'duplicates']) {
    for (const n of [64, 256, 512]) {
      const base = makeDistribution(n, dist);
      for (let w = 0; w < warmup; w++) fn([...base]);
      const samples = [];
      for (let r = 0; r < reps; r++) {
        const work = [...base];
        const t0 = performance.now();
        fn(work);
        const t1 = performance.now();
        samples.push((t1 - t0) * 1000);
      }
      results.push(summarize(id, 'sorting', dist, n, samples, warmup, reps));
    }
  }
}

for (const n of [1024, 8192]) {
  const arr = makeDistribution(n, 'sorted');
  const target = arr[Math.floor((n * 3) / 4)];
  for (const [id, fn] of [
    ['linear-search', linearSearch],
    ['binary-search-iterative', binarySearchIterative],
    ['lower-bound', lowerBound],
  ]) {
    for (let w = 0; w < warmup; w++) fn(arr, target);
    const samples = [];
    for (let r = 0; r < reps; r++) {
      const t0 = performance.now();
      fn(arr, target);
      const t1 = performance.now();
      samples.push((t1 - t0) * 1000);
    }
    results.push(summarize(id, 'searching', 'sorted', n, samples, warmup, reps));
  }
}

const tpArr = makeDistribution(1024, 'random');
for (const [id, fn] of [
  ['container-with-most-water', containerWithMostWater],
  ['trapping-rain-water', trappingRainWater],
]) {
  for (let w = 0; w < warmup; w++) fn(tpArr);
  const samples = [];
  for (let r = 0; r < reps; r++) {
    const t0 = performance.now();
    fn(tpArr);
    const t1 = performance.now();
    samples.push((t1 - t0) * 1000);
  }
  results.push(summarize(id, 'two-pointers', 'random', 1024, samples, warmup, reps));
}

const tsArr = makeDistribution(128, 'random');
for (let w = 0; w < warmup; w++) threeSum(tsArr, 1500);
const tsSamples = [];
for (let r = 0; r < reps; r++) {
  const t0 = performance.now();
  threeSum(tsArr, 1500);
  const t1 = performance.now();
  tsSamples.push((t1 - t0) * 1000);
}
results.push(summarize('three-sum', 'two-pointers', 'random', 128, tsSamples, warmup, reps));

console.log(
  JSON.stringify(
    {
      language: 'javascript-esm',
      runtime: process.version,
      version: VERSION,
      units: 'us',
      seed: 42,
      results,
    },
    null,
    2
  )
);
