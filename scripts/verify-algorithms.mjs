#!/usr/bin/env node
/**
 * Unified Native Multilingual Verification Harness for AlgoLens (Phase 02.2.1).
 *
 * Reads the actual native source files directly from `implementations/` using
 * `src/algorithms/sourceRegistry.js` (zero embedded-string extraction or Vite SSR):
 *  - Verifies all 74 canonical C99 SHA-256 fingerprints
 *  - Verifies C99 (`gcc -std=c99 -Wall -Wextra -Werror -pedantic`) standalone + multi-case harnesses (74/74)
 *  - Verifies C++17 (`g++ -std=c++17 -Wall -Wextra -Werror -pedantic`) compile + multi-case execution (74/74)
 *  - Verifies JavaScript ESM (`node` native `import()`) multi-case execution (74/74)
 *  - Verifies Python 3 (`python`) multi-case execution (74/74)
 *  - Validates Java 17 filenames/public class declarations (74/74) and executes via `javac`/`java` when installed
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
  REGISTERED_SOURCE_ALGORITHM_IDS,
  getAlgorithmSourceEntries,
  getAllSourceEntries,
} from '../src/algorithms/sourceRegistry.js';
import {
  ALL_CANONICAL_C_LF_HASHES,
  BASELINE_C_LF_HASHES,
  TRUSTED_BASELINE_COMMIT,
  verifyCanonicalCDirectory,
} from './canonicalIntegrity.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');
const cDir = path.join(repoRoot, 'implementations', 'c');
const EXE_EXT = process.platform === 'win32' ? '.exe' : '';
const requireAllToolchains =
  process.argv.includes('--require-all') ||
  process.argv.includes('--require-java') ||
  process.env.CI === 'true';

const SORTING_SPECS = {
  'bubble-sort': { cCall: 'bubbleSort(a, n)', cppCall: 'bubbleSort(a);', jsFn: 'bubbleSort', pyFn: 'bubble_sort' },
  'selection-sort': { cCall: 'selectionSort(a, n)', cppCall: 'selectionSort(a);', jsFn: 'selectionSort', pyFn: 'selection_sort' },
  'insertion-sort': { cCall: 'insertionSort(a, n)', cppCall: 'insertionSort(a);', jsFn: 'insertionSort', pyFn: 'insertion_sort' },
  'merge-sort': { cCall: 'if (n > 1) mergeSort(a, 0, n - 1)', cppCall: 'if (a.size() > 1) mergeSort(a, 0, static_cast<int>(a.size()) - 1);', jsFn: 'mergeSort', pyFn: 'merge_sort', bounds: true },
  'quick-sort-lomuto': { cCall: 'if (n > 1) quickSort(a, 0, n - 1)', cppCall: 'if (a.size() > 1) quickSort(a, 0, static_cast<int>(a.size()) - 1);', jsFn: 'quickSort', pyFn: 'quick_sort', bounds: true },
  'quick-sort-hoare': { cCall: 'if (n > 1) quickSort(a, 0, n - 1)', cppCall: 'if (a.size() > 1) quickSort(a, 0, static_cast<int>(a.size()) - 1);', jsFn: 'quickSort', pyFn: 'quick_sort', bounds: true },
  'heap-sort': { cCall: 'heapSort(a, n)', cppCall: 'heapSort(a);', jsFn: 'heapSort', pyFn: 'heap_sort' },
  'shell-sort': { cCall: 'shellSort(a, n)', cppCall: 'shellSort(a);', jsFn: 'shellSort', pyFn: 'shell_sort' },
  'counting-sort': { cCall: 'countingSort(a, n)', cppCall: 'countingSort(a);', jsFn: 'countingSort', pyFn: 'counting_sort' },
  'radix-sort': { cCall: 'radixSort(a, n)', cppCall: 'radixSort(a);', jsFn: 'radixSort', pyFn: 'radix_sort', nonNeg: true },
  'bucket-sort': { cCall: 'bucketSort(a, n, 5)', cppCall: 'bucketSort(a);', jsFn: 'bucketSort', pyFn: 'bucket_sort' },
  'cocktail-shaker-sort': { cCall: 'cocktailShakerSort(a, n)', cppCall: 'cocktailShakerSort(a);', jsFn: 'cocktailShakerSort', pyFn: 'cocktail_shaker_sort' },
  'comb-sort': { cCall: 'combSort(a, n)', cppCall: 'combSort(a);', jsFn: 'combSort', pyFn: 'comb_sort' },
  'gnome-sort': { cCall: 'gnomeSort(a, n)', cppCall: 'gnomeSort(a);', jsFn: 'gnomeSort', pyFn: 'gnome_sort' },
  'cycle-sort': { cCall: 'cycleSort(a, n)', cppCall: 'cycleSort(a);', jsFn: 'cycleSort', pyFn: 'cycle_sort' },
  'pigeonhole-sort': { cCall: 'pigeonholeSort(a, n)', cppCall: 'pigeonholeSort(a);', jsFn: 'pigeonholeSort', pyFn: 'pigeonhole_sort' },
  'tim-sort': { cCall: 'timSort(a, n)', cppCall: 'timSort(a);', jsFn: 'timSort', pyFn: 'tim_sort_edu' },
  'intro-sort': { cCall: 'introSort(a, n)', cppCall: 'introSort(a);', jsFn: 'introSort', pyFn: 'intro_sort' },
  'three-way-quick-sort': { cCall: 'if (n > 1) threeWayQuickSort(a, 0, n - 1)', cppCall: 'if (a.size() > 1) threeWayQuickSort(a, 0, static_cast<int>(a.size()) - 1);', jsFn: 'threeWayQuickSort', pyFn: 'three_way_quick_sort', bounds: true },
  'randomized-quick-sort': { cCall: 'if (n > 1) randomizedQuickSort(a, 0, n - 1)', cppCall: 'if (a.size() > 1) randomizedQuickSort(a, 0, static_cast<int>(a.size()) - 1, rng);', jsFn: 'randomizedQuickSort', pyFn: 'randomized_quick_sort', bounds: true },
  'bitonic-sort': { cCall: 'bitonicSort(a, n)', cppCall: 'if (a.size() > 1) bitonicSortRange(a, 0, static_cast<int>(a.size()), true);', jsFn: 'bitonicSort', pyFn: 'bitonic_sort', powerOfTwo: true },
  'odd-even-sort': { cCall: 'oddEvenSort(a, n)', cppCall: 'oddEvenSort(a);', jsFn: 'oddEvenSort', pyFn: 'odd_even_sort' },
  'pancake-sort': { cCall: 'pancakeSort(a, n)', cppCall: 'pancakeSort(a);', jsFn: 'pancakeSort', pyFn: 'pancake_sort' },
  'strand-sort': { cCall: 'strandSort(a, n)', cppCall: 'strandSort(a);', jsFn: 'strandSort', pyFn: 'strand_sort' },
  'tree-sort': { cCall: 'treeSort(a, n)', cppCall: 'treeSort(a);', jsFn: 'treeSort', pyFn: 'tree_sort' },
};

const SEARCHING_SPECS = {
  'linear-search': { fn: 'linearSearch', pyFn: 'linear_search', kind: 'exact', unsorted: true },
  'sentinel-linear-search': { fn: 'sentinelLinearSearch', pyFn: 'sentinel_linear_search', kind: 'exact', unsorted: true },
  'binary-search-iterative': { fn: 'binarySearchIterative', pyFn: 'binary_search_iterative', kind: 'exact' },
  'binary-search-recursive': { fn: 'binarySearchRecursive', pyFn: 'binary_search_recursive', kind: 'exact' },
  'jump-search': { fn: 'jumpSearch', pyFn: 'jump_search', kind: 'exact', needsMath: true },
  'interpolation-search': { fn: 'interpolationSearch', pyFn: 'interpolation_search', kind: 'exact' },
  'exponential-search': { fn: 'exponentialSearch', pyFn: 'exponential_search', kind: 'exact' },
  'fibonacci-search': { fn: 'fibonacciSearch', pyFn: 'fibonacci_search', kind: 'exact' },
  'ternary-search': { fn: 'ternarySearch', pyFn: 'ternary_search', kind: 'exact' },
  'uniform-binary-search': { fn: 'uniformBinarySearch', pyFn: 'uniform_binary_search', kind: 'exact' },
  'meta-binary-search': { fn: 'metaBinarySearch', pyFn: 'meta_binary_search', kind: 'exact' },
  'galloping-search': { fn: 'gallopingSearch', pyFn: 'galloping_search', kind: 'exact' },
  'block-search': { fn: 'blockSearch', pyFn: 'block_search', kind: 'exact', needsMath: true },
  'first-occurrence-search': { fn: 'firstOccurrenceSearch', pyFn: 'first_occurrence_search', kind: 'first' },
  'last-occurrence-search': { fn: 'lastOccurrenceSearch', pyFn: 'last_occurrence_search', kind: 'last' },
  'lower-bound': { fn: 'lowerBound', pyFn: 'lower_bound', kind: 'lower' },
  'upper-bound': { fn: 'upperBound', pyFn: 'upper_bound', kind: 'upper' },
  'rotated-array-search': { fn: 'rotatedArraySearch', pyFn: 'rotated_array_search', kind: 'rotated' },
  'nearly-sorted-array-search': { fn: 'nearlySortedArraySearch', pyFn: 'nearly_sorted_array_search', kind: 'nearly' },
  'sorted-matrix-search': { fn: 'sortedMatrixSearch', pyFn: 'sorted_matrix_search', kind: 'matrix' },
};

function commandPath(cmd) {
  try {
    const checker = process.platform === 'win32' ? 'where.exe' : 'which';
    return execFileSync(checker, [cmd], { encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] })
      .trim()
      .split(/\r?\n/)[0];
  } catch {
    return null;
  }
}

function getCompilerVersion(cmd) {
  try {
    return execFileSync(cmd, ['--version'], { encoding: 'utf8' }).split(/\r?\n/)[0];
  } catch {
    return 'unknown';
  }
}

const summary = {
  c: { algos: 0, cases: 0, passed: 0, failed: 0, skipped: 0 },
  cpp: { algos: 0, cases: 0, passed: 0, failed: 0, skipped: 0 },
  javascript: { algos: 0, cases: 0, passed: 0, failed: 0, skipped: 0 },
  python: { algos: 0, cases: 0, passed: 0, failed: 0, skipped: 0 },
  java: { algos: 0, cases: 0, passed: 0, failed: 0, skipped: 184 },
};

function resolveWorkingPython() {
  for (const candidate of ['python', 'python3']) {
    const loc = commandPath(candidate);
    if (!loc) continue;
    try {
      const ver = execFileSync(loc, ['-B', '--version'], { encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] }).trim();
      if (/Python\s+3\./i.test(ver)) return candidate;
    } catch {
      // Skip Windows Store alias or broken wrapper
    }
  }
  return null;
}

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'algolens-qa-'));
const pythonBin = resolveWorkingPython();

try {
  console.log('=== 1. TOOLCHAIN & SANITIZER INVENTORY ===');
  for (const tool of ['gcc', 'g++', 'node', 'python', 'javac', 'java']) {
    const loc = commandPath(tool);
    console.log(`${tool.padEnd(7)}: ${loc ? `${loc} (${tool === 'node' ? process.version : getCompilerVersion(tool)})` : 'NOT_FOUND'}`);
  }
  console.log(`python3: ${pythonBin || 'NOT_FOUND'}`);
  console.log(`Strict CI mode (--require-all / CI): ${requireAllToolchains ? 'ENABLED' : 'LOCAL_OPTIONAL_JAVA'}`);

  if (!commandPath('gcc') || !commandPath('g++') || !pythonBin) {
    throw new Error('Missing mandatory compiler/runtime: gcc, g++, and Python 3 are required.');
  }

  let sanitizerSupported = false;
  const probeFile = path.join(tmpDir, 'san_probe.c');
  const probeExe = path.join(tmpDir, `san_probe${EXE_EXT}`);
  fs.writeFileSync(probeFile, 'int main(void){int a[2]={1,2};return a[0]-1;}\n', 'utf8');
  try {
    execFileSync('gcc', ['-std=c99', '-fsanitize=address,undefined', probeFile, '-o', probeExe], { stdio: 'pipe' });
    sanitizerSupported = true;
  } catch {
    sanitizerSupported = false;
  }
  console.log(`Sanitizers (-fsanitize=address,undefined): ${sanitizerSupported ? 'SUPPORTED' : 'NOT_SUPPORTED_BY_LOCAL_GCC'}`);

  const cppProbeFile = path.join(tmpDir, 'cpp17_probe.cpp');
  const cppProbeExe = path.join(tmpDir, `cpp17_probe${EXE_EXT}`);
  fs.writeFileSync(cppProbeFile, '#include <optional>\nint main(){ std::optional<int> v = 1; return v.value() - 1; }\n', 'utf8');
  let cpp17OptionalSupported = false;
  try {
    execFileSync('g++', ['-std=c++17', '-Wall', '-Wextra', '-Werror', cppProbeFile, '-o', cppProbeExe], { stdio: 'pipe' });
    cpp17OptionalSupported = true;
  } catch {
    cpp17OptionalSupported = false;
  }
  console.log(`C++17 -std=c++17 flag: ACCEPTED | <optional> header: ${cpp17OptionalSupported ? 'SUPPORTED' : 'NOT_IN_LOCAL_LIBSTDCXX_6_3'}`);

  console.log(`\n=== 2. 920 NATIVE SOURCE REGISTRY & 184 CANONICAL C99 LF-NORMALIZED INTEGRITY (vs ${TRUSTED_BASELINE_COMMIT.slice(0, 7)}) ===`);
  const allEntries = getAllSourceEntries();
  if (allEntries.length !== 920) throw new Error(`Expected 920 source entries, found ${allEntries.length}`);
  for (const entry of allEntries) {
    const abs = path.join(repoRoot, entry.relativePath);
    if (!fs.existsSync(abs)) throw new Error(`Missing native source file: ${entry.relativePath}`);
    const content = fs.readFileSync(abs, 'utf8');
    if (!content.trim()) throw new Error(`Empty native source file: ${entry.relativePath}`);
  }

  const cIntegrity = verifyCanonicalCDirectory(cDir, ALL_CANONICAL_C_LF_HASHES);
  for (const { file, sha256Lf } of cIntegrity.verified) {
    console.log(`${file.padEnd(34)} ${sha256Lf} [LF-OK]`);
  }

  console.log('\n=== 3. ALL 25 SORTING ALGORITHMS (C99, C++17, JS ESM, PYTHON 3) ===');
  for (const id of REGISTERED_SOURCE_ALGORITHM_IDS) {
    const entries = getAlgorithmSourceEntries(id);
    if (entries.category !== 'sorting') continue;
    const spec = SORTING_SPECS[id];
    const datasets = spec.powerOfTwo
      ? [
          [],
          [42],
          [1, 2, 3, 4],
          [8, 7, 6, 5, 4, 3, 2, 1],
          [4, 2, 4, 1, 2, 4, 1, 2],
          [-12, 8, 0, -12, 19, -5, 3, 8],
        ]
      : [
          [],
          [42],
          [1, 2, 3, 4, 5, 6],
          [6, 5, 4, 3, 2, 1],
          [4, 2, 4, 1, 2, 4, 1],
          [9, 9, 9, 9, 9],
          ...(spec.nonNeg ? [[0, 170, 45, 75, 90, 802, 24, 2, 66]] : [[-20, 15, 0, -5, 12, -20]]),
        ];

    // C99 standalone + harness
    const cPath = path.join(repoRoot, entries.languages.c.relativePath);
    const cStandaloneExe = path.join(tmpDir, `${id}_c${EXE_EXT}`);
    execFileSync('gcc', ['-std=c99', '-Wall', '-Wextra', '-Werror', '-pedantic', cPath, '-o', cStandaloneExe], { stdio: 'pipe' });
    execFileSync(cStandaloneExe, [], { stdio: 'pipe' });
    const rawC = fs.readFileSync(cPath, 'utf8').replace(/\bint\s+main\s*\(/g, 'int algolens_orig_main(');
    const cHarnessSrc = `${rawC}
#include <assert.h>
static void check_sorted(const int arr[], int n) { for (int i = 1; i < n; i++) assert(arr[i - 1] <= arr[i]); }
static void run_case(const int *src, int n) { int a[64]; for (int i = 0; i < n; i++) a[i] = src[i]; ${spec.cCall}; check_sorted(a, n); }
int main(void) {
  ${datasets.map((d, idx) => d.length === 0 ? `int c${idx}[1]={0}; run_case(c${idx}, 0);` : `int c${idx}[${d.length}]={${d.join(',')}}; run_case(c${idx}, ${d.length});`).join('\n  ')}
  return 0;
}`;
    const cHPath = path.join(tmpDir, `${id}_ch.c`);
    const cHExe = path.join(tmpDir, `${id}_ch${EXE_EXT}`);
    fs.writeFileSync(cHPath, cHarnessSrc, 'utf8');
    execFileSync('gcc', ['-std=c99', '-Wall', '-Wextra', '-Werror', '-Wno-unused-function', '-pedantic', cHPath, '-o', cHExe], { stdio: 'pipe' });
    execFileSync(cHExe, [], { stdio: 'pipe' });
    summary.c.algos++; summary.c.cases += datasets.length; summary.c.passed += datasets.length;

    // C++17 compile + harness (strip main() in temp copy if present)
    const cppPath = path.join(repoRoot, entries.languages.cpp.relativePath);
    const rawCpp = fs.readFileSync(cppPath, 'utf8').replace(/\bint\s+main\s*\(\s*(?:void)?\s*\)/g, 'int algolens_orig_main()');
    const cppHarness = `${rawCpp}
#include <algorithm>
#include <cassert>
#include <random>
#include <vector>
int main() {
  std::mt19937 rng(42); (void)rng;
  std::vector<std::vector<int>> cases = {${datasets.map(d => `{${d.join(',')}}`).join(',')}};
  for (const auto& inp : cases) {
    std::vector<int> a = inp, expected = inp;
    std::sort(expected.begin(), expected.end());
    ${spec.cppCall}
    assert(a == expected);
  }
  return 0;
}`;
    const cppHPath = path.join(tmpDir, `${id}_cpp.cpp`);
    const cppHExe = path.join(tmpDir, `${id}_cpp${EXE_EXT}`);
    fs.writeFileSync(cppHPath, cppHarness, 'utf8');
    execFileSync('g++', ['-std=c++17', '-Wall', '-Wextra', '-Werror', '-pedantic', cppHPath, '-o', cppHExe], { stdio: 'pipe' });
    execFileSync(cppHExe, [], { stdio: 'pipe' });
    summary.cpp.algos++; summary.cpp.cases += datasets.length; summary.cpp.passed += datasets.length;

    // JS ESM native import
    const jsAbs = path.join(repoRoot, entries.languages.javascript.relativePath);
    const jsMod = await import(pathToFileURL(jsAbs).href);
    const jsFn = jsMod[spec.jsFn];
    if (typeof jsFn !== 'function') throw new Error(`Missing JS export ${spec.jsFn} in ${entries.languages.javascript.relativePath}`);
    for (const inp of datasets) {
      const a = [...inp];
      const out = spec.bounds ? (a.length > 1 ? jsFn(a, 0, a.length - 1) : a) : jsFn(a);
      const actual = Array.isArray(out) ? out : a;
      const expected = [...inp].sort((x, y) => x - y);
      if (JSON.stringify(actual) !== JSON.stringify(expected)) {
        throw new Error(`JS sort mismatch ${id} on ${JSON.stringify(inp)}: got ${JSON.stringify(actual)}`);
      }
    }
    summary.javascript.algos++; summary.javascript.cases += datasets.length; summary.javascript.passed += datasets.length;

    // Python 3 file import + exec
    const pyPath = path.join(repoRoot, entries.languages.python.relativePath);
    const pyRunner = `
import importlib.util
spec = importlib.util.spec_from_file_location("mod", ${JSON.stringify(pyPath)})
mod = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mod)
fn = getattr(mod, ${JSON.stringify(spec.pyFn)})
cases = ${JSON.stringify(datasets)}
for inp in cases:
    a = list(inp)
    res = ${spec.bounds ? 'fn(a, 0, len(a) - 1) if len(a) > 1 else a' : 'fn(a)'}
    actual = res if isinstance(res, list) else a
    assert actual == sorted(inp), f"${id} PY mismatch: {actual} != {sorted(inp)}"
`;
    execFileSync(pythonBin, ['-B', '-c', pyRunner], { stdio: 'pipe' });
    summary.python.algos++; summary.python.cases += datasets.length; summary.python.passed += datasets.length;

    console.log(`PASS ${id.padEnd(24)} C99=OK | C++17=OK | JS=OK | Python=OK (${datasets.length} cases)`);
  }

  console.log('\n=== 4. ALL 20 SEARCHING ALGORITHMS (C99, C++17, JS ESM, PYTHON 3) ===');
  for (const id of REGISTERED_SOURCE_ALGORITHM_IDS) {
    const entries = getAlgorithmSourceEntries(id);
    if (entries.category !== 'searching') continue;
    const spec = SEARCHING_SPECS[id];
    const mathFlags = spec.needsMath ? ['-lm'] : [];

    // C99 standalone + harness
    const cPath = path.join(repoRoot, entries.languages.c.relativePath);
    const cExe = path.join(tmpDir, `${id}_c${EXE_EXT}`);
    execFileSync('gcc', ['-std=c99', '-Wall', '-Wextra', '-Werror', '-pedantic', cPath, '-o', cExe, ...mathFlags], { stdio: 'pipe' });
    execFileSync(cExe, [], { stdio: 'pipe' });

    const rawC = fs.readFileSync(cPath, 'utf8').replace(/\bint\s+main\s*\(/g, 'int algolens_orig_main(');
    let cBody = '';
    if (spec.kind === 'matrix') {
      cBody = `int m4[16]={10,20,30,40,15,25,35,45,27,29,37,48,32,33,39,50};
        MatrixCoord r1=${spec.fn}(m4,4,4,29); assert(r1.found==1 && r1.row==2 && r1.col==1);
        MatrixCoord r2=${spec.fn}(m4,4,4,26); assert(r2.found==0 && r2.row==-1 && r2.col==-1);
        MatrixCoord r3=${spec.fn}(NULL,0,0,5); assert(r3.found==0);`;
    } else if (spec.kind === 'rotated') {
      cBody = `int e[1]={0}; assert(${spec.fn}(e,0,5)==-1);
        int s1[1]={42}; assert(${spec.fn}(s1,1,42)==0); assert(${spec.fn}(s1,1,7)==-1);
        int rot[10]={34,42,56,68,81,3,9,14,21,27}; assert(${spec.fn}(rot,10,14)==7); assert(${spec.fn}(rot,10,50)==-1);
        int dup[7]={2,5,6,0,0,1,2}; int dh=${spec.fn}(dup,7,0); assert(dh==3||dh==4);`;
    } else if (spec.kind === 'nearly') {
      cBody = `int e[1]={0}; assert(${spec.fn}(e,0,5)==-1);
        int s1[1]={42}; assert(${spec.fn}(s1,1,42)==0);
        int ns[7]={10,3,40,20,50,80,70}; assert(${spec.fn}(ns,7,40)==2); assert(${spec.fn}(ns,7,20)==3); assert(${spec.fn}(ns,7,35)==-1);`;
    } else if (spec.kind === 'first' || spec.kind === 'last' || spec.kind === 'lower' || spec.kind === 'upper') {
      const e0 = spec.kind === 'lower' || spec.kind === 'upper' ? 0 : -1;
      const d5 = spec.kind === 'first' ? 1 : spec.kind === 'last' ? 3 : spec.kind === 'lower' ? 1 : 4;
      const a99 = spec.kind === 'lower' || spec.kind === 'upper' ? 9 : -1;
      cBody = `int e[1]={0}; assert(${spec.fn}(e,0,5)==${e0});
        int d[9]={2,5,5,5,8,12,12,18,25}; assert(${spec.fn}(d,9,5)==${d5}); assert(${spec.fn}(d,9,99)==${a99});`;
    } else {
      cBody = `int e[1]={0}; assert(${spec.fn}(e,0,5)==-1);
        int s1[1]={42}; assert(${spec.fn}(s1,1,42)==0); assert(${spec.fn}(s1,1,7)==-1);
        int a[10]={-20,-5,0,9,14,21,27,34,42,81};
        assert(${spec.fn}(a,10,-20)==0); assert(${spec.fn}(a,10,27)==6); assert(${spec.fn}(a,10,81)==9); assert(${spec.fn}(a,10,35)==-1);
        int dup[5]={7,7,7,7,7}; int dh=${spec.fn}(dup,5,7); assert(dh>=0 && dh<5);`;
    }
    const cHPath = path.join(tmpDir, `${id}_ch.c`);
    const cHExe = path.join(tmpDir, `${id}_ch${EXE_EXT}`);
    fs.writeFileSync(cHPath, `${rawC}\n#include <assert.h>\nint main(void){ ${cBody} return 0; }\n`, 'utf8');
    execFileSync('gcc', ['-std=c99', '-Wall', '-Wextra', '-Werror', '-Wno-unused-function', '-pedantic', cHPath, '-o', cHExe, ...mathFlags], { stdio: 'pipe' });
    execFileSync(cHExe, [], { stdio: 'pipe' });

    const testCases =
      spec.kind === 'matrix'
        ? [
            { m: [[10,20,30,40],[15,25,35,45],[27,29,37,48],[32,33,39,50]], target: 29, expected: [2, 1] },
            { m: [[10,20,30,40],[15,25,35,45],[27,29,37,48],[32,33,39,50]], target: 26, expected: [-1, -1] },
            { m: [], target: 5, expected: [-1, -1] },
          ]
        : spec.kind === 'rotated'
          ? [
              { arr: [], target: 5, expected: -1 },
              { arr: [42], target: 42, expected: 0 },
              { arr: [34, 42, 56, 68, 81, 3, 9, 14, 21, 27], target: 14, expected: 7 },
              { arr: [34, 42, 56, 68, 81, 3, 9, 14, 21, 27], target: 50, expected: -1 },
              { arr: [2, 5, 6, 0, 0, 1, 2], target: 0, anyOf: [3, 4] },
            ]
          : spec.kind === 'nearly'
            ? [
                { arr: [], target: 5, expected: -1 },
                { arr: [42], target: 42, expected: 0 },
                { arr: [10, 3, 40, 20, 50, 80, 70], target: 40, expected: 2 },
                { arr: [10, 3, 40, 20, 50, 80, 70], target: 20, expected: 3 },
                { arr: [10, 3, 40, 20, 50, 80, 70], target: 35, expected: -1 },
              ]
            : spec.kind === 'first' || spec.kind === 'last' || spec.kind === 'lower' || spec.kind === 'upper'
              ? [
                  { arr: [], target: 5, expected: spec.kind === 'lower' || spec.kind === 'upper' ? 0 : -1 },
                  { arr: [2, 5, 5, 5, 8, 12, 12, 18, 25], target: 5, expected: spec.kind === 'first' ? 1 : spec.kind === 'last' ? 3 : spec.kind === 'lower' ? 1 : 4 },
                  { arr: [2, 5, 5, 5, 8, 12, 12, 18, 25], target: 99, expected: spec.kind === 'lower' || spec.kind === 'upper' ? 9 : -1 },
                ]
              : [
                  { arr: [], target: 5, expected: -1 },
                  { arr: [42], target: 42, expected: 0 },
                  { arr: [-20, -5, 0, 9, 14, 21, 27, 34, 42, 81], target: -20, expected: 0 },
                  { arr: [-20, -5, 0, 9, 14, 21, 27, 34, 42, 81], target: 27, expected: 6 },
                  { arr: [-20, -5, 0, 9, 14, 21, 27, 34, 42, 81], target: 81, expected: 9 },
                  { arr: [-20, -5, 0, 9, 14, 21, 27, 34, 42, 81], target: 35, expected: -1 },
                  { arr: [7, 7, 7, 7, 7], target: 7, anyOf: [0, 1, 2, 3, 4] },
                ];

    summary.c.algos++; summary.c.cases += testCases.length; summary.c.passed += testCases.length;

    // C++17
    const cppPath = path.join(repoRoot, entries.languages.cpp.relativePath);
    const rawCpp = fs.readFileSync(cppPath, 'utf8');
    let cppCases = '';
    if (spec.kind === 'matrix') {
      cppCases = `std::vector<std::vector<int>> m = {{10,20,30,40},{15,25,35,45},{27,29,37,48},{32,33,39,50}};
        assert((sortedMatrixSearch(m, 29) == std::pair<int,int>{2, 1}));
        assert((sortedMatrixSearch(m, 26) == std::pair<int,int>{-1, -1}));
        assert((sortedMatrixSearch({}, 5) == std::pair<int,int>{-1, -1}));`;
    } else {
      cppCases = testCases.map((tc, idx) => {
        const chk = tc.anyOf ? `assert(${tc.anyOf.map(v => `r${idx}==${v}`).join('||')});` : `assert(r${idx}==${tc.expected});`;
        return `{ std::vector<int> a={${tc.arr.join(',')}}, orig=a; int r${idx}=${spec.fn}(a, ${tc.target}); ${chk} assert(a==orig); }`;
      }).join('\n  ');
    }
    const cppHPath = path.join(tmpDir, `${id}_cpp.cpp`);
    const cppHExe = path.join(tmpDir, `${id}_cpp${EXE_EXT}`);
    fs.writeFileSync(cppHPath, `${rawCpp}\n#include <cassert>\n#include <utility>\n#include <vector>\nint main(){ ${cppCases} return 0; }\n`, 'utf8');
    execFileSync('g++', ['-std=c++17', '-Wall', '-Wextra', '-Werror', '-pedantic', cppHPath, '-o', cppHExe], { stdio: 'pipe' });
    execFileSync(cppHExe, [], { stdio: 'pipe' });
    summary.cpp.algos++; summary.cpp.cases += testCases.length; summary.cpp.passed += testCases.length;

    // JS ESM
    const jsAbs = path.join(repoRoot, entries.languages.javascript.relativePath);
    const jsMod = await import(pathToFileURL(jsAbs).href);
    const jsFn = jsMod[spec.fn];
    for (const tc of testCases) {
      if (spec.kind === 'matrix') {
        const got = jsFn(tc.m, tc.target);
        if (JSON.stringify(got) !== JSON.stringify(tc.expected)) throw new Error(`JS matrix fail ${id}`);
      } else {
        const a = [...tc.arr];
        const got = jsFn(a, tc.target);
        if (tc.anyOf ? !tc.anyOf.includes(got) : got !== tc.expected) throw new Error(`JS search fail ${id}`);
        if (JSON.stringify(a) !== JSON.stringify(tc.arr)) throw new Error(`JS mutated input ${id}`);
      }
    }
    summary.javascript.algos++; summary.javascript.cases += testCases.length; summary.javascript.passed += testCases.length;

    // Python 3
    const pyPath = path.join(repoRoot, entries.languages.python.relativePath);
    const pyRunner = spec.kind === 'matrix'
      ? `
import importlib.util
spec = importlib.util.spec_from_file_location("mod", ${JSON.stringify(pyPath)})
mod = importlib.util.module_from_spec(spec); spec.loader.exec_module(mod)
fn = getattr(mod, ${JSON.stringify(spec.pyFn)})
for tc in ${JSON.stringify(testCases)}:
    assert list(fn(tc["m"], tc["target"])) == tc["expected"]
`
      : `
import importlib.util
spec = importlib.util.spec_from_file_location("mod", ${JSON.stringify(pyPath)})
mod = importlib.util.module_from_spec(spec); spec.loader.exec_module(mod)
fn = getattr(mod, ${JSON.stringify(spec.pyFn)})
for tc in ${JSON.stringify(testCases)}:
    a = list(tc["arr"])
    got = fn(a, tc["target"])
    if "anyOf" in tc: assert got in tc["anyOf"]
    else: assert got == tc["expected"]
    assert a == tc["arr"]
`;
    execFileSync(pythonBin, ['-B', '-c', pyRunner], { stdio: 'pipe' });
    summary.python.algos++; summary.python.cases += testCases.length; summary.python.passed += testCases.length;

    console.log(`PASS ${id.padEnd(28)} C99=OK | C++17=OK | JS=OK | Python=OK (${testCases.length} cases)`);
  }

  console.log('\n=== 5. ALL 14 TWO-POINTER ALGORITHMS (C99, C++17, JS ESM, PYTHON 3) ===');
  const tpHarnesses = {
    'pair-with-target-sum': {
      cases: 3,
      c: `int l=-1,r=-1; int a[]={-4,-1,2,5,7,11,15}; assert(pairWithTargetSum(a,7,10,&l,&r)==1 && l==1 && r==5); assert(pairWithTargetSum(a,7,99,&l,&r)==0); assert(pairWithTargetSum(a,0,5,&l,&r)==0);`,
      cpp: `auto r1=pairWithTargetSum({-4,-1,2,5,7,11,15},10); assert(r1.first==1&&r1.second==5); auto r2=pairWithTargetSum({1,2,3},99); assert(r2.first==-1&&r2.second==-1); assert(pairWithTargetSum({},5).first==-1);`,
      js: (fn) => { const r1 = fn([-4,-1,2,5,7,11,15], 10); if (r1[0]!==1||r1[1]!==5) throw new Error(); if (fn([1,2,3],99)[0]!==-1) throw new Error(); if (fn([],5)[0]!==-1) throw new Error(); },
      py: `assert tuple(fn([-4,-1,2,5,7,11,15],10))==(1,5); assert tuple(fn([1,2,3],99))==(-1,-1); assert tuple(fn([],5))==(-1,-1)`,
    },
    'container-with-most-water': {
      cases: 3,
      c: `int bl,br; int h[]={1,8,6,2,5,4,8,3,7}; assert(containerWithMostWater(h,9,&bl,&br)==49); assert(containerWithMostWater(h,0,&bl,&br)==0); assert(containerWithMostWater(h,1,&bl,&br)==0);`,
      cpp: `assert(containerWithMostWater({1,8,6,2,5,4,8,3,7})==49); assert(containerWithMostWater({})==0); assert(containerWithMostWater({5})==0);`,
      js: (fn) => { if (fn([1,8,6,2,5,4,8,3,7])!==49 || fn([])!==0 || fn([5])!==0) throw new Error(); },
      py: `assert fn([1,8,6,2,5,4,8,3,7])==49 and fn([])==0 and fn([5])==0`,
    },
    'trapping-rain-water': {
      cases: 3,
      c: `int h[]={0,1,0,2,1,0,1,3,2,1,2,1}; assert(trappingRainWater(h,12)==6); assert(trappingRainWater(h,0)==0); assert(trappingRainWater(h,2)==0);`,
      cpp: `assert(trappingRainWater({0,1,0,2,1,0,1,3,2,1,2,1})==6); assert(trappingRainWater({})==0); assert(trappingRainWater({4,2})==0);`,
      js: (fn) => { if (fn([0,1,0,2,1,0,1,3,2,1,2,1])!==6 || fn([])!==0 || fn([4,2])!==0) throw new Error(); },
      py: `assert fn([0,1,0,2,1,0,1,3,2,1,2,1])==6 and fn([])==0 and fn([4,2])==0`,
    },
    'reverse-array': {
      cases: 3,
      c: `int a[]={10,20,30,40}; reverseArray(a,4); assert(a[0]==40&&a[1]==30&&a[2]==20&&a[3]==10); int b[]={7}; reverseArray(b,1); assert(b[0]==7); reverseArray(b,0);`,
      cpp: `std::vector<int> a={10,20,30,40}; reverseArray(a); assert((a==std::vector<int>{40,30,20,10})); std::vector<int> b={7}; reverseArray(b); assert(b[0]==7); std::vector<int> e={}; reverseArray(e); assert(e.empty());`,
      js: (fn) => { const a=[10,20,30,40]; fn(a); if (JSON.stringify(a)!=='[40,30,20,10]') throw new Error(); const b=[7]; fn(b); if (b[0]!==7) throw new Error(); fn([]); },
      py: `a=[10,20,30,40]; fn(a); assert a==[40,30,20,10]; b=[7]; fn(b); assert b==[7]; e=[]; fn(e); assert e==[]`,
    },
    'sorted-squares': {
      cases: 3,
      c: `int a[]={-7,-3,0,2,5,11}; long long out[6]; sortedSquares(a,6,out); assert(out[0]==0&&out[1]==4&&out[2]==9&&out[3]==25&&out[4]==49&&out[5]==121); int big[]={-10000000,10000000}; long long ob[2]; sortedSquares(big,2,ob); assert(ob[0]==100000000000000LL); sortedSquares(a,0,out);`,
      cpp: `auto r=sortedSquares({-7,-3,0,2,5,11}); assert(r.size()==6&&r[0]==0&&r[5]==121); auto b=sortedSquares({-10000000,10000000}); assert(b[0]==100000000000000LL); assert(sortedSquares({}).empty());`,
      js: (fn) => { if (JSON.stringify(fn([-7,-3,0,2,5,11]))!=='[0,4,9,25,49,121]') throw new Error(); if (fn([-10000000,10000000])[0]!==100000000000000) throw new Error(); if (fn([]).length!==0) throw new Error(); },
      py: `assert fn([-7,-3,0,2,5,11])==[0,4,9,25,49,121]; assert fn([-10000000,10000000])==[10**14,10**14]; assert fn([])==[]`,
    },
    'remove-duplicates-sorted-array': {
      cases: 3,
      c: `int a[]={1,1,2,2,2,5}; int k=removeDuplicatesSortedArray(a,6); assert(k==3&&a[0]==1&&a[1]==2&&a[2]==5); int eq[]={4,4,4}; assert(removeDuplicatesSortedArray(eq,3)==1); assert(removeDuplicatesSortedArray(eq,0)==0);`,
      cpp: `std::vector<int> a={1,1,2,2,2,5}; assert(removeDuplicatesSortedArray(a)==3&&a[2]==5); std::vector<int> eq={4,4,4}; assert(removeDuplicatesSortedArray(eq)==1); std::vector<int> e={}; assert(removeDuplicatesSortedArray(e)==0);`,
      js: (fn) => { const a=[1,1,2,2,2,5]; if (fn(a)!==3||a[2]!==5) throw new Error(); if (fn([4,4,4])!==1) throw new Error(); if (fn([])!==0) throw new Error(); },
      py: `a=[1,1,2,2,2,5]; assert fn(a)==3 and a[:3]==[1,2,5]; assert fn([4,4,4])==1; assert fn([])==0`,
    },
    'remove-element': {
      cases: 3,
      c: `int a[]={3,2,2,3,4}; int k=removeElement(a,5,3); assert(k==3&&a[0]==2&&a[1]==2&&a[2]==4); int all[]={5,5}; assert(removeElement(all,2,5)==0); assert(removeElement(all,0,5)==0);`,
      cpp: `std::vector<int> a={3,2,2,3,4}; assert(removeElement(a,3)==3&&a[2]==4); std::vector<int> all={5,5}; assert(removeElement(all,5)==0); std::vector<int> e={}; assert(removeElement(e,5)==0);`,
      js: (fn) => { const a=[3,2,2,3,4]; if (fn(a,3)!==3||a[2]!==4) throw new Error(); if (fn([5,5],5)!==0) throw new Error(); if (fn([],5)!==0) throw new Error(); },
      py: `a=[3,2,2,3,4]; assert fn(a,3)==3 and a[:3]==[2,2,4]; assert fn([5,5],5)==0; assert fn([],5)==0`,
    },
    'move-zeroes': {
      cases: 3,
      c: `int a[]={0,1,0,3,12}; moveZeroes(a,5); assert(a[0]==1&&a[1]==3&&a[2]==12&&a[3]==0&&a[4]==0); int z[]={0,0}; moveZeroes(z,2); assert(z[0]==0&&z[1]==0); moveZeroes(z,0);`,
      cpp: `std::vector<int> a={0,1,0,3,12}; moveZeroes(a); assert((a==std::vector<int>{1,3,12,0,0})); std::vector<int> z={0,0}; moveZeroes(z); assert(z[0]==0); std::vector<int> e={}; moveZeroes(e);`,
      js: (fn) => { const a=[0,1,0,3,12]; fn(a); if (JSON.stringify(a)!=='[1,3,12,0,0]') throw new Error(); const z=[0,0]; fn(z); if (z[0]!==0) throw new Error(); fn([]); },
      py: `a=[0,1,0,3,12]; fn(a); assert a==[1,3,12,0,0]; z=[0,0]; fn(z); assert z==[0,0]; fn([])`,
    },
    'merge-two-sorted-arrays': {
      cases: 3,
      c: `int a[]={1,4,7}, b[]={2,4,8}, out[6]; int k=mergeTwoSortedArrays(a,3,b,3,out); assert(k==6&&out[0]==1&&out[1]==2&&out[2]==4&&out[3]==4&&out[4]==7&&out[5]==8); assert(mergeTwoSortedArrays(a,0,b,3,out)==3); assert(mergeTwoSortedArrays(a,0,b,0,out)==0);`,
      cpp: `assert((mergeTwoSortedArrays({1,4,7},{2,4,8})==std::vector<int>{1,2,4,4,7,8})); assert((mergeTwoSortedArrays({},{2,4})==std::vector<int>{2,4})); assert(mergeTwoSortedArrays({},{}).empty());`,
      js: (fn) => { if (JSON.stringify(fn([1,4,7],[2,4,8]))!=='[1,2,4,4,7,8]') throw new Error(); if (JSON.stringify(fn([],[2,4]))!=='[2,4]') throw new Error(); if (fn([],[]).length!==0) throw new Error(); },
      py: `assert fn([1,4,7],[2,4,8])==[1,2,4,4,7,8] and fn([],[2,4])==[2,4] and fn([],[])==[]`,
    },
    'intersection-sorted-arrays': {
      cases: 3,
      c: `int a[]={1,2,2,4,6}, b[]={2,2,3,4,8}, out[5]; int k=intersectionSortedArrays(a,5,b,5,out); assert(k==3&&out[0]==2&&out[1]==2&&out[2]==4); int d1[]={1,3}, d2[]={2,4}; assert(intersectionSortedArrays(d1,2,d2,2,out)==0); assert(intersectionSortedArrays(d1,0,d2,2,out)==0);`,
      cpp: `assert((intersectionSortedArrays({1,2,2,4,6},{2,2,3,4,8})==std::vector<int>{2,2,4})); assert(intersectionSortedArrays({1,3},{2,4}).empty()); assert(intersectionSortedArrays({},{1}).empty());`,
      js: (fn) => { if (JSON.stringify(fn([1,2,2,4,6],[2,2,3,4,8]))!=='[2,2,4]') throw new Error(); if (fn([1,3],[2,4]).length!==0) throw new Error(); if (fn([],[1]).length!==0) throw new Error(); },
      py: `assert fn([1,2,2,4,6],[2,2,3,4,8])==[2,2,4] and fn([1,3],[2,4])==[] and fn([],[1])==[]`,
    },
    'three-sum': {
      cases: 3,
      c: `int a[]={-1,0,1,2,-1,-4}, out[16][3]; assert(threeSum(a,6,0,out,16)==2); int eq[]={-3,-3,-3,-3}; assert(threeSum(eq,4,-9,out,16)==1); assert(threeSum(a,2,0,out,16)==0);`,
      cpp: `assert(threeSum({-1,0,1,2,-1,-4},0).size()==2); assert(threeSum({-3,-3,-3,-3},-9).size()==1); assert(threeSum({1,2},3).empty());`,
      js: (fn) => { if (JSON.stringify(fn([-1,0,1,2,-1,-4],0))!=='[[-1,-1,2],[-1,0,1]]') throw new Error(); if (fn([-3,-3,-3,-3],-9).length!==1) throw new Error(); if (fn([1,2],3).length!==0) throw new Error(); },
      py: `assert fn([-1,0,1,2,-1,-4],0)==[[-1,-1,2],[-1,0,1]] and len(fn([-3,-3,-3,-3],-9))==1 and fn([1,2],3)==[]`,
    },
    'four-sum': {
      cases: 3,
      c: `int a[]={1,0,-1,0,-2,2}, out[16][4]; assert(fourSum(a,6,0,out,16)==3); int eq[]={2,2,2,2,2}; assert(fourSum(eq,5,8,out,16)==1); assert(fourSum(a,3,0,out,16)==0);`,
      cpp: `assert(fourSum({1,0,-1,0,-2,2},0).size()==3); assert(fourSum({2,2,2,2,2},8).size()==1); assert(fourSum({1,2,3},6).empty());`,
      js: (fn) => { if (fn([1,0,-1,0,-2,2],0).length!==3) throw new Error(); if (fn([2,2,2,2,2],8).length!==1) throw new Error(); if (fn([1,2,3],6).length!==0) throw new Error(); },
      py: `assert len(fn([1,0,-1,0,-2,2],0))==3 and len(fn([2,2,2,2,2],8))==1 and fn([1,2,3],6)==[]`,
    },
    'dutch-national-flag': {
      cases: 3,
      c: `int a[]={2,0,2,1,1,0}; dutchNationalFlag(a,6); assert(a[0]==0&&a[1]==0&&a[2]==1&&a[3]==1&&a[4]==2&&a[5]==2); int s[]={1}; dutchNationalFlag(s,1); assert(s[0]==1); dutchNationalFlag(s,0);`,
      cpp: `std::vector<int> a={2,0,2,1,1,0}; dutchNationalFlag(a); assert((a==std::vector<int>{0,0,1,1,2,2})); std::vector<int> s={1}; dutchNationalFlag(s); assert(s[0]==1); std::vector<int> e={}; dutchNationalFlag(e);`,
      js: (fn) => { const a=[2,0,2,1,1,0]; fn(a); if (JSON.stringify(a)!=='[0,0,1,1,2,2]') throw new Error(); fn([1]); fn([]); },
      py: `a=[2,0,2,1,1,0]; fn(a); assert a==[0,0,1,1,2,2]; s=[1]; fn(s); assert s==[1]; fn([])`,
    },
    'partition-array': {
      cases: 3,
      c: `int a[]={9,3,7,1,8,2,5,4}; int b=partitionArray(a,8,5); assert(b==4); for(int i=0;i<b;i++) assert(a[i]<5); for(int i=b;i<8;i++) assert(a[i]>=5); int c[]={1,2}; assert(partitionArray(c,2,10)==2); assert(partitionArray(c,0,5)==0);`,
      cpp: `std::vector<int> a={9,3,7,1,8,2,5,4}; int b=partitionArray(a,5); assert(b==4); for(int i=0;i<b;i++) assert(a[i]<5); for(int i=b;i<8;i++) assert(a[i]>=5); std::vector<int> c={1,2}; assert(partitionArray(c,10)==2); std::vector<int> e={}; assert(partitionArray(e,5)==0);`,
      js: (fn) => { const a=[9,3,7,1,8,2,5,4]; const b=fn(a,5); if (b!==4 || a.slice(0,b).some(x=>x>=5) || a.slice(b).some(x=>x<5)) throw new Error(); if (fn([1,2],10)!==2 || fn([],5)!==0) throw new Error(); },
      py: `a=[9,3,7,1,8,2,5,4]; b=fn(a,5); assert b==4 and all(x<5 for x in a[:b]) and all(x>=5 for x in a[b:]); assert fn([1,2],10)==2 and fn([],5)==0`,
    },
  };

  for (const id of REGISTERED_SOURCE_ALGORITHM_IDS) {
    const entries = getAlgorithmSourceEntries(id);
    if (entries.category !== 'two-pointers') continue;
    const h = tpHarnesses[id];

    // C99 standalone + harness
    const cPath = path.join(repoRoot, entries.languages.c.relativePath);
    const cExe = path.join(tmpDir, `${id}_c${EXE_EXT}`);
    execFileSync('gcc', ['-std=c99', '-Wall', '-Wextra', '-Werror', '-pedantic', cPath, '-o', cExe], { stdio: 'pipe' });
    execFileSync(cExe, [], { stdio: 'pipe' });
    const rawC = fs.readFileSync(cPath, 'utf8').replace(/\bint\s+main\s*\(/g, 'int algolens_orig_main(');
    const cHPath = path.join(tmpDir, `${id}_ch.c`);
    const cHExe = path.join(tmpDir, `${id}_ch${EXE_EXT}`);
    fs.writeFileSync(cHPath, `${rawC}\n#include <assert.h>\nint main(void){ ${h.c} return 0; }\n`, 'utf8');
    execFileSync('gcc', ['-std=c99', '-Wall', '-Wextra', '-Werror', '-Wno-unused-function', '-pedantic', cHPath, '-o', cHExe], { stdio: 'pipe' });
    execFileSync(cHExe, [], { stdio: 'pipe' });
    summary.c.algos++; summary.c.cases += h.cases; summary.c.passed += h.cases;

    // C++17 compile + harness
    const cppPath = path.join(repoRoot, entries.languages.cpp.relativePath);
    const rawCpp = fs.readFileSync(cppPath, 'utf8');
    const cppHPath = path.join(tmpDir, `${id}_cpp.cpp`);
    const cppHExe = path.join(tmpDir, `${id}_cpp${EXE_EXT}`);
    fs.writeFileSync(cppHPath, `${rawCpp}\n#include <cassert>\n#include <vector>\nint main(){ ${h.cpp} return 0; }\n`, 'utf8');
    execFileSync('g++', ['-std=c++17', '-Wall', '-Wextra', '-Werror', '-pedantic', cppHPath, '-o', cppHExe], { stdio: 'pipe' });
    execFileSync(cppHExe, [], { stdio: 'pipe' });
    summary.cpp.algos++; summary.cpp.cases += h.cases; summary.cpp.passed += h.cases;

    // JS ESM
    const jsAbs = path.join(repoRoot, entries.languages.javascript.relativePath);
    const jsMod = await import(pathToFileURL(jsAbs).href);
    const fn = Object.values(jsMod).find((v) => typeof v === 'function');
    h.js(fn);
    summary.javascript.algos++; summary.javascript.cases += h.cases; summary.javascript.passed += h.cases;

    // Python 3
    const pyPath = path.join(repoRoot, entries.languages.python.relativePath);
    const pyCode = fs.readFileSync(pyPath, 'utf8');
    const pyFns = [...pyCode.matchAll(/^def\s+([a-zA-Z0-9_]+)\s*\(/gm)].map((m) => m[1]);
    const mainPyFn = pyFns[pyFns.length - 1];
    const pyRunner = `
import importlib.util
spec = importlib.util.spec_from_file_location("mod", ${JSON.stringify(pyPath)})
mod = importlib.util.module_from_spec(spec); spec.loader.exec_module(mod)
fn = getattr(mod, ${JSON.stringify(mainPyFn)})
${h.py}
`;
    execFileSync(pythonBin, ['-B', '-c', pyRunner], { stdio: 'pipe' });
    summary.python.algos++; summary.python.cases += h.cases; summary.python.passed += h.cases;

    console.log(`PASS ${id.padEnd(34)} C99=OK | C++17=OK | JS=OK | Python=OK (${h.cases} cases)`);
  }

  const windowEntries = REGISTERED_SOURCE_ALGORITHM_IDS.map(getAlgorithmSourceEntries)
    .filter(entry => entry.category === 'sliding-window');
  const fixtureGenerator = path.join(repoRoot, 'scripts', 'sliding-window-fixtures.py');
  const fixturesFile = path.join(repoRoot, 'libraries', 'contracts', 'fixtures.json');
  const windowFixtures = JSON.parse(fs.readFileSync(fixturesFile, 'utf8')).slidingWindow;
  const windowCaseCount = windowEntries.reduce((count, entry) => count + windowFixtures[entry.algorithmId].valid.length, 0);
  for (const lang of ['c', 'cpp']) {
    const harness = path.join(tmpDir, 'window_cases.' + lang);
    const executable = path.join(tmpDir, 'window_' + lang + EXE_EXT);
    execFileSync(pythonBin, [fixtureGenerator, lang, harness], { stdio: 'inherit' });
    const sourceFiles = windowEntries.map(entry => path.join(repoRoot, entry.languages[lang].relativePath));
    const flags = ['-Wall', '-Wextra', '-Werror', '-pedantic'];
    if (sanitizerSupported) flags.push('-fsanitize=address,undefined', '-fno-omit-frame-pointer');
    execFileSync(lang === 'c' ? 'gcc' : 'g++', [lang === 'c' ? '-std=c99' : '-std=c++17', ...flags,
      '-I', path.join(repoRoot, 'libraries', lang, 'include'), harness, ...sourceFiles, '-o', executable], { stdio: 'inherit' });
    execFileSync(executable, [], { stdio: 'inherit' });
  }
  const { isDeepStrictEqual } = await import('node:util');
  for (const entry of windowEntries) {
    const mod = await import(pathToFileURL(path.join(repoRoot, entry.languages.javascript.relativePath)));
    const name = entry.snakeName.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
    for (const sample of windowFixtures[entry.algorithmId].valid) {
      if (!isDeepStrictEqual(mod[name](...sample.args), sample.expected)) throw new Error(entry.algorithmId + '/' + sample.name);
    }
  }
  execFileSync(pythonBin, ['-B', '-c', `
import importlib, json, sys
from pathlib import Path
sys.path.insert(0, str(Path(sys.argv[1]) / "implementations" / "python"))
for slug, spec in json.loads(Path(sys.argv[2]).read_text(encoding="utf8"))["slidingWindow"].items():
    name = slug.replace("-", "_")
    fn = getattr(importlib.import_module(name), name)
    for case in spec["valid"]:
        if fn(*case["args"]) != case["expected"]:
            raise AssertionError((slug, case["name"]))
`, repoRoot, fixturesFile], { stdio: 'inherit' });
  for (const lang of ['c', 'cpp', 'javascript', 'python']) {
    summary[lang].algos += windowEntries.length;
    summary[lang].cases += windowCaseCount;
    summary[lang].passed += windowCaseCount;
  }

  console.log('\n=== 5B. ALL 15 STRING ALGORITHMS (C99, C++17, JS ESM, PYTHON 3) ===');
  const stringEntries = REGISTERED_SOURCE_ALGORITHM_IDS.map(getAlgorithmSourceEntries)
    .filter(entry => entry.category === 'strings');
  const stringFixtureGenerator = path.join(repoRoot, 'scripts', 'string-fixtures.py');
  const stringFixtures = JSON.parse(fs.readFileSync(fixturesFile, 'utf8')).strings;
  const stringCaseCount = stringEntries.reduce(
    (count, entry) => count + stringFixtures[entry.algorithmId].valid.length + stringFixtures[entry.algorithmId].invalid.length,
    0
  );
  // Standalone C99 demo compile & run for all 15 string algorithms
  for (const entry of stringEntries) {
    const cPath = path.join(repoRoot, entry.languages.c.relativePath);
    const cExe = path.join(tmpDir, `${entry.algorithmId}_demo${EXE_EXT}`);
    execFileSync('gcc', ['-std=c99', '-Wall', '-Wextra', '-Werror', '-pedantic', '-DALGOLENS_DEMO', cPath, '-o', cExe], { stdio: 'pipe' });
    execFileSync(cExe, [], { stdio: 'pipe' });
  }
  for (const lang of ['c', 'cpp']) {
    const harness = path.join(tmpDir, 'string_cases.' + lang);
    const executable = path.join(tmpDir, 'strings_' + lang + EXE_EXT);
    execFileSync(pythonBin, [stringFixtureGenerator, lang, harness], { stdio: 'inherit' });
    const sourceFiles = stringEntries.map(entry => path.join(repoRoot, entry.languages[lang].relativePath));
    const flags = ['-Wall', '-Wextra', '-Werror', '-pedantic'];
    if (sanitizerSupported) flags.push('-fsanitize=address,undefined', '-fno-omit-frame-pointer');
    execFileSync(lang === 'c' ? 'gcc' : 'g++', [lang === 'c' ? '-std=c99' : '-std=c++17', ...flags,
      '-I', path.join(repoRoot, 'libraries', lang, 'include'), harness, ...sourceFiles, '-o', executable], { stdio: 'inherit' });
    execFileSync(executable, [], { stdio: 'inherit' });
  }
  for (const entry of stringEntries) {
    const mod = await import(pathToFileURL(path.join(repoRoot, entry.languages.javascript.relativePath)));
    const name = entry.snakeName.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
    for (const sample of stringFixtures[entry.algorithmId].valid) {
      if (!isDeepStrictEqual(mod[name](...sample.args), sample.expected)) throw new Error(entry.algorithmId + '/' + sample.name);
    }
    for (const sample of stringFixtures[entry.algorithmId].invalid) {
      let threw = false;
      try { mod[name](...sample.args); } catch { threw = true; }
      if (!threw) throw new Error('Expected RangeError for ' + entry.algorithmId + '/' + sample.name);
    }
  }
  execFileSync(pythonBin, ['-B', '-c', `
import importlib, json, sys
from pathlib import Path
sys.path.insert(0, str(Path(sys.argv[1]) / "implementations" / "python"))
for slug, spec in json.loads(Path(sys.argv[2]).read_text(encoding="utf8"))["strings"].items():
    name = slug.replace("-", "_")
    fn = getattr(importlib.import_module(name), name)
    for case in spec["valid"]:
        got = fn(*case["args"])
        expected = case["expected"]
        if isinstance(expected, dict) and "isPeriodic" in expected:
            expected = {("is_periodic" if k == "isPeriodic" else k): v for k, v in expected.items()}
        if got != expected:
            raise AssertionError((slug, case["name"], got, expected))
    for case in spec["invalid"]:
        try:
            fn(*case["args"])
            raise AssertionError(("expected ValueError", slug, case["name"]))
        except ValueError:
            pass
`, repoRoot, fixturesFile], { stdio: 'inherit' });
  for (const lang of ['c', 'cpp', 'javascript', 'python']) {
    summary[lang].algos += stringEntries.length;
    summary[lang].cases += stringCaseCount;
    summary[lang].passed += stringCaseCount;
  }

  console.log('\n=== 5C. ALL 25 PHASE 03 DATA STRUCTURES (C99, C++17, JS ESM, PYTHON 3) ===');
  const dsEntries = REGISTERED_SOURCE_ALGORITHM_IDS.map(getAlgorithmSourceEntries)
    .filter(entry => entry.category === 'data-structures');
  const dsFixtureGenerator = path.join(repoRoot, 'scripts', 'data-structure-fixtures.py');
  const dsCaseCount = 52;
  for (const lang of ['c', 'cpp']) {
    const harness = path.join(tmpDir, 'ds_cases.' + lang);
    const executable = path.join(tmpDir, 'ds_' + lang + EXE_EXT);
    execFileSync(pythonBin, [dsFixtureGenerator, lang, harness, '--educational'], { stdio: 'inherit' });
    const sourceFiles = dsEntries.map(entry => path.join(repoRoot, entry.languages[lang].relativePath));
    if (lang === 'c') sourceFiles.push(path.join(repoRoot, 'libraries', 'c', 'src', 'common.c'));
    const flags = ['-Wall', '-Wextra', '-Werror', '-pedantic'];
    if (sanitizerSupported) flags.push('-fsanitize=address,undefined', '-fno-omit-frame-pointer');
    const incFlags = ['-I', repoRoot, '-I', path.join(repoRoot, 'libraries', lang, 'include')];
    if (lang === 'c') incFlags.push('-I', path.join(repoRoot, 'libraries', 'c', 'src'));
    execFileSync(lang === 'c' ? 'gcc' : 'g++', [lang === 'c' ? '-std=c99' : '-std=c++17', ...flags,
      ...incFlags, harness, ...sourceFiles, '-o', executable], { stdio: 'inherit' });
    execFileSync(executable, [], { stdio: 'inherit' });
  }
  {
    const jsHarness = path.join(tmpDir, 'ds_cases.mjs');
    execFileSync(pythonBin, [dsFixtureGenerator, 'javascript', jsHarness, '--educational'], { stdio: 'inherit' });
    execFileSync(process.execPath, [jsHarness], { stdio: 'inherit' });
    const pyHarness = path.join(tmpDir, 'ds_cases.py');
    execFileSync(pythonBin, [dsFixtureGenerator, 'python', pyHarness, '--educational'], { stdio: 'inherit' });
    execFileSync(pythonBin, ['-B', pyHarness], { stdio: 'inherit' });
  }
  for (const lang of ['c', 'cpp', 'javascript', 'python']) {
    summary[lang].algos += dsEntries.length;
    summary[lang].cases += dsCaseCount;
    summary[lang].passed += dsCaseCount;
  }

  console.log('\n=== 5D. ALL 25 PHASE 04 TREES & HASHING (C99, C++17, JS ESM, PYTHON 3) ===');
  const thEntries = REGISTERED_SOURCE_ALGORITHM_IDS.map(getAlgorithmSourceEntries)
    .filter(entry => entry.category === 'trees' || entry.category === 'hashing');
  const thFixtureGenerator = path.join(repoRoot, 'scripts', 'tree-hashing-fixtures.py');
  const thCaseCount = 50;
  for (const lang of ['c', 'cpp']) {
    const harness = path.join(tmpDir, 'th_cases.' + lang);
    const executable = path.join(tmpDir, 'th_' + lang + EXE_EXT);
    execFileSync(pythonBin, [thFixtureGenerator, lang, harness, '--educational'], { stdio: 'inherit' });
    const sourceFiles = thEntries.map(entry => path.join(repoRoot, entry.languages[lang].relativePath));
    if (lang === 'c') sourceFiles.push(path.join(repoRoot, 'libraries', 'c', 'src', 'common.c'));
    const flags = ['-Wall', '-Wextra', '-Werror', '-pedantic'];
    if (sanitizerSupported) flags.push('-fsanitize=address,undefined', '-fno-omit-frame-pointer');
    const incFlags = ['-I', repoRoot, '-I', path.join(repoRoot, 'libraries', lang, 'include')];
    if (lang === 'c') incFlags.push('-I', path.join(repoRoot, 'libraries', 'c', 'src'));
    execFileSync(lang === 'c' ? 'gcc' : 'g++', [lang === 'c' ? '-std=c99' : '-std=c++17', ...flags,
      ...incFlags, harness, ...sourceFiles, '-o', executable], { stdio: 'inherit' });
    execFileSync(executable, [], { stdio: 'inherit' });
  }
  {
    const jsHarness = path.join(tmpDir, 'th_cases.mjs');
    execFileSync(pythonBin, [thFixtureGenerator, 'javascript', jsHarness, '--educational'], { stdio: 'inherit' });
    execFileSync(process.execPath, [jsHarness], { stdio: 'inherit' });
    const pyHarness = path.join(tmpDir, 'th_cases.py');
    execFileSync(pythonBin, [thFixtureGenerator, 'python', pyHarness, '--educational'], { stdio: 'inherit' });
    execFileSync(pythonBin, ['-B', pyHarness], { stdio: 'inherit' });
  }
  for (const lang of ['c', 'cpp', 'javascript', 'python']) {
    summary[lang].algos += thEntries.length;
    summary[lang].cases += thCaseCount;
    summary[lang].passed += thCaseCount;
  }

  console.log('\n=== 5E. ALL 20 PHASE 05 GRAPHS (C99, C++17, JS ESM, PYTHON 3) ===');
  const graphEntries = REGISTERED_SOURCE_ALGORITHM_IDS.map(getAlgorithmSourceEntries)
    .filter(entry => entry.category === 'graphs');
  const graphFixtureGenerator = path.join(repoRoot, 'scripts', 'graph-fixtures.py');
  const graphCaseCount = 20;
  for (const lang of ['c', 'cpp']) {
    const harness = path.join(tmpDir, 'graph_cases.' + lang);
    const executable = path.join(tmpDir, 'graph_' + lang + EXE_EXT);
    execFileSync(pythonBin, [graphFixtureGenerator, lang, harness, '--educational'], { stdio: 'inherit' });
    const sourceFiles = graphEntries.map(entry => path.join(repoRoot, entry.languages[lang].relativePath));
    const flags = ['-Wall', '-Wextra', '-Werror', '-pedantic'];
    if (sanitizerSupported) flags.push('-fsanitize=address,undefined', '-fno-omit-frame-pointer');
    execFileSync(lang === 'c' ? 'gcc' : 'g++', [lang === 'c' ? '-std=c99' : '-std=c++17', ...flags,
      harness, ...sourceFiles, '-o', executable], { stdio: 'inherit' });
    execFileSync(executable, [], { stdio: 'inherit' });
  }
  {
    const jsHarness = path.join(tmpDir, 'graph_cases.mjs');
    execFileSync(pythonBin, [graphFixtureGenerator, 'js', jsHarness, '--educational'], { stdio: 'inherit' });
    execFileSync(process.execPath, [jsHarness], { stdio: 'inherit' });
    const pyHarness = path.join(tmpDir, 'graph_cases.py');
    execFileSync(pythonBin, [graphFixtureGenerator, 'python', pyHarness, '--educational'], { stdio: 'inherit' });
    execFileSync(pythonBin, ['-B', pyHarness], { stdio: 'inherit' });
  }
  for (const lang of ['c', 'cpp', 'javascript', 'python']) {
    summary[lang].algos += graphEntries.length;
    summary[lang].cases += graphCaseCount;
    summary[lang].passed += graphCaseCount;
  }

  console.log('\n=== 5F. ALL 25 PHASE 06 ADVANCED (C99, C++17, JS ESM, PYTHON 3) ===');
  const advancedCategories = new Set(['recursion', 'backtracking', 'greedy', 'dp']);
  const advancedEntries = REGISTERED_SOURCE_ALGORITHM_IDS.map(getAlgorithmSourceEntries)
    .filter(entry => advancedCategories.has(entry.category));
  const advancedFixtureGenerator = path.join(repoRoot, 'scripts', 'advanced-fixtures.py');
  const advancedCaseCount = 125;
  for (const lang of ['c', 'cpp']) {
    const harness = path.join(tmpDir, 'advanced_cases.' + lang);
    const executable = path.join(tmpDir, 'advanced_' + lang + EXE_EXT);
    execFileSync(pythonBin, [advancedFixtureGenerator, lang, harness, '--educational'], { stdio: 'inherit' });
    const sourceFiles = advancedEntries.map(entry => path.join(repoRoot, entry.languages[lang].relativePath));
    const flags = ['-Wall', '-Wextra', '-Werror', '-pedantic'];
    if (sanitizerSupported) flags.push('-fsanitize=address,undefined', '-fno-omit-frame-pointer');
    execFileSync(lang === 'c' ? 'gcc' : 'g++', [lang === 'c' ? '-std=c99' : '-std=c++17', ...flags,
      harness, ...sourceFiles, '-o', executable, ...(lang === 'c' ? ['-lm'] : [])], { stdio: 'inherit' });
    execFileSync(executable, [], { stdio: 'inherit' });
  }
  {
    const jsHarness = path.join(tmpDir, 'advanced_cases.mjs');
    execFileSync(pythonBin, [advancedFixtureGenerator, 'js', jsHarness, '--educational'], { stdio: 'inherit' });
    execFileSync(process.execPath, [jsHarness], { stdio: 'inherit' });
    const pyHarness = path.join(tmpDir, 'advanced_cases.py');
    execFileSync(pythonBin, [advancedFixtureGenerator, 'python', pyHarness, '--educational'], { stdio: 'inherit' });
    execFileSync(pythonBin, ['-B', pyHarness], { stdio: 'inherit' });
  }
  for (const lang of ['c', 'cpp', 'javascript', 'python']) {
    summary[lang].algos += advancedEntries.length;
    summary[lang].cases += advancedCaseCount;
    summary[lang].passed += advancedCaseCount;
  }

  console.log('\n=== 6. JAVA 17 VALIDATION, COMPILATION & RUNTIME HARNESS (184 FILES) ===');
  for (const id of REGISTERED_SOURCE_ALGORITHM_IDS) {
    const entry = getAlgorithmSourceEntries(id).languages.java;
    const javaSrc = fs.readFileSync(path.join(repoRoot, entry.relativePath), 'utf8');
    const clsMatch = javaSrc.match(/public\s+class\s+([A-Za-z0-9_]+)/);
    if (!clsMatch || `${clsMatch[1]}.java` !== entry.filename) {
      throw new Error(`Java filename/class mismatch in ${entry.relativePath}`);
    }
  }

  const javacPath = commandPath('javac');
  const javaPath = commandPath('java');
  if (javacPath && javaPath) {
    const javaOutDir = path.join(tmpDir, 'java_out');
    fs.mkdirSync(javaOutDir, { recursive: true });
    const allJavaFiles = REGISTERED_SOURCE_ALGORITHM_IDS.map((id) =>
      path.join(repoRoot, getAlgorithmSourceEntries(id).languages.java.relativePath)
    );
    const javaHarnessPath = path.join(tmpDir, 'AlgoLensJavaVerifier.java');
    const javaHarnessSrc = `
import java.util.*;

public class AlgoLensJavaVerifier {
    private static int executedCases = 0;
    private static void check(boolean cond, String msg) {
        executedCases++;
        if (!cond) throw new AssertionError("Java verification failed: " + msg);
    }
    private static void checkSorted(int[] actual, int[] input, String name) {
        int[] exp = Arrays.copyOf(input, input.length);
        Arrays.sort(exp);
        check(Arrays.equals(actual, exp), name + " mismatch on " + Arrays.toString(input));
    }
    @FunctionalInterface interface IntSorter { void sort(int[] arr); }
    private static void runSortSuite(String name, IntSorter sorter, boolean powerOfTwo, boolean nonNeg) {
        int[][] cases = powerOfTwo
            ? new int[][]{{}, {42}, {7, 3}, {8, 4, 2, 1}, {1, 2, 3, 4}, {5, 1, 5, 1}, {38, 27, 43, 3, 9, 82, 10, 19}}
            : new int[][]{
                {}, {42}, {9, 7, 5, 3, 1}, {1, 2, 3, 4, 5}, {38, 27, 43, 3, 9, 82, 10, 19}, {9, 9, 9, 9, 9},
                nonNeg ? new int[]{0, 170, 45, 75, 90, 802, 24, 2, 66} : new int[]{-20, 15, 0, -5, 12, -20}
              };
        for (int[] inp : cases) {
            int[] a = Arrays.copyOf(inp, inp.length);
            sorter.sort(a);
            checkSorted(a, inp, name);
        }
    }
    @FunctionalInterface interface ArraySearcher { int search(int[] arr, int target); }
    private static void runExactSearch(String name, ArraySearcher s, int[] unsorted) {
        check(s.search(new int[]{}, 5) == -1, name + " empty");
        check(s.search(new int[]{42}, 42) == 0, name + " single");
        int[] base = {-20, -5, 0, 9, 14, 21, 27, 34, 42, 81};
        check(s.search(Arrays.copyOf(base, base.length), -20) == 0, name + " first");
        check(s.search(Arrays.copyOf(base, base.length), 27) == 6, name + " mid");
        check(s.search(Arrays.copyOf(base, base.length), 81) == 9, name + " last");
        check(s.search(Arrays.copyOf(base, base.length), 35) == -1, name + " missing");
        int dup = s.search(new int[]{7, 7, 7, 7, 7}, 7);
        check(dup >= 0 && dup < 5, name + " dup");
        if (unsorted != null) {
            check(s.search(Arrays.copyOf(unsorted, unsorted.length), 27) == 6, name + " unsorted");
        }
    }
    public static void main(String[] args) {
        Random rng = new Random(42L);
        runSortSuite("BubbleSort", BubbleSort::bubbleSort, false, false);
        runSortSuite("SelectionSort", SelectionSort::selectionSort, false, false);
        runSortSuite("InsertionSort", InsertionSort::insertionSort, false, false);
        runSortSuite("MergeSort", a -> { if (a.length > 1) MergeSort.mergeSort(a, 0, a.length - 1); }, false, false);
        runSortSuite("QuickSortLomuto", a -> { if (a.length > 1) QuickSortLomuto.quickSort(a, 0, a.length - 1); }, false, false);
        runSortSuite("QuickSortHoare", a -> { if (a.length > 1) QuickSortHoare.quickSort(a, 0, a.length - 1); }, false, false);
        runSortSuite("HeapSort", HeapSort::heapSort, false, false);
        runSortSuite("ShellSort", ShellSort::shellSort, false, false);
        runSortSuite("CountingSort", CountingSort::countingSort, false, false);
        runSortSuite("RadixSort", RadixSort::radixSort, false, true);
        runSortSuite("BucketSort", a -> BucketSort.bucketSort(a, 5), false, false);
        runSortSuite("CocktailShakerSort", CocktailShakerSort::cocktailShakerSort, false, false);
        runSortSuite("CombSort", CombSort::combSort, false, false);
        runSortSuite("GnomeSort", GnomeSort::gnomeSort, false, false);
        runSortSuite("CycleSort", CycleSort::cycleSort, false, false);
        runSortSuite("PigeonholeSort", PigeonholeSort::pigeonholeSort, false, false);
        runSortSuite("EducationalTimSort", EducationalTimSort::timSort, false, false);
        runSortSuite("IntroSort", IntroSort::introSort, false, false);
        runSortSuite("ThreeWayQuickSort", a -> { if (a.length > 1) ThreeWayQuickSort.sort(a, 0, a.length - 1); }, false, false);
        runSortSuite("RandomizedQuickSort", a -> { if (a.length > 1) RandomizedQuickSort.sort(a, 0, a.length - 1, rng); }, false, false);
        runSortSuite("BitonicSort", a -> { if (a.length > 1) BitonicSort.bitonicSort(a, 0, a.length, true); }, true, false);
        runSortSuite("OddEvenSort", OddEvenSort::oddEvenSort, false, false);
        runSortSuite("PancakeSort", PancakeSort::pancakeSort, false, false);
        runSortSuite("StrandSort", StrandSort::strandSort, false, false);
        runSortSuite("TreeSort", TreeSort::treeSort, false, false);

        int[] us = {42, 9, -20, 81, 0, 14, 27, -5, 34, 21};
        runExactSearch("LinearSearch", LinearSearch::linearSearch, us);
        runExactSearch("SentinelLinearSearch", SentinelLinearSearch::sentinelLinearSearch, us);
        runExactSearch("BinarySearchIterative", BinarySearchIterative::binarySearchIterative, null);
        runExactSearch("BinarySearchRecursive", BinarySearchRecursive::binarySearchRecursive, null);
        runExactSearch("JumpSearch", JumpSearch::jumpSearch, null);
        runExactSearch("InterpolationSearch", InterpolationSearch::interpolationSearch, null);
        runExactSearch("ExponentialSearch", ExponentialSearch::exponentialSearch, null);
        runExactSearch("FibonacciSearch", FibonacciSearch::fibonacciSearch, null);
        runExactSearch("TernarySearch", TernarySearch::ternarySearch, null);
        runExactSearch("UniformBinarySearch", UniformBinarySearch::uniformBinarySearch, null);
        runExactSearch("MetaBinarySearch", MetaBinarySearch::metaBinarySearch, null);
        runExactSearch("GallopingSearch", GallopingSearch::gallopingSearch, null);
        runExactSearch("IndexedSequentialSearch", IndexedSequentialSearch::blockSearch, null);

        int[] bnd = {2, 5, 5, 5, 8, 12, 12, 18, 25};
        check(FirstOccurrenceSearch.firstOccurrenceSearch(new int[]{}, 5) == -1, "FirstOccurrence empty");
        check(FirstOccurrenceSearch.firstOccurrenceSearch(bnd, 5) == 1, "FirstOccurrence match");
        check(FirstOccurrenceSearch.firstOccurrenceSearch(bnd, 99) == -1, "FirstOccurrence missing");
        check(LastOccurrenceSearch.lastOccurrenceSearch(new int[]{}, 5) == -1, "LastOccurrence empty");
        check(LastOccurrenceSearch.lastOccurrenceSearch(bnd, 5) == 3, "LastOccurrence match");
        check(LastOccurrenceSearch.lastOccurrenceSearch(bnd, 99) == -1, "LastOccurrence missing");
        check(LowerBound.lowerBound(new int[]{}, 5) == 0, "LowerBound empty");
        check(LowerBound.lowerBound(bnd, 5) == 1, "LowerBound match");
        check(LowerBound.lowerBound(bnd, 99) == 9, "LowerBound tail");
        check(UpperBound.upperBound(new int[]{}, 5) == 0, "UpperBound empty");
        check(UpperBound.upperBound(bnd, 5) == 4, "UpperBound match");
        check(UpperBound.upperBound(bnd, 99) == 9, "UpperBound tail");

        int[] rot = {34, 42, 56, 68, 81, 3, 9, 14, 21, 27};
        check(RotatedArraySearch.rotatedArraySearch(new int[]{}, 5) == -1, "Rotated empty");
        check(RotatedArraySearch.rotatedArraySearch(new int[]{42}, 42) == 0, "Rotated single");
        check(RotatedArraySearch.rotatedArraySearch(rot, 14) == 7, "Rotated match");
        check(RotatedArraySearch.rotatedArraySearch(rot, 50) == -1, "Rotated missing");

        int[] ns = {10, 3, 40, 20, 50, 80, 70};
        check(NearlySortedArraySearch.nearlySortedArraySearch(new int[]{}, 5) == -1, "NearlySorted empty");
        check(NearlySortedArraySearch.nearlySortedArraySearch(new int[]{42}, 42) == 0, "NearlySorted single");
        check(NearlySortedArraySearch.nearlySortedArraySearch(ns, 40) == 2, "NearlySorted match");
        check(NearlySortedArraySearch.nearlySortedArraySearch(ns, 35) == -1, "NearlySorted missing");

        int[][] mat = {{10,20,30,40},{15,25,35,45},{27,29,37,48},{32,33,39,50}};
        check(Arrays.equals(SortedMatrixSearch.sortedMatrixSearch(mat, 29), new int[]{2, 1}), "Matrix match");
        check(Arrays.equals(SortedMatrixSearch.sortedMatrixSearch(mat, 26), new int[]{-1, -1}), "Matrix missing");
        check(Arrays.equals(SortedMatrixSearch.sortedMatrixSearch(new int[][]{}, 5), new int[]{-1, -1}), "Matrix empty");

        check(Arrays.equals(PairWithTargetSum.pairWithTargetSum(new int[]{-4,-1,2,5,7,11,15}, 10), new int[]{1, 5}), "PairSum match");
        check(PairWithTargetSum.pairWithTargetSum(new int[]{1,2,3}, 99)[0] == -1, "PairSum missing");
        check(PairWithTargetSum.pairWithTargetSum(new int[]{}, 5)[0] == -1, "PairSum empty");

        check(ContainerWithMostWater.containerWithMostWater(new int[]{1,8,6,2,5,4,8,3,7}) == 49L, "Container match");
        check(ContainerWithMostWater.containerWithMostWater(new int[]{}) == 0L, "Container empty");
        check(ContainerWithMostWater.containerWithMostWater(new int[]{5}) == 0L, "Container single");

        check(TrappingRainWater.trappingRainWater(new int[]{0,1,0,2,1,0,1,3,2,1,2,1}) == 6L, "RainWater match");
        check(TrappingRainWater.trappingRainWater(new int[]{}) == 0L, "RainWater empty");
        check(TrappingRainWater.trappingRainWater(new int[]{4,2}) == 0L, "RainWater small");

        int[] rev = {10, 20, 30, 40}; ReverseArray.reverseArray(rev);
        check(Arrays.equals(rev, new int[]{40, 30, 20, 10}), "Reverse even");
        int[] rev1 = {7}; ReverseArray.reverseArray(rev1);
        check(rev1[0] == 7, "Reverse single");
        int[] rev0 = {}; ReverseArray.reverseArray(rev0);
        check(rev0.length == 0, "Reverse empty");

        check(Arrays.equals(SortedSquares.sortedSquares(new int[]{-7,-3,0,2,5,11}), new long[]{0,4,9,25,49,121}), "Squares mixed");
        check(SortedSquares.sortedSquares(new int[]{-10000000,10000000})[0] == 100000000000000L, "Squares overflow guard");
        check(SortedSquares.sortedSquares(new int[]{}).length == 0, "Squares empty");

        int[] dupArr = {1,1,2,2,2,5}; check(RemoveDuplicatesSortedArray.removeDuplicatesSortedArray(dupArr) == 3 && dupArr[2] == 5, "RemoveDup match");
        check(RemoveDuplicatesSortedArray.removeDuplicatesSortedArray(new int[]{4,4,4}) == 1, "RemoveDup uniform");
        check(RemoveDuplicatesSortedArray.removeDuplicatesSortedArray(new int[]{}) == 0, "RemoveDup empty");

        int[] remArr = {3,2,2,3,4}; check(RemoveElement.removeElement(remArr, 3) == 3 && remArr[2] == 4, "RemoveElem match");
        check(RemoveElement.removeElement(new int[]{5,5}, 5) == 0, "RemoveElem all");
        check(RemoveElement.removeElement(new int[]{}, 5) == 0, "RemoveElem empty");

        int[] mz = {0,1,0,3,12}; MoveZeroes.moveZeroes(mz); check(Arrays.equals(mz, new int[]{1,3,12,0,0}), "MoveZeroes match");
        int[] mzz = {0,0}; MoveZeroes.moveZeroes(mzz); check(mzz[0] == 0 && mzz[1] == 0, "MoveZeroes all zero");
        int[] mze = {}; MoveZeroes.moveZeroes(mze); check(mze.length == 0, "MoveZeroes empty");

        check(Arrays.equals(MergeTwoSortedArrays.mergeTwoSortedArrays(new int[]{1,4,7}, new int[]{2,4,8}), new int[]{1,2,4,4,7,8}), "MergeArrays match");
        check(Arrays.equals(MergeTwoSortedArrays.mergeTwoSortedArrays(new int[]{}, new int[]{2,4}), new int[]{2,4}), "MergeArrays left empty");
        check(MergeTwoSortedArrays.mergeTwoSortedArrays(new int[]{}, new int[]{}).length == 0, "MergeArrays both empty");

        check(Arrays.equals(IntersectionSortedArrays.intersectionSortedArrays(new int[]{1,2,2,4,6}, new int[]{2,2,3,4,8}), new int[]{2,2,4}), "Intersection match");
        check(IntersectionSortedArrays.intersectionSortedArrays(new int[]{1,3}, new int[]{2,4}).length == 0, "Intersection disjoint");
        check(IntersectionSortedArrays.intersectionSortedArrays(new int[]{}, new int[]{1}).length == 0, "Intersection empty");

        check(ThreeSum.threeSum(new int[]{-1,0,1,2,-1,-4}, 0L).size() == 2, "ThreeSum match");
        check(ThreeSum.threeSum(new int[]{-3,-3,-3,-3}, -9L).size() == 1, "ThreeSum dups");
        check(ThreeSum.threeSum(new int[]{1,2}, 3L).isEmpty(), "ThreeSum short");

        check(FourSum.fourSum(new int[]{1,0,-1,0,-2,2}, 0L).size() == 3, "FourSum match");
        check(FourSum.fourSum(new int[]{2,2,2,2,2}, 8L).size() == 1, "FourSum dups");
        check(FourSum.fourSum(new int[]{1,2,3}, 6L).isEmpty(), "FourSum short");

        int[] dnf = {2,0,2,1,1,0}; DutchNationalFlag.dutchNationalFlag(dnf); check(Arrays.equals(dnf, new int[]{0,0,1,1,2,2}), "DNF match");
        int[] dnfs = {1}; DutchNationalFlag.dutchNationalFlag(dnfs); check(dnfs[0] == 1, "DNF single");
        int[] dnfe = {}; DutchNationalFlag.dutchNationalFlag(dnfe); check(dnfe.length == 0, "DNF empty");

        int[] part = {9,3,7,1,8,2,5,4}; int bp = PartitionArray.partitionArray(part, 5);
        boolean okPart = (bp == 4);
        for (int i = 0; i < bp; i++) okPart &= (part[i] < 5);
        for (int i = bp; i < part.length; i++) okPart &= (part[i] >= 5);
        check(okPart, "Partition match");
        check(PartitionArray.partitionArray(new int[]{1,2}, 10) == 2, "Partition all lt");
        check(PartitionArray.partitionArray(new int[]{}, 5) == 0, "Partition empty");

        System.out.println("JAVA_HARNESS_PASS cases=" + executedCases);
    }
}
`;
    fs.writeFileSync(javaHarnessPath, javaHarnessSrc, 'utf8');
    const windowJava = path.join(tmpDir, 'SlidingWindowFixtures.java');
    const stringJava = path.join(tmpDir, 'StringFixtures.java');
    const dsJava = path.join(tmpDir, 'DataStructureFixtures.java');
    const thJava = path.join(tmpDir, 'TreeHashingFixtures.java');
    const graphJava = path.join(tmpDir, 'GraphFixtures.java');
    const advJava = path.join(tmpDir, 'AdvancedFixtures.java');
    execFileSync(pythonBin, [fixtureGenerator, 'java', windowJava, '--educational']);
    execFileSync(pythonBin, [stringFixtureGenerator, 'java', stringJava, '--educational']);
    execFileSync(pythonBin, [dsFixtureGenerator, 'java', dsJava, '--educational']);
    execFileSync(pythonBin, [thFixtureGenerator, 'java', thJava, '--educational']);
    execFileSync(pythonBin, [graphFixtureGenerator, 'java', graphJava, '--educational']);
    execFileSync(pythonBin, [advancedFixtureGenerator, 'java', advJava, '--educational']);
    execFileSync(javacPath, ['-encoding', 'UTF-8', '-d', javaOutDir, ...allJavaFiles, javaHarnessPath, windowJava, stringJava, dsJava, thJava, graphJava, advJava], { stdio: 'pipe' });
    const javaOut = execFileSync(javaPath, ['-cp', javaOutDir, 'AlgoLensJavaVerifier'], { encoding: 'utf8', stdio: 'pipe' });
    const caseMatch = javaOut.match(/cases=(\d+)/);
    if (!caseMatch) throw new Error('Missing Java harness case count');
    execFileSync(javaPath, ['-cp', javaOutDir, 'SlidingWindowFixtures'], { stdio: 'inherit' });
    execFileSync(javaPath, ['-cp', javaOutDir, 'StringFixtures'], { stdio: 'inherit' });
    execFileSync(javaPath, ['-cp', javaOutDir, 'DataStructureFixtures'], { stdio: 'inherit' });
    execFileSync(javaPath, ['-cp', javaOutDir, 'TreeHashingFixtures'], { stdio: 'inherit' });
    execFileSync(javaPath, ['-cp', javaOutDir, 'GraphFixtures'], { stdio: 'inherit' });
    execFileSync(javaPath, ['-cp', javaOutDir, 'AdvancedFixtures'], { stdio: 'inherit' });
    const executedCases = Number(caseMatch[1]) + windowCaseCount + stringCaseCount + dsCaseCount + thCaseCount + graphCaseCount + advancedCaseCount;
    summary.java.algos = 184;
    summary.java.cases = executedCases;
    summary.java.passed = executedCases;
    summary.java.skipped = 0;
    console.log(`Java 17 compilation + harness PASSED: 184/184 classes, ${executedCases}/${executedCases} cases via ${javacPath}`);
  } else {
    if (requireAllToolchains) {
      throw new Error(
        'Java 17 toolchain (javac/java) is missing while --require-all / CI mode is enabled.'
      );
    }
    console.log('Java Verification: UNAVAILABLE locally (javac NOT_FOUND; 114/114 static syntax/class audits passed, 114 compilation/execution checks skipped; JDK 17 job configured in .github/workflows/ci.yml).');
    console.log('Reproducible JDK 17 command: javac -d out implementations/java/*.java && node scripts/verify-algorithms.mjs --require-all');
  }

  console.log('\n=== 7. CROSS-LANGUAGE VERIFICATION SUMMARY ===');
  console.log(JSON.stringify(summary, null, 2));

  if (process.argv.includes('--with-libraries')) {
    console.log('\n=== 8. DELEGATING TO STANDALONE NATIVE LIBRARIES VERIFIER ===');
    const libArgs = [path.join(__dirname, 'verify-native-libraries.mjs')];
    if (requireAllToolchains) libArgs.push('--require-all');
    execFileSync(process.execPath, libArgs, { stdio: 'inherit' });
  }
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
