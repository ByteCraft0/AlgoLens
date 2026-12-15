/**
 * @file predictionEngine.js
 * Predict-the-Next-Step engine using genuine execution frames.
 * Never creates a competing playback engine or leaks future-frame answers.
 */

import {
  ANSWER_FORMATS,
  CHALLENGE_CONTRACT_VERSION,
  CHALLENGE_TYPES,
  DIFFICULTIES,
  deterministicShuffle,
} from './challengeContract.js';

/**
 * 28 curriculum algorithms with verified trace-frame semantics for step prediction.
 * Algorithms outside this registry are explicitly marked unsupported rather than guessed.
 */
export const PREDICTION_SUPPORTED_ALGORITHMS = Object.freeze({
  // Sorting (6)
  'bubble-sort': { categoryKey: 'sorting', mode: 'swap-or-compare', label: 'Bubble Sort' },
  'selection-sort': { categoryKey: 'sorting', mode: 'swap-or-compare', label: 'Selection Sort' },
  'insertion-sort': { categoryKey: 'sorting', mode: 'swap-or-compare', label: 'Insertion Sort' },
  'merge-sort': { categoryKey: 'sorting', mode: 'recursion-or-write', label: 'Merge Sort' },
  'quick-sort-lomuto': { categoryKey: 'sorting', mode: 'swap-or-compare', label: 'Quick Sort (Lomuto)' },
  'quick-sort-hoare': { categoryKey: 'sorting', mode: 'swap-or-compare', label: 'Quick Sort (Hoare)' },

  // Searching (4)
  'linear-search': { categoryKey: 'searching', mode: 'search-step', label: 'Linear Search' },
  'binary-search-iterative': { categoryKey: 'searching', mode: 'search-interval', label: 'Iterative Binary Search' },
  'binary-search-recursive': { categoryKey: 'searching', mode: 'search-interval', label: 'Recursive Binary Search' },
  'jump-search': { categoryKey: 'searching', mode: 'search-step', label: 'Jump Search' },

  // Two Pointers (4)
  'pair-with-target-sum': { categoryKey: 'twoPointers', mode: 'pointer-move', label: 'Pair with Target Sum' },
  'remove-duplicates-sorted-array': { categoryKey: 'twoPointers', mode: 'pointer-move', label: 'Remove Duplicates' },
  'dutch-national-flag': { categoryKey: 'twoPointers', mode: 'swap-or-compare', label: 'Dutch National Flag' },
  'container-with-most-water': { categoryKey: 'twoPointers', mode: 'pointer-move', label: 'Container With Most Water' },

  // Sliding Window (3)
  'maximum-sum-subarray-k': { categoryKey: 'slidingWindow', mode: 'window-step', label: 'Max Sum Subarray of Size K' },
  'longest-substring-without-repeating': { categoryKey: 'slidingWindow', mode: 'window-step', label: 'Longest Substring Without Repeating' },
  'minimum-size-subarray-sum': { categoryKey: 'slidingWindow', mode: 'window-step', label: 'Minimum Size Subarray Sum' },

  // Data Structures (4)
  'array-stack': { categoryKey: 'dataStructures', mode: 'stack-queue', label: 'Array-Based Stack' },
  'circular-queue': { categoryKey: 'dataStructures', mode: 'stack-queue', label: 'Circular Queue' },
  'singly-linked-list-traversal': { categoryKey: 'dataStructures', mode: 'node-visit', label: 'Singly Linked List Traversal' },
  'floyd-cycle-detection': { categoryKey: 'dataStructures', mode: 'pointer-move', label: 'Floyd Cycle Detection' },

  // Trees (3)
  'bst-searching': { categoryKey: 'trees', mode: 'node-visit', label: 'BST Searching' },
  'bst-insertion': { categoryKey: 'trees', mode: 'node-visit', label: 'BST Insertion' },
  'binary-tree-level-order': { categoryKey: 'trees', mode: 'node-visit', label: 'Tree Level-Order BFS' },

  // Graphs (4)
  'graph-bfs': { categoryKey: 'graphs', mode: 'graph-visit', label: 'Breadth-First Search (BFS)' },
  'graph-dfs': { categoryKey: 'graphs', mode: 'graph-visit', label: 'Depth-First Search (DFS)' },
  dijkstra: { categoryKey: 'graphs', mode: 'graph-relax', label: "Dijkstra's Shortest Path" },
  'bellman-ford': { categoryKey: 'graphs', mode: 'graph-relax', label: 'Bellman-Ford' },
});

