/**
 * @file curriculumIntegration.js
 * Educational integration for P07.1 Developer Studio:
 * - Access to all 184 canonical algorithms x 5 languages = 920 implementations
 * - 12 executable examples with real test suites for Submit evaluation
 * - Practice Arena debugging/starter challenges loader
 */

import { getAllCurriculumEntries } from '../data/curriculumMeta.js';
import { loadNativeSource, SOURCE_LANGUAGES, getSourceEntry } from '../algorithms/sourceRegistry.js';
import { CODE_STUDIO_EXAMPLES } from './examples.js';
import { getExtensionForLanguage } from './projectStorage.js';

export const EXAMPLE_TEST_SUITES = Object.freeze({
  'linear-search': [
    { name: 'Target present at index 4', rawInput: '[14, 7, 23, 9, 42, 18]', expectedOutput: 'Target 42 found at index: 4' },
    { name: 'Target at head index 0', rawInput: '[42, 1, 2]', expectedOutput: 'Target 42 found at index: 0' },
    { name: 'Target absent returns -1', rawInput: '[1, 2, 3]', expectedOutput: 'Target 42 found at index: -1' },
  ],
  'binary-search': [
    { name: 'Target 27 in sorted array', rawInput: '[3, 8, 12, 19, 27, 34, 51]', expectedOutput: 'Binary search result: 4' },
    { name: 'Target 27 at index 0', rawInput: '[27, 30, 40]', expectedOutput: 'Binary search result: 0' },
    { name: 'Target absent returns -1', rawInput: '[1, 2, 3]', expectedOutput: 'Binary search result: -1' },
  ],
  'bubble-sort': [
    { name: 'Unsorted 5 elements', rawInput: '[29, 10, 14, 37, 13]', expectedOutput: 'Sorted: [10, 13, 14, 29, 37]' },
    { name: 'Classic sample', rawInput: '[5, 1, 4, 2, 8]', expectedOutput: 'Sorted: [1, 2, 4, 5, 8]' },
  ],
  'insertion-sort': [
    { name: 'Standard sample', rawInput: '[12, 11, 13, 5, 6]', expectedOutput: 'Sorted: [5, 6, 11, 12, 13]' },
    { name: 'Reverse sorted', rawInput: '[3, 2, 1]', expectedOutput: 'Sorted: [1, 2, 3]' },
  ],
  'array-sum': [
    { name: 'Lost numbers sum', rawInput: '[4, 8, 15, 16, 23, 42]', expectedOutput: 'Sum: 108' },
    { name: 'Small array', rawInput: '[1, 2, 3]', expectedOutput: 'Sum: 6' },
  ],
  'array-reversal': [
    { name: 'Six elements', rawInput: '[1, 2, 3, 4, 5, 6]', expectedOutput: 'Reversed: [6, 5, 4, 3, 2, 1]' },
    { name: 'Three elements', rawInput: '[10, 20, 30]', expectedOutput: 'Reversed: [30, 20, 10]' },
  ],
  'max-element': [
    { name: 'Positive integers', rawInput: '[17, 4, 92, 31, 58]', expectedOutput: 'Max value: 92' },
    { name: 'Negative integers', rawInput: '[-5, -1, -9]', expectedOutput: 'Max value: -1' },
  ],
  'frequency-counting': [
    { name: 'Bounded buckets 0..5', rawInput: '[1, 2, 2, 3, 1, 2, 4, 3]', expectedOutput: 'Buckets 0..5: [0, 2, 3, 2, 1, 0]' },
  ],
  factorial: [
    { name: 'n = 6', rawInput: '6', expectedOutput: 'factorial(6) = 720' },
    { name: 'n = 5', rawInput: '5', expectedOutput: 'factorial(5) = 120' },
  ],
  'fibonacci-recursive': [
    { name: 'n = 6', rawInput: '6', expectedOutput: 'fib(6) = 8' },
    { name: 'n = 7', rawInput: '7', expectedOutput: 'fib(7) = 13' },
  ],
  'euclidean-gcd': [
    { name: 'gcd(48, 18)', rawInput: '', expectedOutput: 'gcd(48, 18) = 6' },
  ],
  'two-pointer-pair': [
    { name: 'Pair summing to 18', rawInput: '[2, 5, 7, 11, 15]', expectedOutput: 'Pair indices: [2, 3]' },
    { name: 'Pair at [1, 2]', rawInput: '[1, 7, 11, 20]', expectedOutput: 'Pair indices: [1, 2]' },
  ],
});

let cachedCatalog = null;

export function getCurriculumCatalog() {
  if (!cachedCatalog) {
    cachedCatalog = getAllCurriculumEntries().map((entry) => ({
      id: entry.id,
      name: entry.name,
      familyKey: entry.familyKey,
      familyLabel: entry.familyLabel,
      path: entry.path,
      description: entry.description,
      timeComplexity: entry.timeComplexity,
      spaceComplexity: entry.spaceComplexity,
    }));
  }
  return cachedCatalog;
}

