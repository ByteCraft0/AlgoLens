/**
 * @file slidingWindow.js
 * Concept quiz bank for Sliding Window (15 algorithms × 3 = 45 questions).
 */

import { buildThreeConceptQuestions } from './conceptQuestionBuilder.js';

function swSpec(id, name, { time, space, windowType, keyIdea, misconception, correctBool }) {
  return {
    id,
    name,
    behaviorQ: {
      obj: `Understand the window invariant of ${name}.`,
      q: `How does ${name} maintain its ${windowType} window invariant?`,
      options: [
        { id: 'a', label: keyIdea },
        { id: 'b', label: 'It recomputes the entire subarray from index 0 at every right step.' },
        { id: 'c', label: 'It sorts the window contents on every step.' },
        { id: 'd', label: 'It uses Floyd-Warshall all-pairs relaxation.' },
      ],
      correct: 'a',
      hints: [
        `${name} uses a ${windowType} window.`,
        'Incremental updates add the incoming right element and remove outgoing left elements.',
        'Rule out O(n²) brute-force recomputation.',
        keyIdea,
      ],
      exp: `${name}: ${keyIdea}`,
    },
    complexityQ: {
      obj: `Analyze amortized time and auxiliary space of ${name}.`,
      q: `What are the time and auxiliary space complexities of ${name}?`,
      options: [
        { id: 'a', label: `Time ${time}, Auxiliary space ${space}` },
        { id: 'b', label: 'Time O(n³), Auxiliary space O(n²)' },
        { id: 'c', label: 'Time O(log n), Auxiliary space O(n!)' },
      ],
      correct: 'a',
      hints: [
        'Each element enters and leaves the window at most once.',
        'Consider auxiliary frequency maps or monotonic deques if used.',
        'Total pointer advances are bounded by 2n.',
        `Time ${time}, Auxiliary space ${space}.`,
      ],
      exp: `${name} runs in ${time} time and ${space} auxiliary space.`,
    },
    misconceptionQ: {
      obj: `Identify preconditions and edge cases of ${name}.`,
      q: misconception,
      correctBool,
      hints: [
        'Check whether negative numbers or non-monotonic constraints break window shrinking.',
        'Think about fixed vs variable window guarantees.',
        'Evaluate the statement on a counterexample.',
        `The statement is ${correctBool ? 'True' : 'False'}.`,
      ],
      exp: `${correctBool ? 'True' : 'False'}. ${name} (${time} time, ${space} space).`,
    },
  };
}

