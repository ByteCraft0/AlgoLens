/**
 * @file strings.js
 * Concept quiz bank for Strings (15 algorithms × 3 = 45 questions).
 */

import { buildThreeConceptQuestions } from './conceptQuestionBuilder.js';

function strSpec(id, name, { time, space, keyIdea, misconception, correctBool }) {
  return {
    id,
    name,
    behaviorQ: {
      obj: `Understand how ${name} processes characters or patterns.`,
      q: `Which statement best describes the core mechanism of ${name}?`,
      options: [
        { id: 'a', label: keyIdea },
        { id: 'b', label: 'It sorts all characters of the text alphabetically before matching.' },
        { id: 'c', label: 'It uses Dijkstra shortest-path relaxation on character codes.' },
        { id: 'd', label: 'It always runs in O(1) time independent of pattern length.' },
      ],
      correct: 'a',
      hints: [
        `Think about how ${name} avoids or handles character mismatches.`,
        'Rule out unrelated graph or sorting mechanisms.',
        `Focus on the preprocessing or scanning step of ${name}.`,
        keyIdea,
      ],
      exp: `${name}: ${keyIdea}`,
    },
    complexityQ: {
      obj: `Identify time and auxiliary space complexity of ${name}.`,
      q: `What are the time and auxiliary space complexities of ${name}?`,
      options: [
        { id: 'a', label: `Time ${time}, Auxiliary space ${space}` },
        { id: 'b', label: 'Time O(2ⁿ), Auxiliary space O(n³)' },
        { id: 'c', label: 'Time O(1), Auxiliary space O(n²)' },
      ],
      correct: 'a',
      hints: [
        'Account for both preprocessing (if any) and scanning.',
        'Check extra table size (LPS, Z-array, bad-char table, or DP).',
        'Compare against the O(2ⁿ) and O(1) distractors.',
        `Time ${time}, Auxiliary space ${space}.`,
      ],
      exp: `${name} runs in ${time} time and ${space} auxiliary space.`,
    },
    misconceptionQ: {
      obj: `Verify edge cases and properties of ${name}.`,
      q: misconception,
      correctBool,
      hints: [
        'Consider worst-case inputs, hash collisions, or alphabet size.',
        'Check whether the statement holds in all valid cases.',
        'Test on a small repetitive string like "aaaa".',
        `The statement is ${correctBool ? 'True' : 'False'}.`,
      ],
      exp: `${correctBool ? 'True' : 'False'}. ${name} (${time} time, ${space} space).`,
    },
  };
}

