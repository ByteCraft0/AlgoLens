/**
 * @file advanced.js
 * Concept quiz bank for Advanced Algorithms: Recursion, Backtracking, Greedy, DP (25 algorithms × 3 = 75 questions).
 */

import { buildThreeConceptQuestions } from './conceptQuestionBuilder.js';

function advSpec(id, name, { time, space, keyIdea, misconception, correctBool }) {
  return {
    id,
    name,
    behaviorQ: {
      obj: `Understand the paradigm and recurrence/choice in ${name}.`,
      q: `Which statement best describes ${name}?`,
      options: [
        { id: 'a', label: keyIdea },
        { id: 'b', label: 'It sorts input in O(1) using hardware bit-reversal only.' },
        { id: 'c', label: 'It always builds a red-black tree of all subsets.' },
        { id: 'd', label: 'It runs in O(log n) without inspecting input constraints.' },
      ],
      correct: 'a',
      hints: [
        `Identify whether ${name} uses recursion, backtracking, greedy choice, or DP.`,
        'Focus on how subproblems or choices are structured.',
        'Eliminate impossible O(1)/O(log n) distractors.',
        keyIdea,
      ],
      exp: `${name}: ${keyIdea}`,
    },
    complexityQ: {
      obj: `Identify time and space complexity of ${name}.`,
      q: `What are the time and auxiliary space complexities of ${name}?`,
      options: [
        { id: 'a', label: `Time ${time}, Space ${space}` },
        { id: 'b', label: 'Time O(1), Space O(1)' },
        { id: 'c', label: 'Time O(log log n), Space O(n⁴)' },
      ],
      correct: 'a',
      hints: [
        'Consider state count × transitions (DP), branching factor (backtracking), or sorting cost (greedy).',
        'Account for DP table or recursion stack depth.',
        'Compare against the O(1) distractor.',
        `Time ${time}, Space ${space}.`,
      ],
      exp: `${name}: ${time} time, ${space} space.`,
    },
    misconceptionQ: {
      obj: `Verify optimality conditions and misconceptions for ${name}.`,
      q: misconception,
      correctBool,
      hints: [
        'Consider greedy-choice validity, overlapping subproblems, or exponential blowup.',
        'Check if the statement holds for arbitrary valid inputs.',
        'Test on a small counterexample.',
        `The statement is ${correctBool ? 'True' : 'False'}.`,
      ],
      exp: `${correctBool ? 'True' : 'False'}. ${name} (${time} time, ${space} space).`,
    },
  };
}

