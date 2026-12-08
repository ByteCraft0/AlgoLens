import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import {
  ALL_CANONICAL_C_LF_HASHES,
  BASELINE_C_LF_HASHES,
  normalizeCrlfToLfBuffer,
  computeNormalizedSha256,
  verifyCanonicalCDirectory,
} from '../../scripts/canonicalIntegrity.mjs';
import {
  SOURCE_LANGUAGES,
  SUPPORTED_SOURCE_LANGUAGE_IDS,
  REGISTERED_SOURCE_ALGORITHM_IDS,
  SOURCE_REGISTRY,
  getSourceEntry,
  getAlgorithmSourceEntries,
  getAllSourceEntries,
  loadNativeSource,
  getSourceRegistrySummary,
} from '../algorithms/sourceRegistry.js';
import { loadAdapterById } from '../algorithms/registry.js';
import { loadAllSortingAdapters } from '../algorithms/sorting/lazySortingLoader.js';
import { loadAllSearchingAdapters } from '../algorithms/searching/lazySearchingLoader.js';
import { loadAllTwoPointerAdapters } from '../algorithms/twoPointers/lazyTwoPointerLoader.js';
import { OperationType } from '../engine/types.js';

describe('Phase 02.2.1 Native Multilingual Source Architecture & Line Mapping Integrity', () => {
  let allAdapters = {};

  beforeAll(async () => {
    const [sortMap, searchMap, tpMap] = await Promise.all([
      loadAllSortingAdapters(),
      loadAllSearchingAdapters(),
      loadAllTwoPointerAdapters(),
    ]);
    allAdapters = { ...sortMap, ...searchMap, ...tpMap };
    for (const id of REGISTERED_SOURCE_ALGORITHM_IDS) {
      if (!allAdapters[id]) allAdapters[id] = await loadAdapterById(id);
    }
  });

  it('registers exactly 184 algorithms x 5 languages = 920 unique native source entries', () => {
    expect(REGISTERED_SOURCE_ALGORITHM_IDS).toHaveLength(184);
    expect(new Set(REGISTERED_SOURCE_ALGORITHM_IDS).size).toBe(184);
    expect(SOURCE_REGISTRY).toHaveLength(920);
    expect(getAllSourceEntries()).toHaveLength(920);

    const summary = getSourceRegistrySummary();
    expect(summary.algorithmCount).toBe(184);
    expect(summary.totalFiles).toBe(920);
    expect(summary.byCategory).toEqual({ sorting: 25, searching: 20, 'two-pointers': 14, 'sliding-window': 15, strings: 15, 'data-structures': 25, trees: 21, hashing: 4, graphs: 20, recursion: 3, backtracking: 6, greedy: 6, dp: 10 });
    expect(summary.byLanguage).toEqual({ c: 184, cpp: 184, javascript: 184, python: 184, java: 184 });
  });

  it('verifies exact 184-file inventory on disk per language (920 total) and matches adapter.code verbatim', () => {
    const expectedExt = { c: '.c', cpp: '.cpp', javascript: '.js', python: '.py', java: '.java' };
    for (const lang of SUPPORTED_SOURCE_LANGUAGE_IDS) {
      const dir = path.resolve(process.cwd(), 'implementations', lang);
      const files = fs.readdirSync(dir).filter((f) => !f.endsWith('.md') && f !== '__pycache__');
      expect(files, `${lang} file count`).toHaveLength(184);
      for (const f of files) {
        expect(path.extname(f)).toBe(expectedExt[lang]);
      }
    }

    for (const entry of SOURCE_REGISTRY) {
      const absPath = path.resolve(process.cwd(), entry.relativePath);
      expect(fs.existsSync(absPath), `Missing ${entry.relativePath}`).toBe(true);
      expect(path.extname(entry.filename)).toBe(SOURCE_LANGUAGES[entry.language].extension);

      const diskSource = fs.readFileSync(absPath, 'utf8');
      expect(diskSource.trim().length, `Empty ${entry.relativePath}`).toBeGreaterThan(20);

      if (entry.language === 'java') {
        const match = diskSource.match(/public\s+class\s+([A-Za-z0-9_]+)/);
        expect(match?.[1], `Java class name mismatch in ${entry.relativePath}`).toBe(entry.javaClassName);
      }

      const adapter = allAdapters[entry.algorithmId];
      expect(adapter, `Missing adapter ${entry.algorithmId}`).toBeDefined();
      expect(adapter.code[entry.language]).toBe(diskSource);
    }
  });

  it('removes embedded multiline source strings from all 74 algorithm adapters', () => {
    const dirs = ['src/algorithms/sorting', 'src/algorithms/searching', 'src/algorithms/twoPointers'];
    let inspected = 0;
    for (const relDir of dirs) {
      const absDir = path.resolve(process.cwd(), relDir);
      const files = fs.readdirSync(absDir).filter((f) => f.endsWith('Adapter.js'));
      for (const file of files) {
        inspected++;
        const content = fs.readFileSync(path.join(absDir, file), 'utf8');
        for (const sym of ['C_SOURCE', 'CPP_SOURCE', 'JS_SOURCE', 'PYTHON_SOURCE', 'JAVA_SOURCE']) {
          expect(content).not.toMatch(new RegExp(`const\\s+${sym}\\s*=`));
        }
      }
    }
    expect(inspected).toBe(59);
  });

  it('loads native sources asynchronously via sourceRegistry and fails explicitly on invalid or empty targets', async () => {
    const bubbleC = await loadNativeSource('bubble-sort', 'c');
    expect(bubbleC.entry.relativePath).toBe('implementations/c/bubble_sort.c');
    expect(bubbleC.code).toContain('void bubbleSort(int arr[], int n)');

    const heapCpp = await loadNativeSource('heap-sort', 'cpp');
    expect(heapCpp.entry.relativePath).toBe('implementations/cpp/heap_sort.cpp');
    expect(heapCpp.code).toContain('void heapSort');

    const timJava = getSourceEntry('tim-sort', 'java');
    expect(timJava.filename).toBe('EducationalTimSort.java');
    expect(timJava.relativePath).toBe('implementations/java/EducationalTimSort.java');

    const lazyLoaded = await loadAdapterById('three-sum');
    expect(lazyLoaded?.id).toBe('three-sum');

    await expect(loadNativeSource('nonexistent-algo', 'c')).rejects.toThrow(/No native source registration/);
    await expect(loadNativeSource('bubble-sort', 'rust')).rejects.toThrow(/No native source registration/);
    await expect(
      loadNativeSource('bubble-sort', 'python', { customLoader: async () => '   ' })
    ).rejects.toThrow(/is empty/);
    expect(getAlgorithmSourceEntries('unknown-algo')).toBeNull();
  });

  it.each(REGISTERED_SOURCE_ALGORITHM_IDS)(
    'validates source-line mappings stay within bounds and never highlight blank lines for %s',
    (id) => {
      const adapter = allAdapters[id];
      if (typeof adapter.generateFrames !== 'function') return;
      const lineArrays = Object.fromEntries(
        SUPPORTED_SOURCE_LANGUAGE_IDS.map((lang) => [lang, adapter.code[lang].split(/\r?\n/)])
      );

      const frames = adapter.generateFrames(adapter.defaultInput);
      expect(frames.length).toBeGreaterThan(0);

      for (let i = 0; i < frames.length; i++) {
        const frame = frames[i];
        const codeLines = frame.metadata?.codeLines;
        expect(codeLines, `${id} frame ${i} missing metadata.codeLines`).toBeDefined();

        for (const lang of SUPPORTED_SOURCE_LANGUAGE_IDS) {
          const ln = codeLines[lang];
          if (ln === null || ln === undefined) continue;
          expect(Number.isInteger(ln), `${id} frame ${i} ${lang} non-integer line`).toBe(true);
          expect(ln, `${id} frame ${i} ${lang} line < 1`).toBeGreaterThanOrEqual(1);
          expect(ln, `${id} frame ${i} ${lang} line ${ln} > ${lineArrays[lang].length}`).toBeLessThanOrEqual(
            lineArrays[lang].length
          );
          const lineText = lineArrays[lang][ln - 1].trim();
          expect(lineText.length, `${id} frame ${i} ${lang} line ${ln} is blank`).toBeGreaterThan(0);
        }
      }
    }
  );

  it('verifies representative semantic source-line mappings across Sorting, Searching, and Two Pointers', () => {
    // Sorting: Bubble Sort compare & swap, Heap Sort extractHeapify & complete, Merge Sort call
    const bubbleFrames = allAdapters['bubble-sort'].generateFrames([5, 1]);
    const bubbleCmp = bubbleFrames.find((f) => f.operationType === OperationType.COMPARE);
    const bubbleSwap = bubbleFrames.find((f) => f.operationType === OperationType.SWAP);
    for (const lang of SUPPORTED_SOURCE_LANGUAGE_IDS) {
      const lines = allAdapters['bubble-sort'].code[lang].split(/\r?\n/);
      expect(lines[bubbleCmp.metadata.codeLines[lang] - 1]).toMatch(/>/);
      expect(lines[bubbleSwap.metadata.codeLines[lang] - 1]).toMatch(/temp|swap|arr\[j\]/);
    }

    const heapFrames = allAdapters['heap-sort'].generateFrames([4, 1, 3, 2]);
    const heapComplete = heapFrames.at(-1);
    const heapCppLines = allAdapters['heap-sort'].code.cpp.split(/\r?\n/);
    expect(heapComplete.metadata.codeLines.cpp).toBeLessThanOrEqual(heapCppLines.length);
    const heapCalls = heapFrames.filter((f) => f.operationType === OperationType.CALL);
    expect(heapCalls.length).toBeGreaterThan(0);
    for (const lang of SUPPORTED_SOURCE_LANGUAGE_IDS) {
      const lines = allAdapters['heap-sort'].code[lang].split(/\r?\n/);
      expect(lines[heapCalls[0].metadata.codeLines[lang] - 1]).toContain('heapify(');
    }

    // Searching: Binary Search Iterative compare & found, Uniform Binary Search C lines
    const binFrames = allAdapters['binary-search-iterative'].generateFrames({ array: [2, 5, 9, 14], target: 9 });
    const binFound = binFrames.find((f) => f.operationType === OperationType.FOUND);
    for (const lang of SUPPORTED_SOURCE_LANGUAGE_IDS) {
      const lines = allAdapters['binary-search-iterative'].code[lang].split(/\r?\n/);
      expect(lines[binFound.metadata.codeLines[lang] - 1]).toMatch(/return/i);
    }

    const ubsFrames = allAdapters['uniform-binary-search'].generateFrames({ array: [3, 9, 14, 21], target: 99 });
    const ubsNotFound = ubsFrames.at(-1);
    const ubsCLines = allAdapters['uniform-binary-search'].code.c.split(/\r?\n/);
    expect(ubsCLines[ubsNotFound.metadata.codeLines.c - 1]).toContain('return result;');

    // Two Pointers: Pair with Target Sum sum eval, Dutch National Flag partition swaps
    const pairFrames = allAdapters['pair-with-target-sum'].generateFrames({ array: [1, 3, 5, 8], target: 8 });
    const pairEval = pairFrames.find((f) => f.operationType === OperationType.SUM_EVAL);
    for (const lang of SUPPORTED_SOURCE_LANGUAGE_IDS) {
      const lines = allAdapters['pair-with-target-sum'].code[lang].split(/\r?\n/);
      expect(lines[pairEval.metadata.codeLines[lang] - 1]).toMatch(/sum/i);
    }

    const dnfFrames = allAdapters['dutch-national-flag'].generateFrames({ array: [2, 0, 1] });
    const dnfStep = dnfFrames.find((f) => f.operationType === OperationType.PARTITION_STEP);
    expect(dnfStep).toBeDefined();
    for (const lang of SUPPORTED_SOURCE_LANGUAGE_IDS) {
      const lines = allAdapters['dutch-national-flag'].code[lang].split(/\r?\n/);
      expect(lines[dnfStep.metadata.codeLines[lang] - 1]).toMatch(/swap|tmp|arr\[|==\s*[02]|===\s*[02]/i);
    }
  });

  it('loads native source via default entry loader without calling generateFrames and enforces explicit errors', async () => {
    const samplePairs = [
      ['bubble-sort', 'c'],
      ['binary-search-iterative', 'cpp'],
      ['pair-with-target-sum', 'python'],
    ];

    for (const [id, lang] of samplePairs) {
      const adapter = await loadAdapterById(id);
      const genSpy = vi.spyOn(adapter, 'generateFrames');
      const result = await loadNativeSource(id, lang);
      expect(result.entry.algorithmId).toBe(id);
      expect(result.entry.language).toBe(lang);
      expect(result.code).toBe(adapter.code[lang]);
      expect(genSpy).not.toHaveBeenCalled();
      genSpy.mockRestore();
    }

    await expect(
      loadNativeSource('bubble-sort', 'rust')
    ).rejects.toThrow(/No native source registration found/i);
    await expect(
      loadNativeSource('bubble-sort', 'java', { customLoader: async () => '   ' })
    ).rejects.toThrow(/is empty/i);

    const inlineOverride = await loadNativeSource('bubble-sort', 'python', {
      fallbackCodeMap: { python: '# custom-native-override' },
    });
    expect(inlineOverride.code).toBe('# custom-native-override');
  });

  it('enforces cross-platform canonical C99 integrity (LF == CRLF) while rejecting source, whitespace, missing, and extra-file drift', () => {
    const cDir = path.resolve(process.cwd(), 'implementations', 'c');
    expect(Object.keys(BASELINE_C_LF_HASHES)).toHaveLength(89);

    // 1. Live workspace canonical directory passes against trusted 452e396 LF baseline hashes + Phase 03
    const liveCheck = verifyCanonicalCDirectory(cDir, ALL_CANONICAL_C_LF_HASHES);
    expect(liveCheck.verifiedCount).toBe(184);

    // 2. Identical LF vs CRLF content produces identical normalized SHA-256
    const samplePath = path.join(cDir, 'binary_search_iterative.c');
    const lfText = fs.readFileSync(samplePath, 'utf8').replace(/\r\n/g, '\n');
    const crlfText = lfText.replace(/\n/g, '\r\n');
    expect(computeNormalizedSha256(lfText)).toBe(BASELINE_C_LF_HASHES['binary_search_iterative.c']);
    expect(computeNormalizedSha256(crlfText)).toBe(BASELINE_C_LF_HASHES['binary_search_iterative.c']);

    // 3. Whitespace changes OTHER than CRLF->LF must be detected cleanly
    expect(computeNormalizedSha256(`${lfText} `)).not.toBe(BASELINE_C_LF_HASHES['binary_search_iterative.c']);
    expect(computeNormalizedSha256(`${lfText}\n`)).not.toBe(BASELINE_C_LF_HASHES['binary_search_iterative.c']);
    expect(computeNormalizedSha256(lfText.replace('return mid;', 'return  mid;'))).not.toBe(
      BASELINE_C_LF_HASHES['binary_search_iterative.c']
    );
    expect(computeNormalizedSha256(Buffer.from('a\rb\n'))).not.toBe(
      computeNormalizedSha256(Buffer.from('a\nb\n'))
    );
    expect(normalizeCrlfToLfBuffer(Buffer.from('x\r\ny\rz')).toString('utf8')).toBe('x\ny\rz');

    // 4. Temp directory tests: simulated Linux LF checkout passes; modified/missing/extra file fails
    const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'algolens-c-integrity-'));
    try {
      for (const file of Object.keys(BASELINE_C_LF_HASHES)) {
        const lfBuf = normalizeCrlfToLfBuffer(fs.readFileSync(path.join(cDir, file)));
        fs.writeFileSync(path.join(tmpRoot, file), lfBuf);
      }
      expect(verifyCanonicalCDirectory(tmpRoot).verifiedCount).toBe(89);

      // Extra unexpected .c file
      fs.writeFileSync(path.join(tmpRoot, 'unexpected_algo.c'), 'int main(void){return 0;}\n');
      expect(() => verifyCanonicalCDirectory(tmpRoot)).toThrow(/Unexpected canonical C file\(s\): unexpected_algo\.c/);
      fs.unlinkSync(path.join(tmpRoot, 'unexpected_algo.c'));

      // Missing canonical file
      const savedBytes = fs.readFileSync(path.join(tmpRoot, 'bubble_sort.c'));
      fs.unlinkSync(path.join(tmpRoot, 'bubble_sort.c'));
      expect(() => verifyCanonicalCDirectory(tmpRoot)).toThrow(/Missing canonical C file\(s\): bubble_sort\.c/);
      fs.writeFileSync(path.join(tmpRoot, 'bubble_sort.c'), savedBytes);

      // Genuine source modification & trailing-space mutation
      fs.writeFileSync(
        path.join(tmpRoot, 'binary_search_iterative.c'),
        lfText.replace('int binarySearchIterative', 'int binarySearchModified')
      );
      expect(() => verifyCanonicalCDirectory(tmpRoot)).toThrow(
        /Canonical C LF-normalized hash mismatch for binary_search_iterative\.c/
      );

      fs.writeFileSync(path.join(tmpRoot, 'binary_search_iterative.c'), `${lfText} `);
      expect(() => verifyCanonicalCDirectory(tmpRoot)).toThrow(
        /Canonical C LF-normalized hash mismatch for binary_search_iterative\.c/
      );
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });
});