const SPECS = [
  strSpec('naive-pattern-matching', 'Naive Pattern Matching', {
    time: 'O(n · m)', space: 'O(1)',
    keyIdea: 'Checks pattern alignment at every text index i from 0 to n - m, comparing characters left to right.',
    misconception: 'True or False: Naive Pattern Matching runs in O(n + m) worst-case time on repetitive text like "aaaa...a" and pattern "aaab".',
    correctBool: false,
  }),
  strSpec('knuth-morris-pratt', 'Knuth-Morris-Pratt (KMP)', {
    time: 'O(n + m)', space: 'O(m)',
    keyIdea: 'Precomputes the longest proper prefix-suffix (LPS / π) table so text index i never moves backward on mismatch.',
    misconception: 'True or False: KMP never re-examines previously matched text characters backward, guaranteeing O(n + m) worst-case time.',
    correctBool: true,
  }),
  strSpec('rabin-karp', 'Rabin-Karp', {
    time: 'O(n + m) avg, O(n · m) worst', space: 'O(1) / O(k) matches',
    keyIdea: 'Computes a rolling hash over length-m windows and verifies exact character equality only when hashes match.',
    misconception: 'True or False: When rolling hashes match in Rabin-Karp, you can skip character-by-character verification because hash collisions are impossible.',
    correctBool: false,
  }),
  strSpec('z-algorithm', 'Z-Algorithm', {
    time: 'O(n + m)', space: 'O(n + m)',
    keyIdea: 'Builds the Z-array on "pattern + $ + text" using a maintained [L, R] Z-box to reuse prior prefix matches.',
    misconception: 'True or False: Any index in the Z-array of "P$T" where Z[i] == |P| marks an exact occurrence of P in T.',
    correctBool: true,
  }),
  strSpec('boyer-moore', 'Boyer-Moore', {
    time: 'O(n / m) best, O(n · m) worst', space: 'O(Σ + m)',
    keyIdea: 'Matches pattern right-to-left and shifts forward using the Bad Character and Good Suffix heuristics.',
    misconception: 'True or False: Boyer-Moore compares pattern characters from right to left at each alignment.',
    correctBool: true,
  }),
  strSpec('horspool', 'Boyer-Moore-Horspool', {
    time: 'O(n · m) worst, sublinear avg', space: 'O(Σ)',
    keyIdea: 'Simplifies Boyer-Moore by shifting based solely on the text character aligned with the last character of the pattern.',
    misconception: 'True or False: Horspool requires the Good Suffix table in addition to the Bad Character shift table.',
    correctBool: false,
  }),
  strSpec('finite-automaton-pattern-matching', 'Finite Automaton Pattern Matching', {
    time: 'O(n + m·Σ)', space: 'O(m·Σ)',
    keyIdea: 'Constructs a DFA transition table δ(state, char) for the pattern and scans the text in strictly one pass of n transitions.',
    misconception: 'True or False: Once the DFA transition table is built, text scanning takes exactly n state transitions regardless of mismatches.',
    correctBool: true,
  }),
  strSpec('manachers-algorithm', "Manacher's Algorithm", {
    time: 'O(n)', space: 'O(n)',
    keyIdea: 'Transforms the string with sentinels (e.g. #) to unify odd/even palindromes and mirrors radii around center C within [C-R, C+R].',
    misconception: "True or False: Manacher's Algorithm finds the longest palindromic substring in O(n) linear time.",
    correctBool: true,
  }),
  strSpec('longest-common-prefix', 'Longest Common Prefix', {
    time: 'O(S) total chars', space: 'O(1) aux',
    keyIdea: 'Scans character positions vertically (or compares sorted min/max strings) until a mismatch or string end is reached.',
    misconception: 'True or False: After sorting an array of strings lexicographically, the LCP of the entire array equals the LCP of the first and last strings.',
    correctBool: true,
  }),
  strSpec('longest-palindromic-substring', 'Longest Palindromic Substring (Expand Around Center)', {
    time: 'O(n²)', space: 'O(1)',
    keyIdea: 'Expands outward from each of the 2n - 1 possible odd and even centers while left and right characters match.',
    misconception: 'True or False: A string of length n has only n possible palindrome centers (odd lengths only).',
    correctBool: false,
  }),
  strSpec('string-rotation', 'String Rotation Check', {
    time: 'O(n)', space: 'O(n)',
    keyIdea: 'Checks whether |s1| == |s2| and s2 is a substring of s1 + s1 using linear pattern matching.',
    misconception: 'True or False: Checking if s2 is a substring of s1 + s1 without checking |s1| == |s2| is sufficient.',
    correctBool: false,
  }),
  strSpec('string-periodicity', 'String Periodicity (KMP Prefix Function)', {
    time: 'O(n)', space: 'O(n)',
    keyIdea: 'Uses the KMP prefix function p = n - lps[n - 1]; the string is periodic if p < n and n % p == 0.',
    misconception: 'True or False: If n is divisible by n - lps[n - 1] and lps[n - 1] > 0, the smallest period has length n - lps[n - 1].',
    correctBool: true,
  }),
  strSpec('run-length-encoding', 'Run-Length Encoding (RLE)', {
    time: 'O(n)', space: 'O(n) output',
    keyIdea: 'Compresses consecutive identical characters into (character, run-length) pairs in a single linear pass.',
    misconception: 'True or False: Run-Length Encoding always shrinks the length of every input string.',
    correctBool: false,
  }),
  strSpec('string-anagram-checking', 'String Anagram Checking', {
    time: 'O(n)', space: 'O(Σ)',
    keyIdea: 'Verifies equal lengths and compares character frequency histograms across both strings.',
    misconception: 'True or False: Frequency counting checks anagrams in O(n) time without sorting.',
    correctBool: true,
  }),
  strSpec('isomorphic-strings', 'Isomorphic Strings', {
    time: 'O(n)', space: 'O(Σ)',
    keyIdea: 'Maintains two directional maps (s → t and t → s) to enforce a strict one-to-one bijection between characters.',
    misconception: 'True or False: A single map from s → t alone is enough to verify strings are isomorphic.',
    correctBool: false,
  }),
];

export const STRINGS_CONCEPT_QUESTIONS = SPECS.flatMap((s) => buildThreeConceptQuestions('strings', s));