const SPECS = [
  advSpec('fibonacci-recursion', 'Fibonacci Recursion', {
    time: 'O(2ⁿ) (naive)', space: 'O(n) stack',
    keyIdea: 'Computes F(n) = F(n - 1) + F(n - 2) with base cases F(0) = 0, F(1) = 1, recomputing overlapping subproblems.',
    misconception: 'True or False: Naive recursive Fibonacci runs in O(n) time.',
    correctBool: false,
  }),
  advSpec('tower-of-hanoi', 'Tower of Hanoi', {
    time: 'O(2ⁿ)', space: 'O(n) stack',
    keyIdea: 'Moves n - 1 disks to auxiliary peg, moves largest disk to target, then moves n - 1 disks onto target.',
    misconception: 'True or False: The minimum number of moves to solve Tower of Hanoi for n disks is 2ⁿ - 1.',
    correctBool: true,
  }),
  advSpec('recursive-subsets', 'Recursive Subsets (Power Set)', {
    time: 'O(n · 2ⁿ)', space: 'O(n) stack',
    keyIdea: 'Branches at each index i between including or excluding element i to generate all 2ⁿ subsets.',
    misconception: 'True or False: A set of n distinct elements has exactly 2ⁿ subsets.',
    correctBool: true,
  }),
  advSpec('n-queens', 'N-Queens Backtracking', {
    time: 'O(N!)', space: 'O(N) board/sets',
    keyIdea: 'Places one queen per row while pruning columns and both diagonals (r - c and r + c) via backtracking.',
    misconception: 'True or False: Backtracking prunes invalid partial placements early instead of generating all N^N board states.',
    correctBool: true,
  }),
  advSpec('sudoku-solver', 'Sudoku Solver (Backtracking)', {
    time: 'Exponential worst case', space: 'O(1) (fixed 9×9)',
    keyIdea: 'Tries digits 1..9 in empty cells that satisfy row, column, and 3×3 subgrid constraints, backtracking on dead ends.',
    misconception: 'True or False: Sudoku backtracking never needs to undo a digit placement once written.',
    correctBool: false,
  }),
  advSpec('rat-in-a-maze', 'Rat in a Maze', {
    time: 'O(4^(n²)) worst', space: 'O(n²) visited',
    keyIdea: 'Explores valid unvisited adjacent cells recursively and unmarks visited cells when backtracking.',
    misconception: 'True or False: Marking cells visited and unmarking on backtrack prevents infinite cycles while allowing alternate paths.',
    correctBool: true,
  }),
  advSpec('permutations', 'Permutations Generation', {
    time: 'O(n · n!)', space: 'O(n) stack',
    keyIdea: 'Builds all n! orderings by swapping or tracking used elements at each recursion depth.',
    misconception: 'True or False: There are n! permutations of n distinct elements.',
    correctBool: true,
  }),
  advSpec('combination-sum', 'Combination Sum', {
    time: 'Exponential in target/min', space: 'O(target/min) stack',
    keyIdea: 'Explores candidates starting from current index (allowing reuse) and prunes when remaining sum < 0.',
    misconception: 'True or False: Sorting candidates allows early pruning when candidate > remaining target.',
    correctBool: true,
  }),
  advSpec('word-search', 'Grid Word Search', {
    time: 'O(R·C·4^L)', space: 'O(L) stack',
    keyIdea: 'Starts DFS from matching first-letter cells, temporarily marking visited cells in-place and restoring on backtrack.',
    misconception: 'True or False: Word Search allows reusing the same grid cell twice within a single word path.',
    correctBool: false,
  }),
  advSpec('activity-selection', 'Activity Selection (Greedy)', {
    time: 'O(n log n) sort + O(n)', space: 'O(1) aux',
    keyIdea: 'Sorts activities by earliest finish time and greedily picks each next activity with start >= lastEnd.',
    misconception: 'True or False: Sorting by earliest start time always yields the maximum number of non-overlapping activities.',
    correctBool: false,
  }),
  advSpec('fractional-knapsack', 'Fractional Knapsack (Greedy)', {
    time: 'O(n log n)', space: 'O(1) aux',
    keyIdea: 'Sorts items by value/weight ratio descending and takes whole items until taking a fraction of the next item fills capacity.',
    misconception: 'True or False: Greedy by value/weight ratio is optimal for 0/1 Knapsack where items cannot be split.',
    correctBool: false,
  }),
  advSpec('job-sequencing', 'Job Sequencing with Deadlines', {
    time: 'O(n log n + n·D)', space: 'O(D)',
    keyIdea: 'Sorts jobs by profit descending and assigns each job to the latest available time slot <= its deadline.',
    misconception: 'True or False: Scheduling a job as late as possible before its deadline leaves earlier slots open for tighter deadlines.',
    correctBool: true,
  }),
  advSpec('huffman-coding', 'Huffman Coding', {
    time: 'O(n log n)', space: 'O(n)',
    keyIdea: 'Repeatedly merges the two lowest-frequency nodes using a min-heap to build an optimal prefix-free binary tree.',
    misconception: 'True or False: Huffman codes are prefix-free, meaning no codeword is a prefix of another codeword.',
    correctBool: true,
  }),
  advSpec('jump-game', 'Jump Game (Greedy Reachability)', {
    time: 'O(n)', space: 'O(1)',
    keyIdea: 'Tracks the farthest reachable index maxReach = max(maxReach, i + nums[i]) while scanning left to right.',
    misconception: 'True or False: If at any index i we have i > maxReach, the end of the array is unreachable.',
    correctBool: true,
  }),
  advSpec('minimum-platforms', 'Minimum Railway Platforms', {
    time: 'O(n log n)', space: 'O(1) aux',
    keyIdea: 'Sorts arrival and departure times independently and sweeps with two pointers to find peak simultaneous occupancy.',
    misconception: 'True or False: Minimum platforms equals the maximum number of overlapping train intervals at any instant.',
    correctBool: true,
  }),
  advSpec('fibonacci-dp', 'Fibonacci (Dynamic Programming)', {
    time: 'O(n)', space: 'O(1) rolling / O(n) table',
    keyIdea: 'Stores or rolls over the previous two Fibonacci values to eliminate redundant recursive calls.',
    misconception: 'True or False: Bottom-up Fibonacci DP can be space-optimized to O(1) using two variables.',
    correctBool: true,
  }),
  advSpec('zero-one-knapsack', '0/1 Knapsack (Dynamic Programming)', {
    time: 'O(n · W)', space: 'O(W) 1D / O(n·W) 2D',
    keyIdea: 'Decides for each item whether to include it or exclude it: dp[w] = max(dp[w], val[i] + dp[w - wt[i]]).',
    misconception: 'True or False: When space-optimizing 0/1 Knapsack to a 1D array dp[0..W], capacity w must be iterated backward from W down to wt[i].',
    correctBool: true,
  }),
  advSpec('longest-common-subsequence', 'Longest Common Subsequence (LCS)', {
    time: 'O(m · n)', space: 'O(m · n) / O(min(m,n))',
    keyIdea: 'If a[i-1] == b[j-1], dp[i][j] = 1 + dp[i-1][j-1]; otherwise max(dp[i-1][j], dp[i][j-1]).',
    misconception: 'True or False: A subsequence must consist of contiguous characters in the original strings.',
    correctBool: false,
  }),
  advSpec('longest-increasing-subsequence', 'Longest Increasing Subsequence (LIS)', {
    time: 'O(n²) DP / O(n log n) patience', space: 'O(n)',
    keyIdea: 'Computes longest strictly increasing subsequence ending at each index (or maintains smallest tail per length via binary search).',
    misconception: 'True or False: LIS can be solved in O(n log n) time using binary search on a tails array.',
    correctBool: true,
  }),
  advSpec('edit-distance', 'Edit Distance (Levenshtein)', {
    time: 'O(m · n)', space: 'O(m · n)',
    keyIdea: 'Computes minimum insertions, deletions, and substitutions to transform prefix a[0..i) into b[0..j).',
    misconception: 'True or False: When characters match (a[i-1] == b[j-1]), no edit operation is needed at that step.',
    correctBool: true,
  }),
  advSpec('coin-change-minimum', 'Coin Change (Minimum Coins)', {
    time: 'O(amount · m)', space: 'O(amount)',
    keyIdea: 'Minimizes dp[a] = min(dp[a], 1 + dp[a - coin]) over all coin denominations <= a.',
    misconception: 'True or False: Greedily picking the largest coin <= remaining amount always gives the minimum coin count for every coin system.',
    correctBool: false,
  }),
  advSpec('coin-change-count', 'Coin Change (Count Combinations)', {
    time: 'O(amount · m)', space: 'O(amount)',
    keyIdea: 'Iterates coins in the outer loop and amounts in the inner loop so combinations (order-independent) are counted without permutations.',
    misconception: 'True or False: Putting amounts in the outer loop and coins in the inner loop counts ordered permutations rather than unique combinations.',
    correctBool: true,
  }),
  advSpec('matrix-chain-multiplication', 'Matrix Chain Multiplication', {
    time: 'O(n³)', space: 'O(n²)',
    keyIdea: 'Interval DP tries every split k in [i, j-1] to minimize scalar multiplications for multiplying matrices A_i..A_j.',
    misconception: 'True or False: Matrix multiplication is associative, so parenthesization changes the scalar operation count without changing the final matrix.',
    correctBool: true,
  }),
  advSpec('rod-cutting', 'Rod Cutting', {
    time: 'O(n²)', space: 'O(n)',
    keyIdea: 'Maximizes revenue dp[len] = max_{1 <= cut <= len}(price[cut] + dp[len - cut]).',
    misconception: 'True or False: Rod Cutting is structurally an unbounded knapsack problem where rod length is capacity.',
    correctBool: true,
  }),
  advSpec('subset-sum', 'Subset Sum', {
    time: 'O(n · target)', space: 'O(target)',
    keyIdea: 'Determines whether any subset sums to target using boolean DP dp[s] |= dp[s - num] iterated downward.',
    misconception: 'True or False: Subset Sum is solvable in polynomial time in n alone regardless of target magnitude.',
    correctBool: false,
  }),
];

export const ADVANCED_CONCEPT_QUESTIONS = SPECS.flatMap((s) => buildThreeConceptQuestions('advanced', s));
