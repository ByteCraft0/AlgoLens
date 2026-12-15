/**
 * @file curriculumExpansionBank.js
 * Lazy-loaded P07.12.2 expansion bank providing edge-case, implementation,
 * and advanced complexity/trade-off challenges across all 184 curriculum algorithms,
 * ensuring every algorithm has at least 5 meaningful challenges with balanced
 * Easy (beginner), Medium (intermediate), and Hard (advanced) coverage.
 */

import { getAllCurriculumEntries } from '../../data/curriculumMeta.js';
import {
  ANSWER_FORMATS,
  CHALLENGE_CONTRACT_VERSION,
  CHALLENGE_TYPES,
  DIFFICULTIES,
} from '../challengeContract.js';

function buildEdgeCaseChallenge(entry) {
  const { id, name, familyKey, subCategory, description } = entry;
  const base = {
    id: `exp-${id}-edge`,
    version: CHALLENGE_CONTRACT_VERSION,
    algorithmId: id,
    categoryKey: familyKey,
    type: CHALLENGE_TYPES.CONCEPT,
    difficulty: DIFFICULTIES.INTERMEDIATE,
    sourceSystem: 'curriculum',
    tags: ['edge-case', 'implementation', subCategory || familyKey].filter(Boolean),
  };

  switch (familyKey) {
    case 'sorting':
      return {
        ...base,
        learningObjective: `Handle boundary and duplicate-element edge cases in ${name}.`,
        question: `When running ${name} on an array of length n <= 1 (empty or single element), what is the required behavior?`,
        answerFormat: ANSWER_FORMATS.SINGLE_CHOICE,
        options: [
          { id: 'a', label: 'Return immediately with 0 swaps/writes because arrays of length <= 1 are vacuously sorted.' },
          { id: 'b', label: 'Pad the array with sentinel zeros up to length 2 before sorting.' },
          { id: 'c', label: 'Throw an out-of-bounds error unless n is a power of two.' },
          { id: 'd', label: 'Always allocate an O(n log n) auxiliary buffer first.' },
        ],
        validationRule: { correctOptionId: 'a' },
        hints: [
          `Consider the base-case precondition for ${name}.`,
          'An empty or 1-element array already satisfies arr[i] <= arr[i+1] vacuously.',
          'Guarding n <= 1 prevents invalid index access in loop bounds or pivot/midpoint splits.',
          'Return immediately with 0 swaps/writes.',
        ],
        explanation: `${name} (${description || subCategory}) must treat arrays of length 0 or 1 as already sorted to avoid out-of-bounds access and unnecessary work.`,
      };

    case 'searching':
      return {
        ...base,
        learningObjective: `Handle target-absent and boundary conditions in ${name}.`,
        question: `What must ${name} return or signal when the target key is smaller than the minimum element or not present in the input?`,
        answerFormat: ANSWER_FORMATS.SINGLE_CHOICE,
        options: [
          { id: 'a', label: 'Terminate cleanly when the search bounds cross/exhaust and return the sentinel not-found value (e.g., -1).' },
          { id: 'b', label: 'Wrap around modulo n indefinitely until a match is found.' },
          { id: 'c', label: 'Return index 0 as the closest element by default.' },
          { id: 'd', label: 'Mutate the input array by inserting the target at the end.' },
        ],
        validationRule: { correctOptionId: 'a' },
        hints: [
          `Check the loop termination condition in ${name}.`,
          'A search algorithm must never read past [0, n - 1] or loop forever when the key is absent.',
          'When the search interval becomes empty, return -1 (not found).',
          'Terminate cleanly when bounds cross and return -1.',
        ],
        explanation: `${name} terminates when its search space is exhausted and returns a not-found sentinel (-1) without mutating the array.`,
      };

    case 'twoPointers':
      return {
        ...base,
        learningObjective: `Maintain pointer termination and boundary safety in ${name}.`,
        question: `In ${name}, why is the loop invariant around pointer termination (e.g., left < right or slow/fast bounds) critical on edge-case inputs?`,
        answerFormat: ANSWER_FORMATS.SINGLE_CHOICE,
        options: [
          { id: 'a', label: 'It prevents double-counting or out-of-bounds reads when elements are all equal, empty, or have no valid pair.' },
          { id: 'b', label: 'It forces the algorithm to restart from index 0 after every comparison.' },
          { id: 'c', label: 'It converts the O(n) scan into an O(n²) nested loop.' },
          { id: 'd', label: 'It requires sorting the array inside every loop iteration.' },
        ],
        validationRule: { correctOptionId: 'a' },
        hints: [
          `Think about what happens in ${name} when left == right or when the array has < 2 elements.`,
          'Strict bounds keep pointers inside [0, n - 1] and ensure each candidate state is visited at most once.',
          'If pointers cross without a strict guard, the same element could be paired with itself.',
          'Strict pointer bounds prevent double-counting and out-of-bounds reads.',
        ],
        explanation: `${name} relies on monotonic pointer movement and strict boundary checks so edge cases (empty, single-element, or all-duplicate inputs) terminate in linear time.`,
      };

    case 'slidingWindow':
      return {
        ...base,
        learningObjective: `Handle window-size and empty-subarray edge cases in ${name}.`,
        question: `In ${name}, what edge case must be handled when the input length n is 0 or smaller than the required window/constraint?`,
        answerFormat: ANSWER_FORMATS.SINGLE_CHOICE,
        options: [
          { id: 'a', label: 'Guard against n == 0 or window > n before reading indices, returning the identity/empty result.' },
          { id: 'b', label: 'Extend the array with negative infinity values until n == k.' },
          { id: 'c', label: 'Shrink the window pointer below index 0.' },
          { id: 'd', label: 'Switch to O(n³) brute-force enumeration.' },
        ],
        validationRule: { correctOptionId: 'a' },
        hints: [
          `Consider what happens if ${name} tries to initialize a window larger than the input.`,
          'Reading arr[k - 1] when n < k causes an out-of-bounds error.',
          'An early guard returns 0 / empty / not-found safely.',
          'Guard n == 0 or window > n before indexing.',
        ],
        explanation: `${name} (${subCategory}) must guard against empty inputs or window sizes exceeding n before advancing the right pointer.`,
      };

    case 'strings':
      return {
        ...base,
        learningObjective: `Handle empty-string and pattern-length edge cases in ${name}.`,
        question: `When applying ${name} where the pattern is empty or longer than the text (m > n), what should happen?`,
        answerFormat: ANSWER_FORMATS.SINGLE_CHOICE,
        options: [
          { id: 'a', label: 'Handle m == 0 or m > n via an explicit early return without scanning past text bounds.' },
          { id: 'b', label: 'Hash negative indices in the text array.' },
          { id: 'c', label: 'Allocate an O(m²) suffix automaton regardless of m.' },
          { id: 'd', label: 'Truncate the pattern to length 1.' },
        ],
        validationRule: { correctOptionId: 'a' },
        hints: [
          `Check how ${name} handles boundary lengths m == 0 and m > n.`,
          'A pattern longer than the text can never match.',
          'Early boundary checks avoid division by zero or invalid table lookups.',
          'Use an explicit early return for m == 0 or m > n.',
        ],
        explanation: `${name} (${subCategory}) requires early boundary checks for empty strings or patterns longer than the text to keep indexing safe.`,
      };

    case 'dataStructures':
      return {
        ...base,
        learningObjective: `Handle empty-structure and single-node pointer edge cases in ${name}.`,
        question: `What is the most common implementation bug when executing ${name} on an empty structure or single-node list?`,
        answerFormat: ANSWER_FORMATS.SINGLE_CHOICE,
        options: [
          { id: 'a', label: 'Dereferencing a null head/tail pointer or failing to update both head and tail on the last element.' },
          { id: 'b', label: 'Using O(1) extra pointer variables.' },
          { id: 'c', label: 'Checking if size == 0 before popping or dequeuing.' },
          { id: 'd', label: 'Returning a boolean/sentinel when the structure is empty.' },
        ],
        validationRule: { correctOptionId: 'a' },
        hints: [
          `Trace ${name} when size == 0 and when size == 1.`,
          'Null dereferences happen when next/prev is read without checking head != null.',
          'Removing the only node must also clear tail/top references.',
          'Dereferencing null pointers or leaving stale head/tail links.',
        ],
        explanation: `${name} must guard against null head/tail pointers on empty structures and update boundary pointers cleanly on single-node transitions.`,
      };

    case 'trees':
      return {
        ...base,
        learningObjective: `Handle null-child and skewed-tree edge cases in ${name}.`,
        question: `How does ${name} behave on an empty tree (root == null) or a completely skewed tree of height n - 1?`,
        answerFormat: ANSWER_FORMATS.SINGLE_CHOICE,
        options: [
          { id: 'a', label: 'It must handle root == null as a base case, and recursion/traversal depth can reach O(n) on skewed trees.' },
          { id: 'b', label: 'Skewed trees automatically rebalance to height O(1) without rotations.' },
          { id: 'c', label: 'Null children are always treated as leaf nodes with value 0.' },
          { id: 'd', label: 'Level-order traversal requires no queue on skewed trees.' },
        ],
        validationRule: { correctOptionId: 'a' },
        hints: [
          `Consider both the null base case and the worst-case chain shape for ${name}.`,
          'Every recursive or iterative tree routine must check node == null first.',
          'A degenerate tree behaves like a linked list of length n.',
          'Handle root == null and expect O(n) depth on skewed trees.',
        ],
        explanation: `${name} requires an explicit null-node base case, and unbalanced/skewed shapes can stretch tree depth from O(log n) to O(n).`,
      };

    case 'hashing':
      return {
        ...base,
        learningObjective: `Handle collision, tombstone, and load-factor edge cases in ${name}.`,
        question: `In ${name}, what happens if the hash table approaches full capacity (load factor -> 1) or encounters deleted slots?`,
        answerFormat: ANSWER_FORMATS.SINGLE_CHOICE,
        options: [
          { id: 'a', label: 'Probe chains lengthen sharply, and deletions require tombstones/re-linking so lookups do not terminate prematurely.' },
          { id: 'b', label: 'Hash collisions become mathematically impossible once load factor > 0.75.' },
          { id: 'c', label: 'Deleted slots can be wiped to null without affecting open-addressing probe chains.' },
          { id: 'd', label: 'Worst-case lookup remains strictly O(1) even with all keys colliding in one bucket.' },
        ],
        validationRule: { correctOptionId: 'a' },
        hints: [
          `Think about how ${name} handles collisions and deletions.`,
          'Clearing an open-addressed slot to null breaks probe chains for keys inserted later.',
          'High load factor increases clustering/chain length unless resized.',
          'Probe chains lengthen and deletions need tombstones/re-linking.',
        ],
        explanation: `${name} degrades as load factor rises and requires careful deletion handling (tombstones or bucket unlinking) to preserve lookup correctness.`,
      };

    case 'graphs':
      return {
        ...base,
        learningObjective: `Handle disconnected graphs and self-loop/cycle edge cases in ${name}.`,
        question: `When running ${name} on a graph with disconnected components or cycles, what safeguard is required for correctness?`,
        answerFormat: ANSWER_FORMATS.SINGLE_CHOICE,
        options: [
          { id: 'a', label: 'Track visited/processed vertices (and iterate all V vertices if full-graph coverage is needed) to avoid infinite loops or missed components.' },
          { id: 'b', label: 'Assume vertex 0 can always reach every other vertex in the graph.' },
          { id: 'c', label: 'Omit the visited set whenever the graph is undirected.' },
          { id: 'd', label: 'Require the graph to have E = V - 1 edges.' },
        ],
        validationRule: { correctOptionId: 'a' },
        hints: [
          `What happens in ${name} if a cycle exists without a visited/settled check?`,
          'A single source cannot reach disconnected components.',
          'Tracking visited/settled state prevents revisiting vertices infinitely.',
          'Track visited state and cover all components when required.',
        ],
        explanation: `${name} relies on visited/state tracking to handle cycles safely and outer vertex loops when disconnected components must be processed.`,
      };

    case 'advanced':
    default:
      return {
        ...base,
        learningObjective: `Verify base cases and state transitions in ${name}.`,
        question: `In ${name}, what is essential when initializing base cases or handling empty/zero-capacity inputs?`,
        answerFormat: ANSWER_FORMATS.SINGLE_CHOICE,
        options: [
          { id: 'a', label: 'Initialize base/identity states before transitions so subproblems never read uninitialized values.' },
          { id: 'b', label: 'Skip base cases and rely on negative array indexing.' },
          { id: 'c', label: 'Recompute every subproblem from scratch without memoization or pruning.' },
          { id: 'd', label: 'Assume all inputs have identical optimal substructures of size 1.' },
        ],
        validationRule: { correctOptionId: 'a' },
        hints: [
          `Trace the smallest valid input for ${name}.`,
          'DP, greedy, and backtracking routines depend on well-defined base states.',
          'Uninitialized DP cells or missing base checks corrupt all dependent states.',
          'Initialize base/identity states before running transitions.',
        ],
        explanation: `${name} (${subCategory || familyKey}) depends on accurate base-case initialization so recursive or iterative transitions remain valid on boundary inputs.`,
      };
  }
}