export function isPredictionSupported(algorithmId) {
  return typeof algorithmId === 'string' &&
    Object.hasOwn(PREDICTION_SUPPORTED_ALGORITHMS, algorithmId);
}

export function getPredictionCapability(algorithmId) {
  const meta = isPredictionSupported(algorithmId)
    ? PREDICTION_SUPPORTED_ALGORITHMS[algorithmId]
    : null;
  if (!meta) {
    return {
      supported: false,
      algorithmId,
      reason: 'Trace frame semantics for this algorithm are not registered for step prediction.',
    };
  }
  return {
    supported: true,
    algorithmId,
    ...meta,
  };
}

export function getSupportedPredictionAlgorithmIds() {
  return Object.keys(PREDICTION_SUPPORTED_ALGORITHMS);
}

const ANIMATION_ONLY_OPS = new Set(['idle', 'noop', 'frame-pause', 'visual-only']);

function extractArrayState(frame) {
  if (!frame || typeof frame !== 'object') return null;
  if (Array.isArray(frame.array)) return frame.array;
  if (Array.isArray(frame.items)) return frame.items;
  if (Array.isArray(frame.values)) return frame.values;
  if (Array.isArray(frame.state)) return frame.state;
  return null;
}

function readOperationType(frame) {
  const raw =
    frame?.opType ||
    frame?.operationType ||
    frame?.operation ||
    frame?.type;

  return typeof raw === 'string'
    ? raw.trim().toLowerCase()
    : '';
}

function readHighlightedIndices(frame) {
  for (const key of [
    'indices',
    'comparing',
    'comparisonIds',
    'activeIndices',
    'activeIds',
    'swapping',
    'modifiedIds',
  ]) {
    if (Array.isArray(frame?.[key])) {
      const valid = frame[key].filter(Number.isInteger);
      if (valid.length > 0) {
        return [...new Set(valid)];
      }
    }
  }
  return [];
}

function describeIndices(indices) {
  if (!Array.isArray(indices) || indices.length === 0) return 'none';
  return indices.join(', ');
}

/**
 * Build a prediction challenge from real execution frames at `currentStepIndex`.
 * Inspects `frames[currentStepIndex]` and `frames[currentStepIndex + 1]`.
 */
