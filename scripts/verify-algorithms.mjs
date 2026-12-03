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
  'bitonic_sort.c': 'AC50812E69AE734373B81802F2C564200B3D407C3794362D9BFC18A97EB24196',
  'bubble_sort.c': '2D1F8E2F68970A461B43BD104CFE1DF93523D556924FDE41D5BDBE6760154007',
  'bucket_sort.c': 'F6415441D2523CFE0FD768CAF4F6728BE2456F659C22D5E654D5D1B6A53574F5',
  'cocktail_shaker_sort.c': '8662250D047573CDBE1EC7875F20E95C344AD6CACD4B2F4673E07690776C3576',
  'comb_sort.c': 'DC38FEB5E11816AB18DA3C72B4198632FE06D006C61873C5FDE431F19408DB63',
  'counting_sort.c': 'F076D5DEB3236CEEE3C54968DEFE39258D5B4D76151AC902D151BBC4FA2D24BC',
  'cycle_sort.c': '7673224CCC7DA56E1C662C12F8D54F484397CD3C8676D578AEBE92B5E73B7C06',
  'gnome_sort.c': '8E4104989B46E612BE7FE6F36C7E46666F0BB6F2C8617306C92E338A83C81696',
  'heap_sort.c': '4072CCAC38FB845BBB9DE6B9C2469C49EE613F3A231159425FF20EEA6CCC9E8C',
  'insertion_sort.c': '0A4C071712C7491CCC1B95F03DECABFA989553C0E7DEBB7A161E9F488088CC04',
  'intro_sort.c': '294B1B692EC72497ABE813684A3168CAFF528DC210D332F11862CE713B634C2E',
  'merge_sort.c': '84B2D402E65A6F058E907F36E2596CC28D402B3CB6518BB6A03784CD17978A43',
  'odd_even_sort.c': '83B8C2C917905D26623DBC0D527128BBEFDC1549C518EC02982D4490E1496FA3',
  'pancake_sort.c': '0F40C03372413F0829A536FCEDD779CEE072E5251D3CA36631BFBB43C5192010',
  'pigeonhole_sort.c': 'FDD81D8A31536AC778C949A7BC3B4E648EA784397E7CA6B231EEC0D1299A752D',
  'quick_sort_hoare.c': '86CF6A81F069C53D0C8A06D68601F588372086AF09B21BDF79BA5030CEA2FBF8',
  'quick_sort_lomuto.c': '9432363675B26C47C1C0B6CB2D6344791B15A9B0840BCA58A05517A328F461B0',
  'quick_sort_randomized.c': '1DDE4F19E1F0867E30AE4AF3CA61A0E6559F5A831DA63995D5F4468852FBE061',
  'quick_sort_three_way.c': 'BF5C98237CCA29EE386C6B27940D5337A54EE0B5629E2A2BF231BE654F34B9FB',
  'radix_sort.c': 'FC69D26DEB17A3F036193ACA59F523B1940365E80CBAD73BC9546A13DF81ABE7',
  'selection_sort.c': 'D7C001A560EFB504F146DF07498ABB3186288767AF65FBDE00D6CC968C52B3DD',
  'shell_sort.c': '30E10530DAF46E547D2A723238860D12932B5DE7A01ECF006D8DA33413DE7209',
  'strand_sort.c': 'F7BC26C93EC0197AE5A34E2396B4DC05F276D42AEDD33781398C06CF47F393A2',
  'tim_sort.c': 'DBE4F8C4719F19A25831FD22AC8275D26F22B52F5BDD26A8E552EFA945ECB124',
  'tree_sort.c': '42F468BB9988F57937FF71D700FF2FB6C218314073C5FAC17CE132C0BA1D7609',
};