const SPECS = [
  swSpec('maximum-sum-subarray-k', 'Maximum Sum Subarray of Size K', {
    time: 'O(n)', space: 'O(1)', windowType: 'fixed-size',
    keyIdea: 'Adds arr[r] and subtracts arr[r - k] once the window reaches size k.',
    misconception: 'True or False: Fixed-size Maximum Sum Subarray of Size K works even when the array contains negative numbers.',
    correctBool: true,
  }),
  swSpec('maximum-average-subarray', 'Maximum Average Subarray of Size K', {
    time: 'O(n)', space: 'O(1)', windowType: 'fixed-size',
    keyIdea: 'Tracks the maximum sum over all contiguous windows of fixed length k, then divides by k once.',
    misconception: 'True or False: For fixed k, maximizing the sum is equivalent to maximizing the average.',
    correctBool: true,
  }),
  swSpec('first-negative-in-window', 'First Negative in Every Window', {
    time: 'O(n)', space: 'O(k)', windowType: 'fixed-size',
    keyIdea: 'Maintains a queue of indices of negative numbers inside the current window, popping expired indices < r - k + 1.',
    misconception: 'True or False: Each negative index is enqueued and dequeued at most once, keeping total time O(n).',
    correctBool: true,
  }),
  swSpec('count-distinct-in-window', 'Count Distinct Elements in Window', {
    time: 'O(n)', space: 'O(k)', windowType: 'fixed-size',
    keyIdea: 'Maintains a frequency map of elements in the window, deleting keys whose count drops to 0.',
    misconception: 'True or False: You can decrement a frequency count without removing zero-count entries and still use map.size as distinct count.',
    correctBool: false,
  }),
  swSpec('sliding-window-maximum', 'Sliding Window Maximum', {
    time: 'O(n)', space: 'O(k)', windowType: 'fixed-size',
    keyIdea: 'Maintains a monotonically decreasing deque of indices, popping smaller tail elements and expired front indices.',
    misconception: 'True or False: Sliding Window Maximum with a monotonic deque runs in O(n) amortized time rather than O(n log k).',
    correctBool: true,
  }),
  swSpec('sliding-window-minimum', 'Sliding Window Minimum', {
    time: 'O(n)', space: 'O(k)', windowType: 'fixed-size',
    keyIdea: 'Maintains a monotonically increasing deque of indices so the front always holds the minimum in [r - k + 1, r].',
    misconception: 'True or False: The monotonic deque stores values only, never needing indices to detect window expiration.',
    correctBool: false,
  }),
  swSpec('minimum-size-subarray-sum', 'Minimum Size Subarray Sum', {
    time: 'O(n)', space: 'O(1)', windowType: 'variable-size',
    keyIdea: 'Expands r to reach sum >= target, then shrinks l with a while-loop to minimize window length.',
    misconception: 'True or False: Standard positive-only Minimum Size Subarray Sum sliding window works unchanged when negative numbers are allowed.',
    correctBool: false,
  }),
  swSpec('maximum-consecutive-ones-iii', 'Max Consecutive Ones III', {
    time: 'O(n)', space: 'O(1)', windowType: 'variable-size',
    keyIdea: 'Counts zeros inside [l..r] and shrinks l while zeroCount > k.',
    misconception: 'True or False: Allowing at most k flips of 0 to 1 is equivalent to finding the longest subarray with at most k zeros.',
    correctBool: true,
  }),
  swSpec('fruit-into-baskets', 'Fruit Into Baskets (At Most 2 Distinct)', {
    time: 'O(n)', space: 'O(1) (at most 3 keys)', windowType: 'variable-size',
    keyIdea: 'Tracks fruit type frequencies in [l..r] and shrinks l while distinct types exceed 2.',
    misconception: 'True or False: Fruit Into Baskets is equivalent to Longest Subarray with At Most 2 Distinct Elements.',
    correctBool: true,
  }),
  swSpec('longest-substring-without-repeating', 'Longest Substring Without Repeating Characters', {
    time: 'O(n)', space: 'O(min(n, Σ))', windowType: 'variable-size',
    keyIdea: 'Advances l to max(l, lastSeen[c] + 1) whenever character c was seen inside the active window.',
    misconception: 'True or False: Updating l = lastSeen[c] + 1 without max(l, ...) can wrongly move l backward.',
    correctBool: true,
  }),
  swSpec('longest-substring-k-distinct', 'Longest Substring with At Most K Distinct', {
    time: 'O(n)', space: 'O(k)', windowType: 'variable-size',
    keyIdea: 'Expands r updating character frequencies and shrinks l whenever distinct count exceeds k.',
    misconception: 'True or False: If k = 0, the longest substring with at most 0 distinct characters has length 0.',
    correctBool: true,
  }),
  swSpec('minimum-window-substring', 'Minimum Window Substring', {
    time: 'O(|s| + |t|)', space: 'O(|t|)', windowType: 'variable-size',
    keyIdea: 'Expands r until all required character counts of t are satisfied, then shrinks l to minimize length while staying valid.',
    misconception: 'True or False: Minimum Window Substring requires characters of t to appear in the exact same order inside s.',
    correctBool: false,
  }),
  swSpec('longest-repeating-character-replacement', 'Longest Repeating Character Replacement', {
    time: 'O(n)', space: 'O(Σ)', windowType: 'variable-size',
    keyIdea: 'A window of length len is valid when len - maxFreq <= k, where maxFreq is the highest single-char count.',
    misconception: 'True or False: You must recompute maxFreq across all 26 letters on every shrink step to keep O(n) correctness.',
    correctBool: false,
  }),
  swSpec('permutation-in-string', 'Permutation in String', {
    time: 'O(n)', space: 'O(Σ)', windowType: 'fixed-size',
    keyIdea: 'Slides a window of length |s1| over s2 comparing character frequency counts.',
    misconception: 'True or False: Two strings are permutations of each other if and only if they have identical character frequency histograms.',
    correctBool: true,
  }),
  swSpec('find-all-anagrams', 'Find All Anagrams in a String', {
    time: 'O(n)', space: 'O(Σ)', windowType: 'fixed-size',
    keyIdea: 'Slides a window of length |p| across s and records every start index where window frequencies match p.',
    misconception: 'True or False: Comparing frequency arrays of fixed alphabet size Σ (e.g. 26) takes O(1) time per step.',
    correctBool: true,
  }),
];

export const SLIDING_WINDOW_CONCEPT_QUESTIONS = SPECS.flatMap((s) => buildThreeConceptQuestions('slidingWindow', s));