export function getSupportedLanguageOptions() {
  return Object.values(SOURCE_LANGUAGES).map((lang) => ({
    id: lang.id,
    studioLanguage: lang.id === 'javascript' ? 'js-subset' : lang.id,
    name: lang.name,
    standard: lang.standard,
    extension: lang.extension,
    executableInBrowser: lang.id === 'javascript',
  }));
}

export async function loadCurriculumImplementationForStudio(algorithmId, language = 'javascript') {
  const normalizedLang = language === 'js-subset' ? 'javascript' : language;
  const entry = getSourceEntry(algorithmId, normalizedLang);
  if (!entry) {
    throw new Error(`No canonical implementation found for "${algorithmId}" in ${normalizedLang}.`);
  }
  const { code } = await loadNativeSource(algorithmId, normalizedLang);
  const catalogEntry = getCurriculumCatalog().find((c) => c.id === algorithmId);
  const studioLang = normalizedLang === 'javascript' ? 'js-subset' : normalizedLang;
  const fileName = `${algorithmId.replace(/[^a-z0-9-]/gi, '_')}${getExtensionForLanguage(studioLang)}`;

  return {
    name: fileName,
    language: studioLang,
    content: code,
    reference: {
      algorithmId,
      language: normalizedLang,
      title: catalogEntry?.name || algorithmId,
      originalSource: code,
      kind: 'curriculum',
    },
  };
}

export async function loadPracticeStarterChallenges() {
  const { loadDebuggingBank } = await import('../learning/questionBankLoader.js');
  const debugging = await loadDebuggingBank();
  const jsStarters = CODE_STUDIO_EXAMPLES.slice(0, 6).map((ex) => ({
    id: `starter-${ex.id}`,
    title: `${ex.title} (JS Practice)`,
    category: ex.category,
    language: 'js-subset',
    rawInput: ex.rawInput,
    source: ex.source,
    exampleId: ex.id,
    kind: 'js-challenge',
    prompt: `Modify and submit ${ex.title} to pass all test cases in the Educational JS Subset.`,
  }));

  const cChallenges = (debugging || []).slice(0, 20).map((item) => ({
    id: item.id,
    title: `${item.algorithmId} — ${item.defectCategory}`,
    category: item.categoryKey,
    language: 'c',
    rawInput: '',
    source: item.code,
    kind: 'c-debugging',
    prompt: item.question,
    expectedBehavior: item.expectedBehavior,
  }));

  return [...jsStarters, ...cChallenges];
}

export const PYTHON_EXAMPLE_SUITES = Object.freeze({
  'python-hello': [
    { name: 'Prints Hello World', rawInput: '', expectedOutput: 'Hello, World!' },
  ],
  'python-linear-search': [
    { name: 'Finds target 42 at index 4', rawInput: '42', expectedOutput: '4' },
    { name: 'Returns -1 when absent', rawInput: '99', expectedOutput: '-1' },
  ],
  'python-factorial': [
    { name: 'Factorial of 6', rawInput: '6', expectedOutput: '720' },
    { name: 'Factorial of 0', rawInput: '0', expectedOutput: '1' },
  ],
});

export async function evaluateTestSuite(workerClient, source, testCases = []) {
  if (!workerClient || !Array.isArray(testCases) || testCases.length === 0) {
    return {
      supported: false,
      passedCount: 0,
      totalCount: 0,
      results: [],
      message: 'No automated test suite is attached to this file. Use Run & Trace for interactive debugging.',
    };
  }

  const results = [];
  let passedCount = 0;

  for (const tc of testCases) {
    try {
      const res = await workerClient.execute({ source, rawInput: tc.rawInput || '' });
      const actualOutput = (res.output || []).join('\n').trim();
      const expectedOutput = String(tc.expectedOutput || '').trim();
      const passed = Boolean(res.ok && actualOutput === expectedOutput);
      if (passed) passedCount += 1;

      results.push({
        name: tc.name,
        rawInput: tc.rawInput || '',
        expectedOutput,
        actualOutput: res.ok ? actualOutput : `Error: ${res.error || 'Runtime error'}`,
        passed,
        ok: res.ok,
        error: res.error || null,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Execution failed.';
      results.push({
        name: tc.name,
        rawInput: tc.rawInput || '',
        expectedOutput: String(tc.expectedOutput || '').trim(),
        actualOutput: `Error: ${msg}`,
        passed: false,
        ok: false,
        error: msg,
        timedOut: /timeout/i.test(msg),
      });
    }
  }

  return {
    supported: true,
    passedCount,
    totalCount: testCases.length,
    allPassed: passedCount === testCases.length,
    results,
  };
}