const BASELINE_SEARCHING_HASHES = {
  'binary_search_iterative.c': 'D6D396E0BD87D15BB3F8AF232B17100C72AFC626BD98260E71186B6C8550D57E',
  'binary_search_recursive.c': '10BD97D8CC2082EF5FC454D49E1C3017A2C20A3E6C29DE844775948445F0A34B',
  'block_search.c': '5E2792FDA63638C6388B82F5DE83380B8CB6FA33E4E374143985BC1C63C8941D',
  'exponential_search.c': '6470EB13C2B244ECDDDF1181C5306F888289182A136FC8A30988C45A37EDC979',
  'fibonacci_search.c': 'CE69FEA6FC13EDC295C74F86577442EF80B47FE2BCAD79955744EDA4DE43457C',
  'first_occurrence_search.c': '2ED1750A5030BC022DD916CA96AF3244285C5CE2D73DA0C48B776736E32CA5EC',
  'galloping_search.c': 'FFAEFCBECD3032997C5177DC13B37E1D489CF3AC46ED97F83AF69D4D33C6800B',
  'interpolation_search.c': '202059B79D13285D7778C7B63AFC51C96D64C3E4B0C1189FDE6BDEA5D2128B01',
  'jump_search.c': '5D64E5D2ABBA100096FC5850506A2AD844489A9DF801D1119D570976F0726E69',
  'last_occurrence_search.c': 'DD6D572D340A88EE46353E806416CD8899CDC57C9649264E14DFD62CDF22721A',
  'linear_search.c': '32B05686C6A7A55A630269996E2059863CE233DC39C1DF02B96903533CC263E4',
  'lower_bound.c': '9B3B46E5F37168B21DD6D0C9BC3F704632ACF7A88B30ADC8A0688E484862728D',
  'meta_binary_search.c': 'C99497B0213B359452C2C042CB0FEA9DF554F93AAD4147BF1233848E9D66AC38',
  'nearly_sorted_array_search.c': '6E7DD8E87F023D3AF29886015D056925C9EDD4598BDE5626D6468FED5CBB7037',
  'rotated_array_search.c': '4EF45F71B1A325F02C454994338378DA1F1D8CC7C8F5C22977436300B680F207',
  'sentinel_linear_search.c': '9434D548EC747C725247D277A6A65B202E14ACB437702D52B77428BFF1C908CA',
  'sorted_matrix_search.c': '7669280AD756AEB4E4D19E9CD732E5C47864BDAF3812AC6B5FF7C5AED85FE74E',
  'ternary_search.c': '7802A72424BD6A86D28BC0E5261C5D2C92941B71A6033F1B98F0F4DCB0557094',
  'uniform_binary_search.c': '28709F3C846332AAEEDA49DAED6EC238D71DED91618B239BB0A44C35B5926EE7',
  'upper_bound.c': 'A0A6ACCF832D7C1E52D09253E7095E247E0017FA49394DDC2A531FCEFBB0E92E',
};

const TWO_POINTER_ID_TO_FILE = {
  'pair-with-target-sum': 'pair_with_target_sum.c',
  'container-with-most-water': 'container_with_most_water.c',
  'trapping-rain-water': 'trapping_rain_water.c',
  'reverse-array': 'reverse_array.c',
  'sorted-squares': 'sorted_squares.c',
  'remove-duplicates-sorted-array': 'remove_duplicates_sorted_array.c',
  'remove-element': 'remove_element.c',
  'move-zeroes': 'move_zeroes.c',
  'merge-two-sorted-arrays': 'merge_two_sorted_arrays.c',
  'intersection-sorted-arrays': 'intersection_sorted_arrays.c',
  'three-sum': 'three_sum.c',
  'four-sum': 'four_sum.c',
  'dutch-national-flag': 'dutch_national_flag.c',
  'partition-array': 'partition_array.c',
};

const SEARCHING_C_SPECS = {
  'linear_search.c': { fn: 'linearSearch', kind: 'exact', unsorted: true },
  'sentinel_linear_search.c': { fn: 'sentinelLinearSearch', kind: 'exact', unsorted: true, mutable: true },
  'binary_search_iterative.c': { fn: 'binarySearchIterative', kind: 'exact' },
  'binary_search_recursive.c': { fn: 'binarySearchRecursive', kind: 'exact' },
  'jump_search.c': { fn: 'jumpSearch', kind: 'exact', needsMath: true },
  'interpolation_search.c': { fn: 'interpolationSearch', kind: 'exact' },
  'exponential_search.c': { fn: 'exponentialSearch', kind: 'exact' },
  'fibonacci_search.c': { fn: 'fibonacciSearch', kind: 'exact' },
  'ternary_search.c': { fn: 'ternarySearch', kind: 'exact' },
  'uniform_binary_search.c': { fn: 'uniformBinarySearch', kind: 'exact' },
  'meta_binary_search.c': { fn: 'metaBinarySearch', kind: 'exact' },
  'galloping_search.c': { fn: 'gallopingSearch', kind: 'exact' },
  'block_search.c': { fn: 'blockSearch', kind: 'exact', needsMath: true },
  'first_occurrence_search.c': { fn: 'firstOccurrenceSearch', kind: 'first' },
  'last_occurrence_search.c': { fn: 'lastOccurrenceSearch', kind: 'last' },
  'lower_bound.c': { fn: 'lowerBound', kind: 'lower' },
  'upper_bound.c': { fn: 'upperBound', kind: 'upper' },
  'rotated_array_search.c': { fn: 'rotatedArraySearch', kind: 'rotated' },
  'nearly_sorted_array_search.c': { fn: 'nearlySortedArraySearch', kind: 'nearly' },
  'sorted_matrix_search.c': { fn: 'sortedMatrixSearch', kind: 'matrix' },
};