function buildAdvancedChallenge(entry) {
  const { id, name, familyKey, timeComplexity, spaceComplexity, subCategory } = entry;
  const tc = timeComplexity || 'its standard asymptotic time';
  const sc = spaceComplexity || 'its standard auxiliary space';

  const base = {
    id: `exp-${id}-adv`,
    version: CHALLENGE_CONTRACT_VERSION,
    algorithmId: id,
    categoryKey: familyKey,
    type: CHALLENGE_TYPES.COMPLEXITY,
    difficulty: DIFFICULTIES.ADVANCED,
    sourceSystem: 'curriculum',
    tags: ['advanced', 'trade-off', 'scaling', subCategory || familyKey].filter(Boolean),
  };

  if (familyKey === 'sorting') {
    return {
      ...base,
      learningObjective: `Evaluate scaling and memory-vs-stability trade-offs for ${name}.`,
      question: `When choosing ${name} for large datasets (n >= 100,000) under strict memory or worst-case latency budgets, which engineering trade-off is most accurate?`,
      answerFormat: ANSWER_FORMATS.SINGLE_CHOICE,
      options: [
        { id: 'a', label: `Compare ${name}'s worst-case time (${tc}) and auxiliary space (${sc}) against cache locality and stability requirements.` },
        { id: 'b', label: 'All comparison sorts run in O(n) worst-case time once n > 10,000.' },
        { id: 'c', label: 'Auxiliary space O(n) is always faster than in-place O(1) regardless of cache misses.' },
        { id: 'd', label: 'Stability has zero impact when sorting multi-key records.' },
      ],
      validationRule: { correctOptionId: 'a' },
      hints: [
        `Recall ${name}'s time (${tc}) and space (${sc}) profile.`,
        'At n = 100,000, O(n²) vs O(n log n) is a ~10,000x operation gap.',
        'Stability matters for multi-pass/multi-key sorting; auxiliary space matters under tight RAM limits.',
        `Evaluate ${tc} worst-case time, ${sc} space, cache locality, and stability.`,
      ],
      explanation: `Selecting ${name} at scale requires weighing its time (${tc}), auxiliary space (${sc}), cache behavior, and stability guarantees.`,
    };
  }

  if (familyKey === 'graphs' || familyKey === 'trees' || familyKey === 'advanced') {
    return {
      ...base,
      learningObjective: `Analyze asymptotic bottleneck and memory scaling of ${name}.`,
      question: `At scale (e.g., 50,000+ nodes/states), what primarily governs the practical runtime and memory footprint of ${name}?`,
      answerFormat: ANSWER_FORMATS.SINGLE_CHOICE,
      options: [
        { id: 'a', label: `Its asymptotic time (${tc}) and auxiliary state/structure memory (${sc}), plus data-structure overhead (e.g., adjacency list vs matrix or recursion stack).` },
        { id: 'b', label: 'Only the number of characters in the function name.' },
        { id: 'c', label: 'Using an adjacency matrix always reduces memory to O(V) for sparse graphs.' },
        { id: 'd', label: 'Recursion depth never affects stack memory in large inputs.' },
      ],
      validationRule: { correctOptionId: 'a' },
      hints: [
        `Check ${name}'s time (${tc}) and space (${sc}) bounds.`,
        'An adjacency matrix uses O(V²) space even when E is small.',
        'Deep recursion or large DP tables can hit stack or memory limits at scale.',
        `Asymptotic time (${tc}), space (${sc}), and representation overhead dominate.`,
      ],
      explanation: `At large scale, ${name}'s performance is governed by its time (${tc}), space (${sc}), and representation choices (adjacency list vs matrix, iterative vs recursive stack).`,
    };
  }

  return {
    ...base,
    learningObjective: `Assess large-input scaling and optimal-choice criteria for ${name}.`,
    question: `When scaling ${name} to large inputs (n >= 100,000) in latency-sensitive code, which analysis holds true?`,
    answerFormat: ANSWER_FORMATS.SINGLE_CHOICE,
    options: [
      { id: 'a', label: `Its time (${tc}) and space (${sc}) bounds determine whether it stays sub-millisecond or becomes a bottleneck compared to linear/logarithmic alternatives.` },
      { id: 'b', label: 'O(n²) and O(n log n) perform identically for n = 100,000.' },
      { id: 'c', label: 'Preconditions on input structure can be ignored without affecting correctness.' },
      { id: 'd', label: 'Space complexity O(n) uses less memory than O(1) on large arrays.' },
    ],
    validationRule: { correctOptionId: 'a' },
    hints: [
      `Consider ${name}'s time (${tc}) and space (${sc}) growth as n grows 100x.`,
      'Quadratic growth scales by 10,000x when n grows 100x, whereas linear/log scales gently.',
      'Preconditions (like sortedness or non-negative weights) must still hold.',
      `Time (${tc}) and space (${sc}) bounds govern latency at scale.`,
    ],
    explanation: `Evaluating ${name} at n >= 100,000 depends on its asymptotic time (${tc}), auxiliary space (${sc}), and whether its input preconditions are satisfied.`,
  };
}

let cachedExpansion = null;

export function getCurriculumExpansionChallenges() {
  if (cachedExpansion) return cachedExpansion;
  const entries = getAllCurriculumEntries();
  const list = [];
  for (const entry of entries) {
    list.push(buildEdgeCaseChallenge(entry));
    list.push(buildAdvancedChallenge(entry));
  }
  cachedExpansion = list;
  return list;
}

export const CURRICULUM_EXPANSION_CHALLENGES = getCurriculumExpansionChallenges();
