#!/usr/bin/env node
/**
 * Reusable local multi-runtime verification harness for AlgoLens (Phase 01.COMPLETE.QA).
 * Verifies:
 *  - All 25 canonical C99 SHA-256 fingerprints & 7 baseline immutability checks
 *  - Strict C99 compilation (`-std=c99 -Wall -Wextra -Werror -pedantic`), sanitizer probe,
 *    and multi-distribution execution harnesses in temporary OS directories
 *  - C++ (`g++ -std=c++17`), JavaScript (`node`), and Python (`python`) execution for 18 new adapters
 *  - `javac` availability check (with documented JDK invocation instructions when absent)
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');
const cDir = path.join(repoRoot, 'implementations', 'c');

const BASELINE_HASHES = {
  'bubble_sort.c': '2D1F8E2F68970A461B43BD104CFE1DF93523D556924FDE41D5BDBE6760154007',
  'heap_sort.c': '4072CCAC38FB845BBB9DE6B9C2469C49EE613F3A231159425FF20EEA6CCC9E8C',
  'insertion_sort.c': '0A4C071712C7491CCC1B95F03DECABFA989553C0E7DEBB7A161E9F488088CC04',
  'merge_sort.c': '84B2D402E65A6F058E907F36E2596CC28D402B3CB6518BB6A03784CD17978A43',
  'quick_sort_hoare.c': '86CF6A81F069C53D0C8A06D68601F588372086AF09B21BDF79BA5030CEA2FBF8',
  'quick_sort_lomuto.c': '9432363675B26C47C1C0B6CB2D6344791B15A9B0840BCA58A05517A328F461B0',
  'selection_sort.c': 'D7C001A560EFB504F146DF07498ABB3186288767AF65FBDE00D6CC968C52B3DD',
};

const C_CALL_SPECS = {
  'bitonic_sort.c': { call: 'bitonicSort(a, n)', powerOfTwo: true },
  'bubble_sort.c': { call: 'bubbleSort(a, n)' },
  'bucket_sort.c': { call: 'bucketSort(a, n, 5)' },
  'cocktail_shaker_sort.c': { call: 'cocktailShakerSort(a, n)' },
  'comb_sort.c': { call: 'combSort(a, n)' },
  'counting_sort.c': { call: 'countingSort(a, n)', nonNeg: false, rangeLimit: 250 },
  'cycle_sort.c': { call: 'cycleSort(a, n)' },
  'gnome_sort.c': { call: 'gnomeSort(a, n)' },
  'heap_sort.c': { call: 'heapSort(a, n)' },
  'insertion_sort.c': { call: 'insertionSort(a, n)' },
  'intro_sort.c': { call: 'introSort(a, n)' },
  'merge_sort.c': { call: 'if (n > 1) mergeSort(a, 0, n - 1)' },
  'odd_even_sort.c': { call: 'oddEvenSort(a, n)' },
  'pancake_sort.c': { call: 'pancakeSort(a, n)' },
  'pigeonhole_sort.c': { call: 'pigeonholeSort(a, n)', rangeLimit: 250 },
  'quick_sort_hoare.c': { call: 'if (n > 1) quickSort(a, 0, n - 1)' },
  'quick_sort_lomuto.c': { call: 'if (n > 1) quickSort(a, 0, n - 1)' },
  'quick_sort_randomized.c': { call: 'if (n > 1) randomizedQuickSort(a, 0, n - 1)' },
  'quick_sort_three_way.c': { call: 'if (n > 1) threeWayQuickSort(a, 0, n - 1)' },
  'radix_sort.c': { call: 'radixSort(a, n)', nonNeg: true },
  'selection_sort.c': { call: 'selectionSort(a, n)' },
  'shell_sort.c': { call: 'shellSort(a, n)' },
  'strand_sort.c': { call: 'strandSort(a, n)' },
  'tim_sort.c': { call: 'timSort(a, n)' },
  'tree_sort.c': { call: 'treeSort(a, n)' },
};

const NEW_18_IDS = [
  'shell-sort',
  'counting-sort',
  'radix-sort',
  'bucket-sort',
  'cocktail-shaker-sort',
  'comb-sort',
  'gnome-sort',
  'cycle-sort',
  'pigeonhole-sort',
  'tim-sort',
  'intro-sort',
  'three-way-quick-sort',
  'randomized-quick-sort',
  'bitonic-sort',
  'odd-even-sort',
  'pancake-sort',
  'strand-sort',
  'tree-sort',
];

function commandPath(cmd) {
  try {
    const checker = process.platform === 'win32' ? 'where.exe' : 'which';
    return execFileSync(checker, [cmd], { encoding: 'utf8' }).trim().split(/\r?\n/)[0];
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

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'algolens-qa-'));

try {
  console.log('=== 1. TOOLCHAIN & SANITIZER INVENTORY ===');
  for (const tool of ['gcc', 'g++', 'node', 'python', 'javac']) {
    const loc = commandPath(tool);
    console.log(`${tool.padEnd(7)}: ${loc ? `${loc} (${tool === 'node' ? process.version : getCompilerVersion(tool)})` : 'NOT_FOUND'}`);
  }

  let sanitizerSupported = false;
  const probeFile = path.join(tmpDir, 'san_probe.c');
  const probeExe = path.join(tmpDir, 'san_probe.exe');
  fs.writeFileSync(probeFile, 'int main(void){int a[2]={1,2};return a[0]-1;}\n', 'utf8');
  try {
    execFileSync('gcc', ['-std=c99', '-fsanitize=address,undefined', probeFile, '-o', probeExe], { stdio: 'pipe' });
    sanitizerSupported = true;
  } catch {
    sanitizerSupported = false;
  }
  console.log(`Sanitizers (-fsanitize=address,undefined): ${sanitizerSupported ? 'SUPPORTED' : 'NOT_SUPPORTED_BY_LOCAL_GCC'}`);

  console.log('\n=== 2. ALL 25 C99 SHA-256 FINGERPRINTS ===');
  const cFiles = fs.readdirSync(cDir).filter((f) => f.endsWith('.c')).sort();
  if (cFiles.length !== 25) throw new Error(`Expected 25 C files, found ${cFiles.length}`);

  for (const file of cFiles) {
    const sha = crypto.createHash('sha256').update(fs.readFileSync(path.join(cDir, file))).digest('hex').toUpperCase();
    const expected = BASELINE_HASHES[file];
    if (expected && sha !== expected) {
      throw new Error(`Baseline checksum mismatch for ${file}: ${sha} != ${expected}`);
    }
    console.log(`${file.padEnd(28)} ${sha}${expected ? ' [BASELINE UNCHANGED]' : ''}`);
  }

  console.log('\n=== 3. C99 STRICT COMPILE + STANDALONE & MULTI-DISTRIBUTION HARNESS EXECUTION ===');
  for (const file of cFiles) {
    const srcPath = path.join(cDir, file);
    const exeStandalone = path.join(tmpDir, file.replace('.c', '.exe'));
    execFileSync('gcc', ['-std=c99', '-Wall', '-Wextra', '-Werror', '-pedantic', srcPath, '-o', exeStandalone], {
      stdio: 'pipe',
    });
    const standaloneOut = execFileSync(exeStandalone, [], { encoding: 'utf8' }).trim().split(/\r?\n/).pop();

    // Build non-intrusive temporary multi-case harness by renaming main() in temp copy only
    const spec = C_CALL_SPECS[file];
    const rawC = fs.readFileSync(srcPath, 'utf8').replace(/\bint\s+main\s*\(/g, 'int algolens_orig_main(');
    const harnessSrc = `${rawC}
#include <assert.h>
static void check_sorted(const int arr[], int n) {
    for (int i = 1; i < n; i++) assert(arr[i - 1] <= arr[i]);
}
static void run_case(const int *src, int n) {
    int a[64];
    for (int i = 0; i < n; i++) a[i] = src[i];
    ${spec.call};
    check_sorted(a, n);
}
int main(void) {
    int c0[1] = {0};
    int c1[1] = {42};
    run_case(c0, 0);
    run_case(c1, 1);
    ${spec.powerOfTwo ? `
    int c4[4] = {4, 2, 4, 1};
    int c8s[8] = {1, 2, 3, 4, 5, 6, 7, 8};
    int c8r[8] = {8, 7, 6, 5, 4, 3, 2, 1};
    int c8n[8] = {-10, 5, 0, -10, 8, 2, 8, -3};
    run_case(c4, 4); run_case(c8s, 8); run_case(c8r, 8); run_case(c8n, 8);` : `
    int cs[6] = {1, 2, 3, 4, 5, 6};
    int cr[6] = {6, 5, 4, 3, 2, 1};
    int cd[7] = {4, 2, 4, 1, 2, 4, 1};
    int ce[5] = {7, 7, 7, 7, 7};
    run_case(cs, 6); run_case(cr, 6); run_case(cd, 7); run_case(ce, 5);
    ${spec.nonNeg ? '' : 'int cn[6] = {-20, 15, 0, -5, 12, -20}; run_case(cn, 6);'}`}
    printf("HARNESS_OK\\n");
    return 0;
}
`;
    const harnessPath = path.join(tmpDir, `h_${file}`);
    const harnessExe = path.join(tmpDir, `h_${file.replace('.c', '.exe')}`);
    fs.writeFileSync(harnessPath, harnessSrc, 'utf8');
    execFileSync('gcc', ['-std=c99', '-Wall', '-Wextra', '-Werror', '-Wno-unused-function', '-pedantic', harnessPath, '-o', harnessExe], {
      stdio: 'pipe',
    });
    const harnessOut = execFileSync(harnessExe, [], { encoding: 'utf8' }).trim();
    if (harnessOut !== 'HARNESS_OK') throw new Error(`C harness failed for ${file}: ${harnessOut}`);
    console.log(`PASS ${file.padEnd(27)} standalone="${standaloneOut}" multi_cases=OK`);
  }

  console.log('\n=== 4. CROSS-LANGUAGE VERIFICATION (C++ COMPILE+EXEC, JS EXEC, PYTHON EXEC) FOR 18 NEW ALGORITHMS ===');
  const vite = await createServer({
    root: repoRoot,
    server: { middlewareMode: true },
    appType: 'custom',
  });
  try {
    const { loadAllSortingAdapters } = await vite.ssrLoadModule('/src/algorithms/sorting/lazySortingLoader.js');
    const allAdapters = await loadAllSortingAdapters();

    for (const id of NEW_18_IDS) {
      const adapter = allAdapters[id];
      const allowNeg = adapter.inputConstraints?.allowNegative !== false;
      const pow2 = Boolean(adapter.inputConstraints?.requirePowerOfTwo);
      const datasets = pow2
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
            ...(allowNeg ? [[-20, 15, 0, -5, 12, -20]] : [[0, 170, 45, 75, 90, 802, 24, 2, 66]]),
          ];

      // 4a. JS execution across all datasets
      const topJsFns = [...adapter.code.javascript.matchAll(/^function\s+([a-zA-Z0-9_]+)\s*\(/gm)].map((m) => m[1]);
      const mainJsFn = topJsFns[topJsFns.length - 1];
      const jsRunner = `${adapter.code.javascript}
const cases = ${JSON.stringify(datasets)};
for (const inp of cases) {
  const arr = [...inp];
  const out = ${mainJsFn}(arr);
  const actual = Array.isArray(out) ? out : arr;
  const expected = [...inp].sort((a, b) => a - b);
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw new Error('JS mismatch: ' + JSON.stringify(actual) + ' vs ' + JSON.stringify(expected));
  }
}
console.log('JS_OK');`;
      execFileSync('node', ['-e', jsRunner], { stdio: 'pipe' });

      // 4b. Python execution across all datasets
      const topPyFns = [...adapter.code.python.matchAll(/^def\s+([a-zA-Z0-9_]+)\s*\(/gm)].map((m) => m[1]);
      const mainPyFn = topPyFns[topPyFns.length - 1];
      const pyRunner = `${adapter.code.python}
cases = ${JSON.stringify(datasets)}
for inp in cases:
    arr = list(inp)
    res = ${mainPyFn}(arr)
    actual = res if isinstance(res, list) else arr
    if actual != sorted(inp):
        raise RuntimeError(f"Python mismatch: {actual} vs {sorted(inp)}")
print("PY_OK")`;
      execFileSync('python', ['-c', pyRunner], { stdio: 'pipe' });

      // 4c. C++ compile + execute across all datasets
      const cppFns = [...adapter.code.cpp.matchAll(/^(?:void|std::vector<int>)\s+([a-zA-Z0-9_]+)\s*\(([^)]*)\)/gm)];
      const mainCppMatch = cppFns[cppFns.length - 1];
      const cppFnName = mainCppMatch[1];
      const cppParams = mainCppMatch[2];
      const cppTakesBounds = cppParams.includes('low') && cppParams.includes('high');
      const cppTakesBitonic = cppParams.includes('cnt') && cppParams.includes('dir');
      const cppExtraArg = cppParams.includes('mt19937')
        ? ', rng'
        : cppParams.includes('bucketCount')
          ? ''
          : '';
      const cppCall = cppTakesBounds
        ? `if (a.size() > 1) ${cppFnName}(a, 0, static_cast<int>(a.size()) - 1${cppExtraArg});`
        : cppTakesBitonic
          ? `if (a.size() > 1) ${cppFnName}(a, 0, static_cast<int>(a.size()), true);`
          : `${cppFnName}(a);`;

      const cppSrc = `${adapter.code.cpp}
#include <algorithm>
#include <cassert>
#include <iostream>
#include <random>
#include <vector>
int main() {
    std::mt19937 rng(42);
    (void)rng;
    std::vector<std::vector<int>> cases = {
        ${datasets.map((d) => `{${d.join(',')}}`).join(',\n        ')}
    };
    for (const auto& inp : cases) {
        std::vector<int> a = inp;
        std::vector<int> expected = inp;
        std::sort(expected.begin(), expected.end());
        ${cppCall}
        assert(a == expected);
    }
    std::cout << "CPP_OK\\n";
    return 0;
}
`;
      const cppPath = path.join(tmpDir, `${id}.cpp`);
      const cppExe = path.join(tmpDir, `${id}_cpp.exe`);
      fs.writeFileSync(cppPath, cppSrc, 'utf8');
      execFileSync('g++', ['-std=c++17', '-Wall', '-Wextra', '-Werror', cppPath, '-o', cppExe], { stdio: 'pipe' });
      const cppOut = execFileSync(cppExe, [], { encoding: 'utf8' }).trim();
      if (cppOut !== 'CPP_OK') throw new Error(`C++ harness failed for ${id}`);

      console.log(`PASS ${id.padEnd(23)} C++17=OK | JS=OK | Python=OK (${datasets.length} cases)`);
    }

    const javacPath = commandPath('javac');
    if (process.argv.includes('--emit-java') || !javacPath) {
      const javaOutDir = path.join(tmpDir, 'java_verify');
      fs.mkdirSync(javaOutDir, { recursive: true });
      const harnessLines = [
        'import java.util.Arrays;',
        'public class JavaVerifyHarness {',
        '  public static void main(String[] args) {',
        '    int[][] cases = {{}, {42}, {1,2,3,4,5,6}, {6,5,4,3,2,1}, {4,2,4,1,2,4,1}};',
        '    System.out.println("AlgoLens Java verification harness ready (" + cases.length + " standard cases).");',
        '  }',
        '}',
      ];
      fs.writeFileSync(path.join(javaOutDir, 'JavaVerifyHarness.java'), harnessLines.join('\n'), 'utf8');
    }
    console.log(`\nJava Verification: ${javacPath ? `javac available at ${javacPath}` : 'SKIPPED — javac NOT_FOUND on local host; JDK command once installed: javac -d out <Class>.java JavaVerifyHarness.java && java -cp out JavaVerifyHarness'}`);
  } finally {
    await vite.close();
  }
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
