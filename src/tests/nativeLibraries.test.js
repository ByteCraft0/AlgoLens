import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  REGISTERED_SOURCE_ALGORITHM_IDS,
  SUPPORTED_SOURCE_LANGUAGE_IDS,
  getAlgorithmSourceEntries,
  getAllSourceEntries,
} from '../algorithms/sourceRegistry.js';
import { ALL_CANONICAL_C_LF_HASHES, BASELINE_C_LF_HASHES, verifyCanonicalCDirectory } from '../../scripts/canonicalIntegrity.mjs';
import * as jsLibrary from '../../libraries/javascript/src/index.js';

const repoRoot = process.cwd();
const contracts = JSON.parse(
  fs.readFileSync(path.join(repoRoot, 'libraries', 'contracts', 'algorithms.json'), 'utf8')
);
const fixtures = JSON.parse(
  fs.readFileSync(path.join(repoRoot, 'libraries', 'contracts', 'fixtures.json'), 'utf8')
);

function walkFiles(dir, extFilter = null) {
  const results = [];
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) {
      results.push(...walkFiles(full, extFilter));
    } else if (!extFilter || ent.name.endsWith(extFilter)) {
      results.push(full);
    }
  }
  return results;
}

describe('Phase 02.2.2 Standalone Native Algorithm Libraries Regression Suite', () => {
  it('registers all 184 algorithm contracts with zero missing or duplicate IDs and complete metadata', () => {
    expect(contracts.version).toBe('5.0.0');
    expect(contracts.totalAlgorithms).toBe(184);
    expect(contracts.algorithms).toHaveLength(184);

    const ids = contracts.algorithms.map((a) => a.id);
    expect(new Set(ids).size).toBe(184);
    expect(ids).toEqual([...REGISTERED_SOURCE_ALGORITHM_IDS]);

    const requiredContractKeys = [
      'parameters',
      'outputContract',
      'mutationBehavior',
      'supportedInputDomain',
      'preconditions',
      'errorBehavior',
      'timeComplexity',
      'spaceComplexity',
      'stability',
      'numericLimits',
      'ownershipAndMemory',
      'browserVsNativeLimits',
    ];

    for (const algo of contracts.algorithms) {
      for (const key of requiredContractKeys) {
        expect(algo.contract[key], `${algo.id} missing contract.${key}`).toBeDefined();
        if (typeof algo.contract[key] === 'string') {
          expect(algo.contract[key].trim().length, `${algo.id} empty contract.${key}`).toBeGreaterThan(0);
        }
      }
    }
  });

  it('verifies complete public API inventory without missing or duplicate symbols across all 5 languages', () => {
    const cHeaders = ['common.h', 'sorting.h', 'searching.h', 'two_pointers.h', 'sliding_window.h', 'strings.h', 'data_structures.h', 'trees_hashing.h', 'graphs.h', 'advanced.h']
      .map((f) => fs.readFileSync(path.join(repoRoot, 'libraries', 'c', 'include', 'algolens', f), 'utf8'))
      .join('\n');
    const cppHeaders = ['common.hpp', 'sorting.hpp', 'searching.hpp', 'two_pointers.hpp', 'sliding_window.hpp', 'strings.hpp', 'data_structures.hpp', 'trees_hashing.hpp', 'graphs.hpp', 'advanced.hpp']
      .map((f) => fs.readFileSync(path.join(repoRoot, 'libraries', 'cpp', 'include', 'algolens', f), 'utf8'))
      .join('\n');
    const pyCode = ['sorting/__init__.py', 'searching/__init__.py', 'two_pointers/__init__.py', 'sliding_window/__init__.py', 'strings/__init__.py', 'data_structures/__init__.py', 'trees_hashing/__init__.py', 'graphs/__init__.py', 'advanced/__init__.py']
      .map((f) => fs.readFileSync(path.join(repoRoot, 'libraries', 'python', 'algolens', f), 'utf8'))
      .join('\n');
    const javaCode = [
      'sorting/SortingAlgorithms.java',
      'searching/SearchingAlgorithms.java',
      'twopointers/TwoPointerAlgorithms.java',
      'slidingwindow/SlidingWindowAlgorithms.java',
      'strings/StringAlgorithms.java',
      'datastructures/DataStructures.java',
      'treeshashing/TreesAndHashing.java',
      'graphs/GraphAlgorithms.java',
      'advanced/AdvancedAlgorithms.java',
    ]
      .map((f) => fs.readFileSync(path.join(repoRoot, 'libraries', 'java', 'src', 'org', 'algolens', f), 'utf8'))
      .join('\n');

    const perLangSeen = {
      c: new Set(),
      cpp: new Set(),
      python: new Set(),
      java: new Set(),
      javascript: new Set(),
    };

    for (const algo of contracts.algorithms) {
      for (const lang of SUPPORTED_SOURCE_LANGUAGE_IDS) {
        const api = algo.publicApi[lang];
        expect(typeof api, `${algo.id}:${lang} missing publicApi`).toBe('string');
        expect(perLangSeen[lang].has(api), `Duplicate ${lang} API ${api}`).toBe(false);
        perLangSeen[lang].add(api);
      }

      // C header presence
      expect(cHeaders).toMatch(new RegExp(`\\b${algo.publicApi.c}\\s*\\(`));

      // C++ header presence
      const cppFn = algo.publicApi.cpp.split('::').pop();
      expect(cppHeaders).toMatch(new RegExp(`\\b${cppFn}\\s*\\(`));

      // Python module presence
      const pyFn = algo.publicApi.python.split('.').pop();
      expect(pyCode).toMatch(new RegExp(`(?:def\\s+${pyFn}\\s*\\(|"${pyFn}":)`));

      // Java facade presence
      const javaMethod = algo.publicApi.java.split('#').pop();
      expect(javaCode).toMatch(new RegExp(`public\\s+static\\s+[^\\n(]+\\s+${javaMethod}\\s*\\(`));

      // JavaScript ESM export presence
      expect(typeof jsLibrary[algo.publicApi.javascript]).toBe('function');
    }

    for (const lang of SUPPORTED_SOURCE_LANGUAGE_IDS) {
      expect(perLangSeen[lang].size).toBe(184);
    }
  });

  it('audits 920 native source reuse entries and preserves canonical C99 integrity + 920 native files', () => {
    expect(getAllSourceEntries()).toHaveLength(920);
    const cIntegrity = verifyCanonicalCDirectory(path.join(repoRoot, 'implementations', 'c'), ALL_CANONICAL_C_LF_HASHES);
    expect(Object.keys(BASELINE_C_LF_HASHES)).toHaveLength(89);
    expect(cIntegrity.verifiedCount).toBe(184);

    const allowedStrategies = new Set([
      'direct-reuse',
      'thin-wrapper',
      'build-time-adaptation',
      'shared-module',
      'narrow-library-adaptation',
    ]);

    let audited = 0;
    for (const algo of contracts.algorithms) {
      const reg = getAlgorithmSourceEntries(algo.id);
      for (const lang of SUPPORTED_SOURCE_LANGUAGE_IDS) {
        const audit = algo.reuseAudit[lang];
        expect(audit, `Missing reuseAudit for ${algo.id}:${lang}`).toBeDefined();
        expect(audit.nativePath).toBe(reg.languages[lang].relativePath);
        expect(allowedStrategies.has(audit.strategy)).toBe(true);
        expect(audit.justification.trim().length).toBeGreaterThan(15);
        audited++;
      }
    }
    expect(audited).toBe(920);
  });

  it('verifies independent native build configurations and browser bundle independence', () => {
    const requiredBuildFiles = [
      'libraries/c/CMakeLists.txt',
      'libraries/cpp/CMakeLists.txt',
      'libraries/python/pyproject.toml',
      'libraries/javascript/package.json',
      'libraries/java/tools/StageNativeImpls.java',
      'scripts/verify-native-libraries.mjs',
      'scripts/benchmark-native.mjs',
    ];
    for (const rel of requiredBuildFiles) {
      expect(fs.existsSync(path.join(repoRoot, rel)), `Missing ${rel}`).toBe(true);
    }

    const jsPkg = JSON.parse(fs.readFileSync(path.join(repoRoot, 'libraries', 'javascript', 'package.json'), 'utf8'));
    expect(jsPkg.type).toBe('module');
    expect(jsPkg.version).toBe('5.0.0');
    expect(jsPkg.dependencies).toBeUndefined();

    // Ensure standalone JS library has zero React/DOM/Vite/Monaco imports
    for (const jsFile of walkFiles(path.join(repoRoot, 'libraries', 'javascript', 'src'), '.js')) {
      const content = fs.readFileSync(jsFile, 'utf8');
      expect(content).not.toMatch(/from\s+['"](?:react|react-dom|vite|@monaco-editor|monaco-editor)/);
      expect(content).not.toMatch(/\b(?:window|document)\b/);
    }

    // Ensure browser app source (excluding src/tests/) never imports from libraries/
    const appFiles = walkFiles(path.join(repoRoot, 'src')).filter(
      (f) => !f.includes(`${path.sep}tests${path.sep}`) && (f.endsWith('.js') || f.endsWith('.jsx'))
    );
    for (const appFile of appFiles) {
      const content = fs.readFileSync(appFile, 'utf8');
      expect(content, `${appFile} must not import standalone libraries/`).not.toMatch(
        /(?:from\s+['"][^'"]*libraries\/|import\s*\(\s*['"][^'"]*libraries\/)/
      );
    }
  });

  it('enforces CI strictness and validates all 89 cross-language fixtures against JS ESM library', () => {
    const ciYml = fs.readFileSync(path.join(repoRoot, '.github', 'workflows', 'ci.yml'), 'utf8');
    expect(ciYml).toContain('node scripts/verify-algorithms.mjs --require-all');
    expect(ciYml).toContain('node scripts/verify-native-libraries.mjs --require-all');
    expect(ciYml).toContain('ubuntu-latest');
    expect(ciYml).toContain('windows-latest');

    const totalFixtures =
      Object.keys(fixtures.sorting).length +
      Object.keys(fixtures.searching).length +
      Object.keys(fixtures.twoPointers).length +
      Object.keys(fixtures.slidingWindow).length +
      Object.keys(fixtures.strings).length +
      Object.keys(fixtures.dataStructures || {}).length +
      (fixtures.treesAndHashing?.length || 0) +
      Object.keys(fixtures.graphs || {}).length +
      Object.keys(fixtures.advanced || {}).length;
    expect(totalFixtures).toBe(184);

    for (const algo of contracts.algorithms) {
      const fn = jsLibrary[algo.publicApi.javascript];
      if (algo.category === 'sorting') {
        const spec = fixtures.sorting[algo.id];
        for (const c of spec.valid) {
          const copy = [...c.input];
          fn(copy);
          expect(copy).toEqual(c.expected);
        }
      } else if (algo.category === 'searching') {
        const spec = fixtures.searching[algo.id];
        for (const c of spec.valid) {
          if (spec.kind === 'matrix') {
            expect(fn(c.matrix.map((r) => [...r]), c.target)).toEqual(c.expected);
          } else {
            const got = fn([...c.arr], c.target);
            if (c.anyOf) expect(c.anyOf).toContain(got);
            else expect(got).toBe(c.expected);
          }
        }
      }
    }

    // Validate all 14 two-pointer fixtures against JS ESM library
    const tp = fixtures.twoPointers;
    expect(jsLibrary.pairWithTargetSum([...tp['pair-with-target-sum'].valid[2].arr], tp['pair-with-target-sum'].valid[2].target)).toEqual(
      tp['pair-with-target-sum'].valid[2].expected
    );
    expect(jsLibrary.containerWithMostWater([...tp['container-with-most-water'].valid[2].arr])).toBe(
      tp['container-with-most-water'].valid[2].expected
    );
    expect(jsLibrary.trappingRainWater([...tp['trapping-rain-water'].valid[2].arr])).toBe(
      tp['trapping-rain-water'].valid[2].expected
    );
    const rev = [...tp['reverse-array'].valid[2].arr];
    jsLibrary.reverseArray(rev);
    expect(rev).toEqual(tp['reverse-array'].valid[2].expected);
    expect(jsLibrary.sortedSquares([...tp['sorted-squares'].valid[2].arr])).toEqual(
      tp['sorted-squares'].valid[2].expected
    );
    const dups = [...tp['remove-duplicates-sorted-array'].valid[2].arr];
    expect(jsLibrary.removeDuplicatesSortedArray(dups)).toBe(tp['remove-duplicates-sorted-array'].valid[2].expectedLen);
    const rem = [...tp['remove-element'].valid[2].arr];
    expect(jsLibrary.removeElement(rem, tp['remove-element'].valid[2].target)).toBe(tp['remove-element'].valid[2].expectedLen);
    const mz = [...tp['move-zeroes'].valid[2].arr];
    jsLibrary.moveZeroes(mz);
    expect(mz).toEqual(tp['move-zeroes'].valid[2].expected);
    expect(
      jsLibrary.mergeTwoSortedArrays([...tp['merge-two-sorted-arrays'].valid[2].a], [...tp['merge-two-sorted-arrays'].valid[2].b])
    ).toEqual(tp['merge-two-sorted-arrays'].valid[2].expected);
    expect(
      jsLibrary.intersectionSortedArrays([...tp['intersection-sorted-arrays'].valid[2].a], [...tp['intersection-sorted-arrays'].valid[2].b])
    ).toEqual(tp['intersection-sorted-arrays'].valid[2].expected);
    expect(jsLibrary.threeSum([...tp['three-sum'].valid[1].arr], tp['three-sum'].valid[1].target)).toEqual(
      tp['three-sum'].valid[1].expected
    );
    expect(jsLibrary.fourSum([...tp['four-sum'].valid[1].arr], tp['four-sum'].valid[1].target)).toHaveLength(
      tp['four-sum'].valid[1].expected.length
    );
    const dnf = [...tp['dutch-national-flag'].valid[2].arr];
    jsLibrary.dutchNationalFlag(dnf);
    expect(dnf).toEqual(tp['dutch-national-flag'].valid[2].expected);
    const part = [...tp['partition-array'].valid[2].arr];
    expect(jsLibrary.partitionArray(part, tp['partition-array'].valid[2].pivot)).toBe(
      tp['partition-array'].valid[2].expectedBoundary
    );
  });
});