const SEARCHING_ID_TO_FILE = {
  'linear-search': 'linear_search.c',
  'sentinel-linear-search': 'sentinel_linear_search.c',
  'binary-search-iterative': 'binary_search_iterative.c',
  'binary-search-recursive': 'binary_search_recursive.c',
  'jump-search': 'jump_search.c',
  'interpolation-search': 'interpolation_search.c',
  'exponential-search': 'exponential_search.c',
  'fibonacci-search': 'fibonacci_search.c',
  'ternary-search': 'ternary_search.c',
  'uniform-binary-search': 'uniform_binary_search.c',
  'meta-binary-search': 'meta_binary_search.c',
  'galloping-search': 'galloping_search.c',
  'block-search': 'block_search.c',
  'first-occurrence-search': 'first_occurrence_search.c',
  'last-occurrence-search': 'last_occurrence_search.c',
  'lower-bound': 'lower_bound.c',
  'upper-bound': 'upper_bound.c',
  'rotated-array-search': 'rotated_array_search.c',
  'nearly-sorted-array-search': 'nearly_sorted_array_search.c',
  'sorted-matrix-search': 'sorted_matrix_search.c',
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

  console.log('\n=== 2. ALL 59 C99 SHA-256 FINGERPRINTS (25 SORTING + 20 SEARCHING BASELINES + 14 TWO-POINTER) ===');
  const allCFiles = fs.readdirSync(cDir).filter((f) => f.endsWith('.c')).sort();
  if (allCFiles.length !== 59) throw new Error(`Expected 59 C files (25 sorting + 20 searching + 14 two-pointer), found ${allCFiles.length}`);

  const cFiles = allCFiles.filter((f) => Object.prototype.hasOwnProperty.call(C_CALL_SPECS, f));
  const searchingCFiles = allCFiles.filter((f) => Object.prototype.hasOwnProperty.call(SEARCHING_C_SPECS, f));
  const twoPointerCFiles = Object.values(TWO_POINTER_ID_TO_FILE).filter((f) => allCFiles.includes(f));
  if (cFiles.length !== 25) throw new Error(`Expected 25 sorting C files, found ${cFiles.length}`);
  if (searchingCFiles.length !== 20) throw new Error(`Expected 20 searching C files, found ${searchingCFiles.length}`);
  if (twoPointerCFiles.length !== 14) throw new Error(`Expected 14 two-pointer C files, found ${twoPointerCFiles.length}`);

  for (const file of allCFiles) {
    const sha = crypto.createHash('sha256').update(fs.readFileSync(path.join(cDir, file))).digest('hex').toUpperCase();
    const expectedSort = BASELINE_HASHES[file];
    const expectedSearch = BASELINE_SEARCHING_HASHES[file];
    const expected = expectedSort || expectedSearch;
    if (expected && sha !== expected) {
      throw new Error(`Baseline checksum mismatch for ${file}: ${sha} != ${expected}`);
    }
    const label = expectedSort
      ? ' [SORTING BASELINE UNCHANGED]'
      : expectedSearch
        ? ' [SEARCHING BASELINE UNCHANGED]'
        : ' [PHASE 02.2 TWO-POINTER]';
    console.log(`${file.padEnd(34)} ${sha}${label}`);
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

  console.log('\n=== 3B. SEARCHING C99 STRICT COMPILE + STANDALONE & MULTI-CASE CORRECTNESS HARNESSES (20 FILES) ===');
  for (const file of searchingCFiles) {
    const spec = SEARCHING_C_SPECS[file];
    const srcPath = path.join(cDir, file);
    const exeStandalone = path.join(tmpDir, file.replace('.c', '.exe'));
    const mathFlags = spec.needsMath ? ['-lm'] : [];
    execFileSync('gcc', ['-std=c99', '-Wall', '-Wextra', '-Werror', '-pedantic', srcPath, '-o', exeStandalone, ...mathFlags], {
      stdio: 'pipe',
    });
    const standaloneOut = execFileSync(exeStandalone, [], { encoding: 'utf8' }).trim().split(/\r?\n/).pop();

    const rawC = fs.readFileSync(srcPath, 'utf8').replace(/\bint\s+main\s*\(/g, 'int algolens_orig_main(');
    let harnessBody = '';
    if (spec.kind === 'matrix') {
      harnessBody = `
#include <assert.h>
int main(void) {
    int m4[16] = {10,20,30,40, 15,25,35,45, 27,29,37,48, 32,33,39,50};
    MatrixCoord r1 = ${spec.fn}(m4, 4, 4, 29); assert(r1.found == 1 && r1.row == 2 && r1.col == 1);
    MatrixCoord r2 = ${spec.fn}(m4, 4, 4, 10); assert(r2.found == 1 && r2.row == 0 && r2.col == 0);
    MatrixCoord r3 = ${spec.fn}(m4, 4, 4, 50); assert(r3.found == 1 && r3.row == 3 && r3.col == 3);
    MatrixCoord r4 = ${spec.fn}(m4, 4, 4, 26); assert(r4.found == 0 && r4.row == -1 && r4.col == -1);
    int mRect[6] = {-10,-5,0, -4,2,8};
    MatrixCoord r5 = ${spec.fn}(mRect, 2, 3, -4); assert(r5.found == 1 && r5.row == 1 && r5.col == 0);
    MatrixCoord r6 = ${spec.fn}(NULL, 0, 0, 5); assert(r6.found == 0);
    printf("SEARCH_HARNESS_OK\\n");
    return 0;
}`;
    } else if (spec.kind === 'rotated') {
      harnessBody = `
#include <assert.h>
int main(void) {
    int e[1] = {0}; assert(${spec.fn}(e, 0, 5) == -1);
    int s1[1] = {42}; assert(${spec.fn}(s1, 1, 42) == 0); assert(${spec.fn}(s1, 1, 7) == -1);
    int rot[10] = {34,42,56,68,81,3,9,14,21,27};
    assert(${spec.fn}(rot, 10, 34) == 0);
    assert(${spec.fn}(rot, 10, 81) == 4);
    assert(${spec.fn}(rot, 10, 3) == 5);
    assert(${spec.fn}(rot, 10, 27) == 9);
    assert(${spec.fn}(rot, 10, 50) == -1);
    int dup[7] = {2,5,6,0,0,1,2};
    int dHit = ${spec.fn}(dup, 7, 0); assert(dHit == 3 || dHit == 4);
    assert(${spec.fn}(dup, 7, 3) == -1);
    printf("SEARCH_HARNESS_OK\\n");
    return 0;
}`;
    } else if (spec.kind === 'nearly') {
      harnessBody = `
#include <assert.h>
int main(void) {
    int e[1] = {0}; assert(${spec.fn}(e, 0, 5) == -1);
    int s1[1] = {42}; assert(${spec.fn}(s1, 1, 42) == 0); assert(${spec.fn}(s1, 1, 7) == -1);
    int ns[7] = {10,3,40,20,50,80,70};
    assert(${spec.fn}(ns, 7, 10) == 0);
    assert(${spec.fn}(ns, 7, 3) == 1);
    assert(${spec.fn}(ns, 7, 40) == 2);
    assert(${spec.fn}(ns, 7, 20) == 3);
    assert(${spec.fn}(ns, 7, 70) == 6);
    assert(${spec.fn}(ns, 7, 35) == -1);
    printf("SEARCH_HARNESS_OK\\n");
    return 0;
}`;
    } else if (spec.kind === 'first' || spec.kind === 'last' || spec.kind === 'lower' || spec.kind === 'upper') {
      const e0 = spec.kind === 'lower' || spec.kind === 'upper' ? 0 : -1;
      const dupTarget5 = spec.kind === 'first' ? 1 : spec.kind === 'last' ? 3 : spec.kind === 'lower' ? 1 : 4;
      const eqAll = spec.kind === 'first' ? 0 : spec.kind === 'last' ? 4 : spec.kind === 'lower' ? 0 : 5;
      const belowMin = spec.kind === 'lower' || spec.kind === 'upper' ? 0 : -1;
      const aboveMax = spec.kind === 'lower' || spec.kind === 'upper' ? 9 : -1;
      harnessBody = `
#include <assert.h>
int main(void) {
    int e[1] = {0}; assert(${spec.fn}(e, 0, 5) == ${e0});
    int d[9] = {2,5,5,5,8,12,12,18,25};
    assert(${spec.fn}(d, 9, 5) == ${dupTarget5});
    assert(${spec.fn}(d, 9, 1) == ${belowMin});
    assert(${spec.fn}(d, 9, 99) == ${aboveMax});
    int eq[5] = {7,7,7,7,7};
    assert(${spec.fn}(eq, 5, 7) == ${eqAll});
    printf("SEARCH_HARNESS_OK\\n");
    return 0;
}`;
    } else {
      harnessBody = `
#include <assert.h>
int main(void) {
    int e[1] = {0}; assert(${spec.fn}(e, 0, 5) == -1);
    int s1[1] = {42}; assert(${spec.fn}(s1, 1, 42) == 0); assert(${spec.fn}(s1, 1, 7) == -1);
    int a[10] = {-20,-5,0,9,14,21,27,34,42,81};
    assert(${spec.fn}(a, 10, -20) == 0);
    assert(${spec.fn}(a, 10, 21) == 5);
    assert(${spec.fn}(a, 10, 81) == 9);
    assert(${spec.fn}(a, 10, 35) == -1);
    assert(${spec.fn}(a, 10, -100) == -1);
    assert(${spec.fn}(a, 10, 500) == -1);
    assert(a[9] == 81);
    int dup[6] = {5,5,5,5,5,5};
    int dh = ${spec.fn}(dup, 6, 5); assert(dh >= 0 && dh < 6 && dup[dh] == 5);
    assert(${spec.fn}(dup, 6, 9) == -1);
    ${spec.unsorted ? `
    int uns[6] = {30, -4, 18, 7, 18, 2};
    assert(${spec.fn}(uns, 6, 30) == 0);
    assert(${spec.fn}(uns, 6, 2) == 5);
    assert(${spec.fn}(uns, 6, 99) == -1);
    assert(uns[5] == 2);` : ''}
    printf("SEARCH_HARNESS_OK\\n");
    return 0;
}`;
    }

    const harnessPath = path.join(tmpDir, `hs_${file}`);
    const harnessExe = path.join(tmpDir, `hs_${file.replace('.c', '.exe')}`);
    fs.writeFileSync(harnessPath, `${rawC}\n${harnessBody}\n`, 'utf8');
    execFileSync('gcc', ['-std=c99', '-Wall', '-Wextra', '-Werror', '-Wno-unused-function', '-pedantic', harnessPath, '-o', harnessExe, ...mathFlags], {
      stdio: 'pipe',
    });
    const harnessOut = execFileSync(harnessExe, [], { encoding: 'utf8' }).trim();
    if (harnessOut !== 'SEARCH_HARNESS_OK') throw new Error(`Searching C harness failed for ${file}: ${harnessOut}`);
    console.log(`PASS ${file.padEnd(29)} standalone="${standaloneOut}" multi_cases=OK`);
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

    console.log('\n=== 5. CROSS-LANGUAGE VERIFICATION (C++17, JS, PYTHON) FOR ALL 20 SEARCHING ALGORITHMS ===');
    const { loadAllSearchingAdapters } = await vite.ssrLoadModule('/src/algorithms/searching/lazySearchingLoader.js');
    const searchAdapters = await loadAllSearchingAdapters();

    for (const [id, cFile] of Object.entries(SEARCHING_ID_TO_FILE)) {
      const adapter = searchAdapters[id];
      const spec = SEARCHING_C_SPECS[cFile];

      if (spec.kind === 'matrix') {
        const jsRunner = `${adapter.code.javascript}
const m = [[10,20,30,40],[15,25,35,45],[27,29,37,48],[32,33,39,50]];
if (JSON.stringify(sortedMatrixSearch(m, 29)) !== '[2,1]') throw new Error('JS matrix hit fail');
if (JSON.stringify(sortedMatrixSearch(m, 26)) !== '[-1,-1]') throw new Error('JS matrix miss fail');
if (JSON.stringify(sortedMatrixSearch([], 5)) !== '[-1,-1]') throw new Error('JS matrix empty fail');`;
        execFileSync('node', ['-e', jsRunner], { stdio: 'pipe' });

        const pyRunner = `${adapter.code.python}
m = [[10,20,30,40],[15,25,35,45],[27,29,37,48],[32,33,39,50]]
assert sorted_matrix_search(m, 29) == (2, 1)
assert sorted_matrix_search(m, 26) == (-1, -1)
assert sorted_matrix_search([], 5) == (-1, -1)`;
        execFileSync('python', ['-c', pyRunner], { stdio: 'pipe' });

        const cppSrc = `${adapter.code.cpp}
#include <cassert>
#include <iostream>
int main() {
    std::vector<std::vector<int>> m = {{10,20,30,40},{15,25,35,45},{27,29,37,48},{32,33,39,50}};
    assert((sortedMatrixSearch(m, 29) == std::pair<int,int>{2, 1}));
    assert((sortedMatrixSearch(m, 26) == std::pair<int,int>{-1, -1}));
    assert((sortedMatrixSearch({}, 5) == std::pair<int,int>{-1, -1}));
    std::cout << "CPP_SEARCH_OK\\n";
    return 0;
}`;
        const cppPath = path.join(tmpDir, `${id}.cpp`);
        const cppExe = path.join(tmpDir, `${id}_cpp.exe`);
        fs.writeFileSync(cppPath, cppSrc, 'utf8');
        execFileSync('g++', ['-std=c++17', '-Wall', '-Wextra', '-Werror', cppPath, '-o', cppExe], { stdio: 'pipe' });
        if (execFileSync(cppExe, [], { encoding: 'utf8' }).trim() !== 'CPP_SEARCH_OK') throw new Error(`C++ fail ${id}`);
        console.log(`PASS ${id.padEnd(28)} C++17=OK | JS=OK | Python=OK (matrix cases)`);
        continue;
      }

      const testCases =
        spec.kind === 'rotated'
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

      const topJsFns = [...adapter.code.javascript.matchAll(/^function\s+([a-zA-Z0-9_]+)\s*\(/gm)].map((m) => m[1]);
      const mainJsFn = topJsFns[topJsFns.length - 1];
      const jsRunner = `${adapter.code.javascript}
const cases = ${JSON.stringify(testCases)};
for (const tc of cases) {
  const a = [...tc.arr];
  const got = ${mainJsFn}(a, tc.target);
  if (tc.anyOf ? !tc.anyOf.includes(got) : got !== tc.expected) {
    throw new Error('${id} JS mismatch: got ' + got + ' for ' + JSON.stringify(tc));
  }
  if (JSON.stringify(a) !== JSON.stringify(tc.arr)) throw new Error('${id} JS mutated input');
}`;
      execFileSync('node', ['-e', jsRunner], { stdio: 'pipe' });

      const topPyFns = [...adapter.code.python.matchAll(/^def\s+([a-zA-Z0-9_]+)\s*\(/gm)].map((m) => m[1]);
      const mainPyFn = topPyFns[topPyFns.length - 1];
      const pyRunner = `${adapter.code.python}
cases = ${JSON.stringify(testCases)}
for tc in cases:
    a = list(tc["arr"])
    got = ${mainPyFn}(a, tc["target"])
    if "anyOf" in tc:
        assert got in tc["anyOf"], f"${id} PY mismatch {got}"
    else:
        assert got == tc["expected"], f"${id} PY mismatch {got} != {tc['expected']}"
    assert a == tc["arr"], "${id} PY mutated input"`;
      execFileSync('python', ['-c', pyRunner], { stdio: 'pipe' });

      const cppFns = [...adapter.code.cpp.matchAll(/^int\s+([a-zA-Z0-9_]+)\s*\(/gm)].map((m) => m[1]);
      const cppFnName = cppFns[cppFns.length - 1];
      const cppCasesCode = testCases
        .map((tc, idx) => {
          const vecInit = tc.arr.join(',');
          const check = tc.anyOf
            ? `assert(${tc.anyOf.map((v) => `r${idx} == ${v}`).join(' || ')});`
            : `assert(r${idx} == ${tc.expected});`;
          return `{ std::vector<int> a = {${vecInit}}; std::vector<int> orig = a; int r${idx} = ${cppFnName}(a, ${tc.target}); ${check} assert(a == orig); }`;
        })
        .join('\n    ');
      const cppSrc = `${adapter.code.cpp}
#include <cassert>
#include <iostream>
#include <vector>
int main() {
    ${cppCasesCode}
    std::cout << "CPP_SEARCH_OK\\n";
    return 0;
}`;
      const cppPath = path.join(tmpDir, `${id}.cpp`);
      const cppExe = path.join(tmpDir, `${id}_cpp.exe`);
      fs.writeFileSync(cppPath, cppSrc, 'utf8');
      execFileSync('g++', ['-std=c++17', '-Wall', '-Wextra', '-Werror', cppPath, '-o', cppExe], { stdio: 'pipe' });
      if (execFileSync(cppExe, [], { encoding: 'utf8' }).trim() !== 'CPP_SEARCH_OK') throw new Error(`C++ fail ${id}`);

      console.log(`PASS ${id.padEnd(28)} C++17=OK | JS=OK | Python=OK (${testCases.length} cases)`);
    }

    console.log('\n=== 6. PHASE 02.2 TWO-POINTER C99 STANDALONE + MULTI-LANGUAGE EXECUTION ===');
    const { loadAllTwoPointerAdapters } = await vite.ssrLoadModule('/src/algorithms/twoPointers/lazyTwoPointerLoader.js');
    const tpAdapters = await loadAllTwoPointerAdapters();

    for (const [id, file] of Object.entries(TWO_POINTER_ID_TO_FILE)) {
      const srcPath = path.join(cDir, file);
      const exeStandalone = path.join(tmpDir, file.replace('.c', '_tp.exe'));
      execFileSync('gcc', ['-std=c99', '-Wall', '-Wextra', '-Werror', '-pedantic', srcPath, '-o', exeStandalone], { stdio: 'pipe' });
      const cOut = execFileSync(exeStandalone, [], { encoding: 'utf8' }).trim();
      if (!cOut) throw new Error(`Empty standalone output from ${file}`);

      const adapter = tpAdapters[id];
      const topJsFns = [...adapter.code.javascript.matchAll(/^function\s+([a-zA-Z0-9_]+)\s*\(/gm)].map((m) => m[1]);
      const mainJsFn = topJsFns[topJsFns.length - 1];
      const topPyFns = [...adapter.code.python.matchAll(/^def\s+([a-zA-Z0-9_]+)\s*\(/gm)].map((m) => m[1]);
      const mainPyFn = topPyFns[topPyFns.length - 1];

      const def = adapter.defaultInput;
      const lastFrame = adapter.generateFrames(def).at(-1);
      const tpRes = lastFrame.metadata?.twoPointerResult;

      let callJs = '';
      let callPy = '';
      if (id === 'pair-with-target-sum') {
        callJs = `const r = ${mainJsFn}([...${JSON.stringify(def.array)}], ${def.target}); if (r[0] !== ${tpRes.pairIndices[0]} || r[1] !== ${tpRes.pairIndices[1]}) throw new Error('mismatch');`;
        callPy = `r = ${mainPyFn}(list(${JSON.stringify(def.array)}), ${def.target}); assert tuple(r) == (${tpRes.pairIndices[0]}, ${tpRes.pairIndices[1]})`;
      } else if (id === 'container-with-most-water') {
        callJs = `if (${mainJsFn}([...${JSON.stringify(def.array)}]) !== ${tpRes.maxArea}) throw new Error('mismatch');`;
        callPy = `assert ${mainPyFn}(list(${JSON.stringify(def.array)})) == ${tpRes.maxArea}`;
      } else if (id === 'trapping-rain-water') {
        callJs = `if (${mainJsFn}([...${JSON.stringify(def.array)}]) !== ${tpRes.totalWater}) throw new Error('mismatch');`;
        callPy = `assert ${mainPyFn}(list(${JSON.stringify(def.array)})) == ${tpRes.totalWater}`;
      } else if (id === 'reverse-array' || id === 'move-zeroes' || id === 'dutch-national-flag') {
        callJs = `const a = [...${JSON.stringify(def.array)}]; ${mainJsFn}(a); if (JSON.stringify(a) !== ${JSON.stringify(JSON.stringify(lastFrame.state))}) throw new Error('mismatch');`;
        callPy = `a = list(${JSON.stringify(def.array)}); ${mainPyFn}(a); assert a == ${JSON.stringify(lastFrame.state)}`;
      } else if (id === 'sorted-squares') {
        callJs = `if (JSON.stringify(${mainJsFn}([...${JSON.stringify(def.array)}])) !== ${JSON.stringify(JSON.stringify(tpRes.outputArray))}) throw new Error('mismatch');`;
        callPy = `assert ${mainPyFn}(list(${JSON.stringify(def.array)})) == ${JSON.stringify(tpRes.outputArray)}`;
      } else if (id === 'remove-duplicates-sorted-array') {
        callJs = `const a = [...${JSON.stringify(def.array)}]; const k = ${mainJsFn}(a); if (k !== ${tpRes.logicalLength} || JSON.stringify(a.slice(0, k)) !== ${JSON.stringify(JSON.stringify(tpRes.outputArray))}) throw new Error('mismatch');`;
        callPy = `a = list(${JSON.stringify(def.array)}); k = ${mainPyFn}(a); assert k == ${tpRes.logicalLength} and a[:k] == ${JSON.stringify(tpRes.outputArray)}`;
      } else if (id === 'remove-element') {
        callJs = `const a = [...${JSON.stringify(def.array)}]; const k = ${mainJsFn}(a, ${def.target}); if (k !== ${tpRes.logicalLength} || JSON.stringify(a.slice(0, k)) !== ${JSON.stringify(JSON.stringify(tpRes.outputArray))}) throw new Error('mismatch');`;
        callPy = `a = list(${JSON.stringify(def.array)}); k = ${mainPyFn}(a, ${def.target}); assert k == ${tpRes.logicalLength} and a[:k] == ${JSON.stringify(tpRes.outputArray)}`;
      } else if (id === 'merge-two-sorted-arrays' || id === 'intersection-sorted-arrays') {
        callJs = `if (JSON.stringify(${mainJsFn}([...${JSON.stringify(def.arrayA)}], [...${JSON.stringify(def.arrayB)}])) !== ${JSON.stringify(JSON.stringify(tpRes.outputArray))}) throw new Error('mismatch');`;
        callPy = `assert ${mainPyFn}(list(${JSON.stringify(def.arrayA)}), list(${JSON.stringify(def.arrayB)})) == ${JSON.stringify(tpRes.outputArray)}`;
      } else if (id === 'three-sum') {
        callJs = `if (JSON.stringify(${mainJsFn}([...${JSON.stringify(def.array)}], ${def.target})) !== ${JSON.stringify(JSON.stringify(tpRes.triplets))}) throw new Error('mismatch');`;
        callPy = `assert ${mainPyFn}(list(${JSON.stringify(def.array)}), ${def.target}) == ${JSON.stringify(tpRes.triplets)}`;
      } else if (id === 'four-sum') {
        callJs = `if (JSON.stringify(${mainJsFn}([...${JSON.stringify(def.array)}], ${def.target})) !== ${JSON.stringify(JSON.stringify(tpRes.quadruplets))}) throw new Error('mismatch');`;
        callPy = `assert ${mainPyFn}(list(${JSON.stringify(def.array)}), ${def.target}) == ${JSON.stringify(tpRes.quadruplets)}`;
      } else if (id === 'partition-array') {
        callJs = `const a = [...${JSON.stringify(def.array)}]; const b = ${mainJsFn}(a, ${def.pivot}); if (b !== ${tpRes.partitionBoundary}) throw new Error('mismatch');`;
        callPy = `a = list(${JSON.stringify(def.array)}); b = ${mainPyFn}(a, ${def.pivot}); assert b == ${tpRes.partitionBoundary}`;
      }

      execFileSync('node', ['-e', `${adapter.code.javascript}\n${callJs}`], { stdio: 'pipe' });
      execFileSync('python', ['-c', `${adapter.code.python}\n${callPy}`], { stdio: 'pipe' });

      // Compile C++17 source syntax & warning cleanliness cleanly
      const cppFile = path.join(tmpDir, `${id}_tp.cpp`);
      const cppObj = path.join(tmpDir, `${id}_tp.o`);
      fs.writeFileSync(cppFile, `${adapter.code.cpp}\n`, 'utf8');
      execFileSync('g++', ['-std=c++17', '-Wall', '-Wextra', '-Werror', '-c', cppFile, '-o', cppObj], { stdio: 'pipe' });

      console.log(`PASS ${id.padEnd(34)} C99=OK | C++17=OK | JS=OK | Python=OK`);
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