export function buildPredictionFromExecutionFrames({
  algorithmId,
  categoryKey,
  frames = [],
  currentStepIndex = 0,
  seed = 'live-step',
} = {}) {
  const cap = getPredictionCapability(algorithmId);
  if (!cap.supported) {
    return { supported: false, reason: cap.reason, challenge: null };
  }
  if (
    !Array.isArray(frames) ||
    !Number.isInteger(currentStepIndex) ||
    currentStepIndex < 0 ||
    currentStepIndex >= frames.length - 1
  ) {
    return {
      supported: false,
      reason: 'Advance or reset to a step before the final frame to predict the next operation.',
      challenge: null,
    };
  }

  const current = frames[currentStepIndex];
  const next = frames[currentStepIndex + 1];
  if (
    !current || typeof current !== 'object' || Array.isArray(current) ||
    !next || typeof next !== 'object' || Array.isArray(next)
  ) {
    return { supported: false, reason: 'Missing execution frame data.', challenge: null };
  }

  const nextOp = readOperationType(next);
  if (!nextOp || ANIMATION_ONLY_OPS.has(nextOp)) {
    return {
      supported: false,
      reason: 'Next frame is decorative or lacks genuine operation semantics.',
      challenge: null,
    };
  }

  const id = `pred-${algorithmId}-step-${currentStepIndex}`;
  const resolvedCategory = categoryKey || cap.categoryKey;

  // 1. Swap vs No-Swap prediction on comparison/sorting/partition steps
  if (cap.mode === 'swap-or-compare') {
    const arr = extractArrayState(current);
    const isSwap = nextOp === 'swap' || nextOp === 'exchange' || nextOp === 'shift';
    const currentIdx = readHighlightedIndices(current);
    const nextIdx = readHighlightedIndices(next);
    const activeIdx = nextIdx.length ? nextIdx : currentIdx;

    const previewVals =
      arr &&
      currentIdx.length >= 2 &&
      currentIdx.slice(0, 2).every(
        index => index >= 0 && index < arr.length
      ) &&
      arr[currentIdx[0]] !== undefined &&
      arr[currentIdx[1]] !== undefined
        ? ` (elements ${arr[currentIdx[0]]} and ${arr[currentIdx[1]]} at indices ${currentIdx[0]}, ${currentIdx[1]})`
        : '';

    return {
      supported: true,
      challenge: {
        id,
        version: CHALLENGE_CONTRACT_VERSION,
        algorithmId,
        categoryKey: resolvedCategory,
        type: CHALLENGE_TYPES.PREDICTION,
        difficulty: DIFFICULTIES.BEGINNER,
        learningObjective: `Predict whether ${cap.label} mutates array positions on the upcoming step.`,
        question: `At step ${currentStepIndex + 1}, will the very next operation mutate/swap elements${previewVals}?`,
        answerFormat: ANSWER_FORMATS.TRUE_FALSE,
        validationRule: { correctBoolean: isSwap },
        hints: [
          'Observe the currently highlighted indices and the algorithm invariant.',
          `${cap.label} only swaps or shifts when its ordering condition is violated.`,
          `Next recorded operation type is an array ${isSwap ? 'mutation/swap' : 'non-mutating inspection/comparison'}.`,
          isSwap
            ? `Yes — the next step performs "${nextOp}" on indices ${describeIndices(activeIdx)}.`
            : `No — the next step performs "${nextOp}" without swapping elements.`,
        ],
        explanation: `The next execution frame performs "${nextOp}"${activeIdx.length ? ` at indices [${describeIndices(activeIdx)}]` : ''}. ${next.explanation || ''}`.trim(),
        sourceSystem: 'curriculum',
      },
    };
  }

  // 2. Search interval / binary search prediction
  if (cap.mode === 'search-interval') {
    const curLow = current.low ?? current.left ?? current.l ?? null;
    const curHigh = current.high ?? current.right ?? current.r ?? null;
    const nextLow = next.low ?? next.left ?? next.l ?? curLow;
    const nextHigh = next.high ?? next.right ?? next.r ?? curHigh;

    let outcomeId = 'stay';
    if (nextOp === 'found' || nextOp === 'match') outcomeId = 'found';
    else if (curLow !== null && nextLow !== null && nextLow > curLow) outcomeId = 'move-left-bound';
    else if (curHigh !== null && nextHigh !== null && nextHigh < curHigh) outcomeId = 'move-right-bound';

    const options = [
      { id: 'move-left-bound', label: 'Discard left half (low increases)' },
      { id: 'move-right-bound', label: 'Discard right half (high decreases)' },
      { id: 'found', label: 'Target found at midpoint' },
      { id: 'stay', label: 'Inspect/compare without shrinking bounds yet' },
    ];

    return {
      supported: true,
      challenge: {
        id,
        version: CHALLENGE_CONTRACT_VERSION,
        algorithmId,
        categoryKey: resolvedCategory,
        type: CHALLENGE_TYPES.PREDICTION,
        difficulty: DIFFICULTIES.INTERMEDIATE,
        learningObjective: 'Predict how the search interval updates after comparing the midpoint.',
        question: `From step ${currentStepIndex + 1} (low=${curLow ?? '?'}, high=${curHigh ?? '?'}), how does ${cap.label} update on the next step?`,
        answerFormat: ANSWER_FORMATS.SINGLE_CHOICE,
        options,
        validationRule: { correctOptionId: outcomeId },
        hints: [
          'Compare the midpoint value against the target value.',
          'In a sorted interval, if mid < target the target can only be to the right; if mid > target it can only be to the left.',
          `Check whether the next frame narrows low, narrows high, or matches the target.`,
          `The next step resolves to "${options.find((o) => o.id === outcomeId)?.label}".`,
        ],
        explanation: `Next frame operation "${nextOp}" yields low=${nextLow ?? '?'}, high=${nextHigh ?? '?'}. ${next.explanation || ''}`.trim(),
        sourceSystem: 'curriculum',
      },
    };
  }

  // 3. Graph relaxation / visit prediction
  if (cap.mode === 'graph-relax' || cap.mode === 'graph-visit' || cap.mode === 'node-visit') {
    const activeNode = next.currentNode ?? next.node ?? next.activeNode ?? (Array.isArray(next.visited) ? next.visited[next.visited.length - 1] : null);
    const isRelax = nextOp.includes('relax') || nextOp.includes('update');

    if (cap.mode === 'graph-relax' && (nextOp.includes('relax') || nextOp.includes('edge') || nextOp.includes('compare'))) {
      return {
        supported: true,
        challenge: {
          id,
          version: CHALLENGE_CONTRACT_VERSION,
          algorithmId,
          categoryKey: resolvedCategory,
          type: CHALLENGE_TYPES.PREDICTION,
          difficulty: DIFFICULTIES.INTERMEDIATE,
          learningObjective: 'Predict whether edge relaxation improves the tentative shortest distance.',
          question: `At step ${currentStepIndex + 1}, will the next step relax/update a vertex distance?`,
          answerFormat: ANSWER_FORMATS.TRUE_FALSE,
          validationRule: { correctBoolean: isRelax },
          hints: [
            'Check the tentative distance condition: dist[u] + w(u, v) < dist[v].',
            'Relaxation only occurs when the candidate path through u is strictly shorter than the best known distance to v.',
            `Evaluate the active edge weight against the destination vertex's current distance.`,
            isRelax ? 'Yes — the candidate path strictly improves the distance.' : 'No — existing distance is already <= candidate.',
          ],
          explanation: `Next frame performs "${nextOp}". ${next.explanation || ''}`.trim(),
          sourceSystem: 'curriculum',
        },
      };
    }

    if (activeNode !== null && activeNode !== undefined) {
      const candidates = Array.isArray(current.frontier) && current.frontier.length > 0
        ? current.frontier.slice(0, 3).map(String)
        : Array.isArray(current.queue) && current.queue.length > 0
          ? current.queue.slice(0, 3).map(String)
          : ['A', 'B', 'C'];
      const correctStr = String(activeNode);
      const uniqueChoices = Array.from(new Set([correctStr, ...candidates])).slice(0, 4);
      let fallbackIndex = 1;
      while (uniqueChoices.length < 2) {
        const fallback = `Node-${fallbackIndex++}`;
        if (!uniqueChoices.includes(fallback)) {
          uniqueChoices.push(fallback);
        }
      }
      const options = deterministicShuffle(uniqueChoices, `${seed}:${id}`).map((v) => ({
        id: v,
        label: `Node ${v}`,
      }));

      return {
        supported: true,
        challenge: {
          id,
          version: CHALLENGE_CONTRACT_VERSION,
          algorithmId,
          categoryKey: resolvedCategory,
          type: CHALLENGE_TYPES.PREDICTION,
          difficulty: DIFFICULTIES.INTERMEDIATE,
          learningObjective: `Predict the next visited node in ${cap.label}.`,
          question: `At step ${currentStepIndex + 1}, which node is processed or visited next by ${cap.label}?`,
          answerFormat: ANSWER_FORMATS.SINGLE_CHOICE,
          options,
          validationRule: { correctOptionId: correctStr },
          hints: [
            'Inspect the current frontier (queue, stack, or priority queue).',
            `${cap.label} selects the next node deterministically from its frontier ordering.`,
            'Trace which candidate leaves the frontier or is stepped onto next.',
            `Node ${correctStr} is processed on the next frame.`,
          ],
          explanation: `The next frame (${nextOp}) processes node ${correctStr}. ${next.explanation || ''}`.trim(),
          sourceSystem: 'curriculum',
        },
      };
    }
  }

  // 4. General operation-type prediction fallback for supported algorithms (pointer-move, window-step, stack-queue, search-step, recursion)
  const opChoices = deterministicShuffle(
    Array.from(new Set([nextOp, 'compare', 'swap', 'pointer-move', 'traverse'])).slice(0, 4),
    `${seed}:${id}`
  ).map((op) => ({ id: op, label: op }));

  return {
    supported: true,
    challenge: {
      id,
      version: CHALLENGE_CONTRACT_VERSION,
      algorithmId,
      categoryKey: resolvedCategory,
      type: CHALLENGE_TYPES.PREDICTION,
      difficulty: DIFFICULTIES.BEGINNER,
      learningObjective: `Predict the next algorithmic operation in ${cap.label}.`,
      question: `At step ${currentStepIndex + 1} of ${cap.label}, what is the next operation type?`,
      answerFormat: ANSWER_FORMATS.SINGLE_CHOICE,
      options: opChoices,
      validationRule: { correctOptionId: nextOp },
      hints: [
        'Look at the current state and active pointers/indices.',
        `Consider what ${cap.label} must do immediately after "${readOperationType(current) || 'current step'}".`,
        'Distinguish between inspection/comparison and state mutation.',
        `The next operation type is "${nextOp}".`,
      ],
      explanation: `Step ${currentStepIndex + 2} executes "${nextOp}". ${next.explanation || ''}`.trim(),
      sourceSystem: 'curriculum',
    },
  };
}

