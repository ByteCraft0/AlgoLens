/**
 * @file raceStressBank.js
 * 6 validated P06 Race & Stress-Test Arena learning challenges.
 * Uses distinct `p06-race-*` identifiers separate from the 630 P04/P05 challenge inventory.
 */

import {
  ANSWER_FORMATS,
  CHALLENGE_CONTRACT_VERSION,
  CHALLENGE_TYPES,
  DIFFICULTIES,
} from '../challengeContract.js';

function p06Challenge(fields) {
  return {
    version: CHALLENGE_CONTRACT_VERSION,
    categoryKey: 'experiments',
    sourceSystem: 'race-stress-arena',
    ...fields,
  };
}

export const RACE_STRESS_CHALLENGES = [
  p06Challenge({
    id: 'p06-race-1',
    algorithmId: 'insertion-sort',
    type: CHALLENGE_TYPES.PREDICTION,
    difficulty: DIFFICULTIES.BEGINNER,
    learningObjective: 'Predict which sorting algorithm performs fewer comparisons on nearly-sorted input.',
    question:
      'On a nearly-sorted array of 40 elements (90% already in order), which algorithm typically performs fewer comparisons?',
    answerFormat: ANSWER_FORMATS.SINGLE_CHOICE,
    options: [
      { id: 'a', label: 'Insertion Sort (adaptive inner loop exits early when elements are already ordered)' },
      { id: 'b', label: 'Selection Sort (always scans the entire unsorted suffix)' },
      { id: 'c', label: 'Both perform identical n(n-1)/2 comparisons' },
    ],
    validationRule: { correctOptionId: 'a' },
    hints: [
      'Think about whether each algorithm adapts to existing order.',
      'Selection Sort always scans the full remaining suffix regardless of input order.',
      'Insertion Sort stops shifting as soon as arr[j] <= key.',
      'Insertion Sort approaches O(n) on nearly-sorted data.',
    ],
    explanation:
      'Insertion Sort is adaptive and terminates its inner comparison loop early when elements are nearly in place, whereas Selection Sort always performs n(n - 1)/2 comparisons.',
  }),
  p06Challenge({
    id: 'p06-race-2',
    algorithmId: 'bubble-sort',
    type: CHALLENGE_TYPES.CONCEPT,
    difficulty: DIFFICULTIES.INTERMEDIATE,
    learningObjective: 'Explain observed quadratic growth in stress tests.',
    question:
      'In a Stress-Test Arena sweep on reverse-sorted arrays, doubling n from 200 to 400 increases Bubble Sort comparisons by roughly:',
    answerFormat: ANSWER_FORMATS.SINGLE_CHOICE,
    options: [
      { id: 'a', label: '4x (quadratic O(n²) scaling)' },
      { id: 'b', label: '2x (linear O(n) scaling)' },
      { id: 'c', label: '2.2x (O(n log n) scaling)' },
    ],
    validationRule: { correctOptionId: 'a' },
    hints: [
      'Reverse-sorted input is the proven worst case for Bubble Sort.',
      'Worst-case comparisons equal n(n - 1)/2.',
      'Plug in n = 200 vs n = 400 into n².',
      '(2n)² = 4n², so comparisons quadruple.',
    ],
    explanation:
      'Worst-case Bubble Sort performs n(n - 1)/2 comparisons. Doubling n multiplies n² by 4, producing ~4x growth.',
  }),
  p06Challenge({
    id: 'p06-race-3',
    algorithmId: 'quick-sort-lomuto',
    type: CHALLENGE_TYPES.CONCEPT,
    difficulty: DIFFICULTIES.INTERMEDIATE,
    learningObjective: 'Identify why a sorted array degrades Lomuto Quick Sort.',
    question:
      'Why does an already-sorted ascending array cause Lomuto Quick Sort (last-element pivot) to degrade to O(n²)?',
    answerFormat: ANSWER_FORMATS.SINGLE_CHOICE,
    options: [
      { id: 'a', label: 'The rightmost element is always the maximum, creating maximally unbalanced 0 and (n-1) partitions' },
      { id: 'b', label: 'Sorted arrays disable recursion in JavaScript' },
      { id: 'c', label: 'Lomuto partition swaps every pair twice when sorted' },
    ],
    validationRule: { correctOptionId: 'a' },
    hints: [
      'Lomuto partition chooses arr[hi] as the pivot.',
      'In an ascending sorted array, arr[hi] is larger than all elements before it.',
      'Every partition puts n - 1 elements on the left and 0 on the right.',
      'Recursion depth becomes n, yielding Θ(n²) total work.',
    ],
    explanation:
      'Choosing the last element as pivot on sorted input produces a 0-element and (n - 1)-element split at every level, leading to O(n) recursion depth and Θ(n²) comparisons.',
  }),
  p06Challenge({
    id: 'p06-race-4',
    algorithmId: 'merge-sort',
    type: CHALLENGE_TYPES.CONCEPT,
    difficulty: DIFFICULTIES.INTERMEDIATE,
    learningObjective: 'Select an appropriate algorithm for an adversarial input distribution.',
    question:
      'Which sorting algorithm guarantees O(n log n) worst-case comparisons even on reverse-sorted or alternating distributions without relying on random pivot luck?',
    answerFormat: ANSWER_FORMATS.SINGLE_CHOICE,
    options: [
      { id: 'a', label: 'Merge Sort' },
      { id: 'b', label: 'Lomuto Quick Sort' },
      { id: 'c', label: 'Insertion Sort' },
    ],
    validationRule: { correctOptionId: 'a' },
    hints: [
      'Compare worst-case time bounds rather than average-case bounds.',
      'Insertion Sort and deterministic Lomuto Quick Sort are O(n²) in the worst case.',
      'Merge Sort always splits the array in half at the midpoint.',
      'Merge Sort guarantees Θ(n log n) comparisons on every distribution.',
    ],
    explanation:
      'Merge Sort always divides the subarray at the midpoint regardless of value ordering, guaranteeing Θ(n log n) worst-case comparisons.',
  }),
  p06Challenge({
    id: 'p06-race-5',
    algorithmId: 'binary-search-iterative',
    type: CHALLENGE_TYPES.CONCEPT,
    difficulty: DIFFICULTIES.INTERMEDIATE,
    learningObjective: 'Interpret benchmark variability and IQR uncertainty.',
    question:
      'In Race Mode C, Algorithm A has median 0.12 ms (IQR 0.08 ms) and Algorithm B has median 0.14 ms (IQR 0.09 ms). What is the scientifically accurate conclusion?',
    answerFormat: ANSWER_FORMATS.SINGLE_CHOICE,
    options: [
      { id: 'a', label: 'The difference is within overlapping IQR variability and timer resolution; no definitive winner should be claimed' },
      { id: 'b', label: 'Algorithm A is proven asymptotically faster for all inputs' },
      { id: 'c', label: 'Algorithm B failed correctness verification' },
    ],
    validationRule: { correctOptionId: 'a' },
    hints: [
      'Look at the spread (IQR) relative to the 0.02 ms difference in medians.',
      'Browser timers and JIT/GC introduce sub-millisecond noise.',
      'Overlapping IQRs mean the distributions are not cleanly separated.',
      'Avoid claiming a definitive winner when differences fall within measurement uncertainty.',
    ],
    explanation:
      'When interquartile ranges overlap and median differences are near timer resolution, measured differences reflect runtime noise rather than a definitive performance advantage.',
  }),
  p06Challenge({
    id: 'p06-race-6',
    algorithmId: 'linear-search',
    type: CHALLENGE_TYPES.CONCEPT,
    difficulty: DIFFICULTIES.BEGINNER,
    learningObjective: 'Understand why correctness oracles must run independently of performance ranking.',
    question:
      'If a sorting algorithm runs in 0.01 ms during a stress test because it returned an unsorted prefix, what must the Stress-Test Arena oracle do?',
    answerFormat: ANSWER_FORMATS.SINGLE_CHOICE,
    options: [
      { id: 'a', label: 'Mark the run failed, record the seed and violated invariant, and exclude it from performance rankings' },
      { id: 'b', label: 'Award it first place for fastest execution time' },
      { id: 'c', label: 'Silently sort the output before displaying results' },
    ],
    validationRule: { correctOptionId: 'a' },
    hints: [
      'Speed without correctness is invalid.',
      'Reproducibility requires keeping the seed that triggered the bug.',
      'Never silently repair broken output.',
      'Mark failed, preserve seed/input, and exclude from rankings.',
    ],
    explanation:
      'An independent correctness oracle must flag any invariant violation, preserve the reproducible seed/input, and exclude invalid runs from rankings.',
  }),
];