/**
 * Curated deterministic execution-frame prediction challenges for Practice Arena
 * so prediction exercises are also available directly from /practice.
 */
export function getCuratedPredictionChallenges() {
  return [
    {
      id: 'pred-curated-bubble-swap',
      version: CHALLENGE_CONTRACT_VERSION,
      algorithmId: 'bubble-sort',
      categoryKey: 'sorting',
      type: CHALLENGE_TYPES.PREDICTION,
      difficulty: DIFFICULTIES.BEGINNER,
      learningObjective: 'Predict whether adjacent elements swap in Bubble Sort.',
      question: 'Array is [5, 2, 8, 1] and Bubble Sort compares indices 0 and 1 (5 and 2). Will a swap occur on the next step?',
      answerFormat: ANSWER_FORMATS.TRUE_FALSE,
      validationRule: { correctBoolean: true },
      hints: [
        'Compare arr[0] and arr[1].',
        'Ascending Bubble Sort swaps whenever arr[j] > arr[j + 1].',
        'Since 5 > 2, the pair is out of order.',
        'Yes — 5 and 2 are swapped to yield [2, 5, 8, 1].',
      ],
      explanation: 'Because 5 > 2, Bubble Sort swaps index 0 and index 1 on the next step.',
      sourceSystem: 'curriculum',
    },
    {
      id: 'pred-curated-binary-search-interval',
      version: CHALLENGE_CONTRACT_VERSION,
      algorithmId: 'binary-search-iterative',
      categoryKey: 'searching',
      type: CHALLENGE_TYPES.PREDICTION,
      difficulty: DIFFICULTIES.BEGINNER,
      learningObjective: 'Predict search interval update in Binary Search.',
      question: 'Sorted array [3, 7, 11, 15, 20, 25], target = 20, low = 0, high = 5, mid = 2 (arr[2] = 11). What is the next low index?',
      answerFormat: ANSWER_FORMATS.NUMERIC,
      validationRule: { expectedNumber: 3, tolerance: 0 },
      hints: [
        'Compare arr[mid] = 11 with target = 20.',
        'Since 11 < 20, the target cannot be at mid or to its left.',
        'Set low = mid + 1.',
        'mid + 1 = 2 + 1 = 3.',
      ],
      explanation: 'Because arr[2] = 11 < 20, Binary Search discards [0..2] and sets low = mid + 1 = 3.',
      sourceSystem: 'curriculum',
    },
    {
      id: 'pred-curated-two-pointer-move',
      version: CHALLENGE_CONTRACT_VERSION,
      algorithmId: 'pair-with-target-sum',
      categoryKey: 'twoPointers',
      type: CHALLENGE_TYPES.PREDICTION,
      difficulty: DIFFICULTIES.BEGINNER,
      learningObjective: 'Predict pointer movement in sorted Pair Sum.',
      question: 'Sorted array [1, 3, 4, 6, 9], target = 8, left = 0 (val 1), right = 4 (val 9). Sum is 10 > 8. Which pointer moves next?',
      answerFormat: ANSWER_FORMATS.SINGLE_CHOICE,
      options: [
        { id: 'left', label: 'left moves right (left + 1)' },
        { id: 'right', label: 'right moves left (right - 1)' },
        { id: 'both', label: 'Both pointers move' },
        { id: 'none', label: 'Algorithm terminates' },
      ],
      validationRule: { correctOptionId: 'right' },
      hints: [
        'Current sum 1 + 9 = 10 is larger than target 8.',
        'In a sorted array, decreasing the sum requires moving the right pointer inward.',
        'Moving left would only increase the sum further.',
        'right moves left from index 4 to index 3.',
      ],
      explanation: 'Since 1 + 9 = 10 > 8, moving right to index 3 (value 6) decreases the sum.',
      sourceSystem: 'curriculum',
    },
    {
      id: 'pred-curated-dijkstra-next',
      version: CHALLENGE_CONTRACT_VERSION,
      algorithmId: 'dijkstra',
      categoryKey: 'graphs',
      type: CHALLENGE_TYPES.PREDICTION,
      difficulty: DIFFICULTIES.INTERMEDIATE,
      learningObjective: 'Predict the next extracted vertex in Dijkstra priority queue.',
      question: 'After relaxing neighbors of start node S, frontier distances are: A=4, B=2, C=7. Which node is popped and finalized next?',
      answerFormat: ANSWER_FORMATS.SINGLE_CHOICE,
      options: [
        { id: 'A', label: 'Node A (dist 4)' },
        { id: 'B', label: 'Node B (dist 2)' },
        { id: 'C', label: 'Node C (dist 7)' },
      ],
      validationRule: { correctOptionId: 'B' },
      hints: [
        "Dijkstra's algorithm uses a min-priority queue keyed by tentative distance.",
        'Always extract the unvisited vertex with the smallest tentative distance.',
        'Compare 4, 2, and 7.',
        'Node B has the minimum tentative distance (2), so B is popped next.',
      ],
      explanation: 'With non-negative weights, Dijkstra greedily extracts the minimum-distance frontier vertex: B (2).',
      sourceSystem: 'curriculum',
    },
    {
      id: 'pred-curated-bfs-order',
      version: CHALLENGE_CONTRACT_VERSION,
      algorithmId: 'graph-bfs',
      categoryKey: 'graphs',
      type: CHALLENGE_TYPES.PREDICTION,
      difficulty: DIFFICULTIES.BEGINNER,
      learningObjective: 'Predict FIFO queue order in BFS.',
      question: 'BFS starts at A (neighbors B, C in order) and B has neighbor D. Queue is [B, C]. After popping B and enqueuing D, which node is popped next?',
      answerFormat: ANSWER_FORMATS.SINGLE_CHOICE,
      options: [
        { id: 'C', label: 'Node C' },
        { id: 'D', label: 'Node D' },
        { id: 'A', label: 'Node A' },
      ],
      validationRule: { correctOptionId: 'C' },
      hints: [
        'BFS uses a FIFO (First-In, First-Out) queue.',
        'C was enqueued before D.',
        'Popping B leaves C at the front of [C, D].',
        'Node C is popped next.',
      ],
      explanation: 'BFS explores all distance-1 neighbors (B, C) before distance-2 neighbors (D), so C is popped next.',
      sourceSystem: 'curriculum',
    },
    {
      id: 'pred-curated-quick-sort-lomuto',
      version: CHALLENGE_CONTRACT_VERSION,
      algorithmId: 'quick-sort-lomuto',
      categoryKey: 'sorting',
      type: CHALLENGE_TYPES.PREDICTION,
      difficulty: DIFFICULTIES.INTERMEDIATE,
      learningObjective: 'Predict Lomuto partition boundary update.',
      question: 'In Lomuto partition on [4, 7, 2, 5] with pivot = 5 (last element), i = -1, j = 0 (val 4). Since 4 <= 5, what becomes of i?',
      answerFormat: ANSWER_FORMATS.NUMERIC,
      validationRule: { expectedNumber: 0, tolerance: 0 },
      hints: [
        'Lomuto advances i whenever arr[j] <= pivot.',
        'i starts at low - 1 = -1.',
        'Incrementing i gives -1 + 1.',
        'i becomes 0, and arr[0] is swapped with arr[0].',
      ],
      explanation: 'Because 4 <= 5, Lomuto increments i from -1 to 0.',
      sourceSystem: 'curriculum',
    },
  ];
}
