/**
 * @file sourceRegistry.js
 * Unified Native Multilingual Source Registry for AlgoLens (Phase 02.2.1).
 *
 * Maps all 74 implemented algorithms across 5 languages (C99, C++17, JavaScript,
 * Python 3, Java 17) = 370 native source files under `implementations/`, without
 * eagerly bundling all 370 files into the main JavaScript bundle.
 */

export const SOURCE_LANGUAGES = Object.freeze({
  c: Object.freeze({
    id: 'c',
    name: 'C',
    monacoLang: 'c',
    extension: '.c',
    directory: 'implementations/c',
    standard: 'ISO C99',
  }),
  cpp: Object.freeze({
    id: 'cpp',
    name: 'C++',
    monacoLang: 'cpp',
    extension: '.cpp',
    directory: 'implementations/cpp',
    standard: 'ISO C++17',
  }),
  javascript: Object.freeze({
    id: 'javascript',
    name: 'JavaScript',
    monacoLang: 'javascript',
    extension: '.js',
    directory: 'implementations/javascript',
    standard: 'ECMAScript Modules (Node.js)',
  }),
  python: Object.freeze({
    id: 'python',
    name: 'Python',
    monacoLang: 'python',
    extension: '.py',
    directory: 'implementations/python',
    standard: 'Python 3',
  }),
  java: Object.freeze({
    id: 'java',
    name: 'Java',
    monacoLang: 'java',
    extension: '.java',
    directory: 'implementations/java',
    standard: 'Java 17',
  }),
});

export const SUPPORTED_SOURCE_LANGUAGE_IDS = Object.freeze(['c', 'cpp', 'javascript', 'python', 'java']);

/**
 * Authoritative 74-algorithm specification: [id, category, snakeName, javaClassName]
 */
const ALGORITHM_SPECS = [
  // Sorting (25)
  ['bubble-sort', 'sorting', 'bubble_sort', 'BubbleSort'],
  ['selection-sort', 'sorting', 'selection_sort', 'SelectionSort'],
  ['insertion-sort', 'sorting', 'insertion_sort', 'InsertionSort'],
  ['merge-sort', 'sorting', 'merge_sort', 'MergeSort'],
  ['quick-sort-lomuto', 'sorting', 'quick_sort_lomuto', 'QuickSortLomuto'],
  ['quick-sort-hoare', 'sorting', 'quick_sort_hoare', 'QuickSortHoare'],
  ['heap-sort', 'sorting', 'heap_sort', 'HeapSort'],
  ['shell-sort', 'sorting', 'shell_sort', 'ShellSort'],
  ['counting-sort', 'sorting', 'counting_sort', 'CountingSort'],
  ['radix-sort', 'sorting', 'radix_sort', 'RadixSort'],
  ['bucket-sort', 'sorting', 'bucket_sort', 'BucketSort'],
  ['cocktail-shaker-sort', 'sorting', 'cocktail_shaker_sort', 'CocktailShakerSort'],
  ['comb-sort', 'sorting', 'comb_sort', 'CombSort'],
  ['gnome-sort', 'sorting', 'gnome_sort', 'GnomeSort'],
  ['cycle-sort', 'sorting', 'cycle_sort', 'CycleSort'],
  ['pigeonhole-sort', 'sorting', 'pigeonhole_sort', 'PigeonholeSort'],
  ['tim-sort', 'sorting', 'tim_sort', 'EducationalTimSort'],
  ['intro-sort', 'sorting', 'intro_sort', 'IntroSort'],
  ['three-way-quick-sort', 'sorting', 'quick_sort_three_way', 'ThreeWayQuickSort'],
  ['randomized-quick-sort', 'sorting', 'quick_sort_randomized', 'RandomizedQuickSort'],
  ['bitonic-sort', 'sorting', 'bitonic_sort', 'BitonicSort'],
  ['odd-even-sort', 'sorting', 'odd_even_sort', 'OddEvenSort'],
  ['pancake-sort', 'sorting', 'pancake_sort', 'PancakeSort'],
  ['strand-sort', 'sorting', 'strand_sort', 'StrandSort'],
  ['tree-sort', 'sorting', 'tree_sort', 'TreeSort'],

  // Searching (20)
  ['linear-search', 'searching', 'linear_search', 'LinearSearch'],
  ['sentinel-linear-search', 'searching', 'sentinel_linear_search', 'SentinelLinearSearch'],
  ['binary-search-iterative', 'searching', 'binary_search_iterative', 'BinarySearchIterative'],
  ['binary-search-recursive', 'searching', 'binary_search_recursive', 'BinarySearchRecursive'],
  ['jump-search', 'searching', 'jump_search', 'JumpSearch'],
  ['interpolation-search', 'searching', 'interpolation_search', 'InterpolationSearch'],
  ['exponential-search', 'searching', 'exponential_search', 'ExponentialSearch'],
  ['fibonacci-search', 'searching', 'fibonacci_search', 'FibonacciSearch'],
  ['ternary-search', 'searching', 'ternary_search', 'TernarySearch'],
  ['uniform-binary-search', 'searching', 'uniform_binary_search', 'UniformBinarySearch'],
  ['meta-binary-search', 'searching', 'meta_binary_search', 'MetaBinarySearch'],
  ['galloping-search', 'searching', 'galloping_search', 'GallopingSearch'],
  ['block-search', 'searching', 'block_search', 'IndexedSequentialSearch'],
  ['first-occurrence-search', 'searching', 'first_occurrence_search', 'FirstOccurrenceSearch'],
  ['last-occurrence-search', 'searching', 'last_occurrence_search', 'LastOccurrenceSearch'],
  ['lower-bound', 'searching', 'lower_bound', 'LowerBound'],
  ['upper-bound', 'searching', 'upper_bound', 'UpperBound'],
  ['rotated-array-search', 'searching', 'rotated_array_search', 'RotatedArraySearch'],
  ['nearly-sorted-array-search', 'searching', 'nearly_sorted_array_search', 'NearlySortedArraySearch'],
  ['sorted-matrix-search', 'searching', 'sorted_matrix_search', 'SortedMatrixSearch'],

  // Two Pointers (14)
  ['pair-with-target-sum', 'two-pointers', 'pair_with_target_sum', 'PairWithTargetSum'],
  ['container-with-most-water', 'two-pointers', 'container_with_most_water', 'ContainerWithMostWater'],
  ['trapping-rain-water', 'two-pointers', 'trapping_rain_water', 'TrappingRainWater'],
  ['reverse-array', 'two-pointers', 'reverse_array', 'ReverseArray'],
  ['sorted-squares', 'two-pointers', 'sorted_squares', 'SortedSquares'],
  ['remove-duplicates-sorted-array', 'two-pointers', 'remove_duplicates_sorted_array', 'RemoveDuplicatesSortedArray'],
  ['remove-element', 'two-pointers', 'remove_element', 'RemoveElement'],
  ['move-zeroes', 'two-pointers', 'move_zeroes', 'MoveZeroes'],
  ['merge-two-sorted-arrays', 'two-pointers', 'merge_two_sorted_arrays', 'MergeTwoSortedArrays'],
  ['intersection-sorted-arrays', 'two-pointers', 'intersection_sorted_arrays', 'IntersectionSortedArrays'],
  ['three-sum', 'two-pointers', 'three_sum', 'ThreeSum'],
  ['four-sum', 'two-pointers', 'four_sum', 'FourSum'],
  ['dutch-national-flag', 'two-pointers', 'dutch_national_flag', 'DutchNationalFlag'],
  ['partition-array', 'two-pointers', 'partition_array', 'PartitionArray'],
  ['maximum-sum-subarray-k', 'sliding-window', 'maximum_sum_subarray_k', 'MaximumSumSubarrayK'],
  ['maximum-average-subarray', 'sliding-window', 'maximum_average_subarray', 'MaximumAverageSubarray'],
  ['first-negative-in-window', 'sliding-window', 'first_negative_in_window', 'FirstNegativeInWindow'],
  ['count-distinct-in-window', 'sliding-window', 'count_distinct_in_window', 'CountDistinctInWindow'],
  ['sliding-window-maximum', 'sliding-window', 'sliding_window_maximum', 'SlidingWindowMaximum'],
  ['sliding-window-minimum', 'sliding-window', 'sliding_window_minimum', 'SlidingWindowMinimum'],
  ['minimum-size-subarray-sum', 'sliding-window', 'minimum_size_subarray_sum', 'MinimumSizeSubarraySum'],
  ['maximum-consecutive-ones-iii', 'sliding-window', 'maximum_consecutive_ones_iii', 'MaximumConsecutiveOnesIii'],
  ['fruit-into-baskets', 'sliding-window', 'fruit_into_baskets', 'FruitIntoBaskets'],
  ['longest-substring-without-repeating', 'sliding-window', 'longest_substring_without_repeating', 'LongestSubstringWithoutRepeating'],
  ['longest-substring-k-distinct', 'sliding-window', 'longest_substring_k_distinct', 'LongestSubstringKDistinct'],
  ['minimum-window-substring', 'sliding-window', 'minimum_window_substring', 'MinimumWindowSubstring'],
  ['longest-repeating-character-replacement', 'sliding-window', 'longest_repeating_character_replacement', 'LongestRepeatingCharacterReplacement'],
  ['permutation-in-string', 'sliding-window', 'permutation_in_string', 'PermutationInString'],
  ['find-all-anagrams', 'sliding-window', 'find_all_anagrams', 'FindAllAnagrams'],

  // String Algorithms (15)
  ['naive-pattern-matching', 'strings', 'naive_pattern_matching', 'NaivePatternMatching'],
  ['knuth-morris-pratt', 'strings', 'knuth_morris_pratt', 'KnuthMorrisPratt'],
  ['rabin-karp', 'strings', 'rabin_karp', 'RabinKarp'],
  ['z-algorithm', 'strings', 'z_algorithm', 'ZAlgorithm'],
  ['boyer-moore', 'strings', 'boyer_moore', 'BoyerMoore'],
  ['horspool', 'strings', 'horspool', 'Horspool'],
  ['finite-automaton-pattern-matching', 'strings', 'finite_automaton_pattern_matching', 'FiniteAutomatonPatternMatching'],
  ['manachers-algorithm', 'strings', 'manachers_algorithm', 'ManachersAlgorithm'],
  ['longest-common-prefix', 'strings', 'longest_common_prefix', 'LongestCommonPrefix'],
  ['longest-palindromic-substring', 'strings', 'longest_palindromic_substring', 'LongestPalindromicSubstring'],
  ['string-rotation', 'strings', 'string_rotation', 'StringRotation'],
  ['string-periodicity', 'strings', 'string_periodicity', 'StringPeriodicity'],
  ['run-length-encoding', 'strings', 'run_length_encoding', 'RunLengthEncoding'],
  ['string-anagram-checking', 'strings', 'string_anagram_checking', 'StringAnagramChecking'],
  ['isomorphic-strings', 'strings', 'isomorphic_strings', 'IsomorphicStrings'],

  // Data Structures (25) — Phase 03
  ['singly-linked-list-traversal', 'data-structures', 'singly_linked_list_traversal', 'SinglyLinkedListTraversal'],
  ['singly-linked-list-insert-beginning', 'data-structures', 'singly_linked_list_insert_beginning', 'SinglyLinkedListInsertBeginning'],
  ['singly-linked-list-insert-end', 'data-structures', 'singly_linked_list_insert_end', 'SinglyLinkedListInsertEnd'],
  ['singly-linked-list-insert-position', 'data-structures', 'singly_linked_list_insert_position', 'SinglyLinkedListInsertPosition'],
  ['singly-linked-list-deletion', 'data-structures', 'singly_linked_list_deletion', 'SinglyLinkedListDeletion'],
  ['singly-linked-list-searching', 'data-structures', 'singly_linked_list_searching', 'SinglyLinkedListSearching'],
  ['doubly-linked-list-insertion', 'data-structures', 'doubly_linked_list_insertion', 'DoublyLinkedListInsertion'],
  ['doubly-linked-list-deletion', 'data-structures', 'doubly_linked_list_deletion', 'DoublyLinkedListDeletion'],
  ['doubly-linked-list-traversal', 'data-structures', 'doubly_linked_list_traversal', 'DoublyLinkedListTraversal'],
  ['doubly-linked-list-reversal', 'data-structures', 'doubly_linked_list_reversal', 'DoublyLinkedListReversal'],
  ['circular-linked-list-insertion', 'data-structures', 'circular_linked_list_insertion', 'CircularLinkedListInsertion'],
  ['circular-linked-list-deletion', 'data-structures', 'circular_linked_list_deletion', 'CircularLinkedListDeletion'],
  ['circular-linked-list-traversal', 'data-structures', 'circular_linked_list_traversal', 'CircularLinkedListTraversal'],
  ['array-stack', 'data-structures', 'array_stack', 'ArrayStack'],
  ['linked-stack', 'data-structures', 'linked_stack', 'LinkedStack'],
  ['balanced-parentheses', 'data-structures', 'balanced_parentheses', 'BalancedParentheses'],
  ['postfix-evaluation', 'data-structures', 'postfix_evaluation', 'PostfixEvaluation'],
  ['array-queue', 'data-structures', 'array_queue', 'ArrayQueue'],
  ['linked-queue', 'data-structures', 'linked_queue', 'LinkedQueue'],
  ['circular-queue', 'data-structures', 'circular_queue', 'CircularQueue'],
  ['queue-using-stacks', 'data-structures', 'queue_using_stacks', 'QueueUsingStacks'],
  ['array-deque', 'data-structures', 'array_deque', 'ArrayDequeDS'],
  ['linked-deque', 'data-structures', 'linked_deque', 'LinkedDeque'],
  ['floyd-cycle-detection', 'data-structures', 'floyd_cycle_detection', 'FloydCycleDetection'],
  ['singly-linked-list-reversal', 'data-structures', 'singly_linked_list_reversal', 'SinglyLinkedListReversal'],

  // Trees & Hashing (25) — Phase 04
  ['binary-tree-preorder', 'trees', 'binary_tree_preorder', 'BinaryTreePreorder'],
  ['binary-tree-inorder', 'trees', 'binary_tree_inorder', 'BinaryTreeInorder'],
  ['binary-tree-postorder', 'trees', 'binary_tree_postorder', 'BinaryTreePostorder'],
  ['binary-tree-level-order', 'trees', 'binary_tree_level_order', 'BinaryTreeLevelOrder'],
  ['binary-tree-height', 'trees', 'binary_tree_height', 'BinaryTreeHeight'],
  ['binary-tree-diameter', 'trees', 'binary_tree_diameter', 'BinaryTreeDiameter'],
  ['bst-insertion', 'trees', 'bst_insertion', 'BstInsertion'],
  ['bst-deletion', 'trees', 'bst_deletion', 'BstDeletion'],
  ['bst-searching', 'trees', 'bst_searching', 'BstSearching'],
  ['bst-validation', 'trees', 'bst_validation', 'BstValidation'],
  ['avl-tree-insertion', 'trees', 'avl_tree_insertion', 'AvlTreeInsertion'],
  ['avl-tree-deletion', 'trees', 'avl_tree_deletion', 'AvlTreeDeletion'],
  ['red-black-tree-insertion', 'trees', 'red_black_tree_insertion', 'RedBlackTreeInsertion'],
  ['min-heap', 'trees', 'min_heap', 'MinHeap'],
  ['max-heap', 'trees', 'max_heap', 'MaxHeap'],
  ['priority-queue', 'trees', 'priority_queue', 'PriorityQueueDS'],
  ['trie-insertion', 'trees', 'trie_insertion', 'TrieInsertion'],
  ['trie-searching', 'trees', 'trie_searching', 'TrieSearching'],
  ['trie-prefix-matching', 'trees', 'trie_prefix_matching', 'TriePrefixMatching'],
  ['segment-tree', 'trees', 'segment_tree', 'SegmentTree'],
  ['fenwick-tree', 'trees', 'fenwick_tree', 'FenwickTree'],
  ['hash-separate-chaining', 'hashing', 'hash_separate_chaining', 'HashSeparateChaining'],
  ['hash-linear-probing', 'hashing', 'hash_linear_probing', 'HashLinearProbing'],
  ['hash-quadratic-probing', 'hashing', 'hash_quadratic_probing', 'HashQuadraticProbing'],
  ['hash-double-hashing', 'hashing', 'hash_double_hashing', 'HashDoubleHashing'],

  // Graphs (20) — Phase 05
  ['graph-bfs', 'graphs', 'graph_bfs', 'GraphBfs'],
  ['graph-dfs', 'graphs', 'graph_dfs', 'GraphDfs'],
  ['connected-components', 'graphs', 'connected_components', 'ConnectedComponents'],
  ['bipartite-graph-checking', 'graphs', 'bipartite_graph_checking', 'BipartiteGraphChecking'],
  ['undirected-cycle-detection', 'graphs', 'undirected_cycle_detection', 'UndirectedCycleDetection'],
  ['directed-cycle-detection', 'graphs', 'directed_cycle_detection', 'DirectedCycleDetection'],
  ['topological-sort-kahn', 'graphs', 'topological_sort_kahn', 'TopologicalSortKahn'],
  ['topological-sort-dfs', 'graphs', 'topological_sort_dfs', 'TopologicalSortDfs'],
  ['unweighted-shortest-path', 'graphs', 'unweighted_shortest_path', 'UnweightedShortestPath'],
  ['dijkstra', 'graphs', 'dijkstra', 'Dijkstra'],
  ['bellman-ford', 'graphs', 'bellman_ford', 'BellmanFord'],
  ['floyd-warshall', 'graphs', 'floyd_warshall', 'FloydWarshall'],
  ['dag-shortest-path', 'graphs', 'dag_shortest_path', 'DagShortestPath'],
  ['prim', 'graphs', 'prim', 'Prim'],
  ['kruskal', 'graphs', 'kruskal', 'Kruskal'],
  ['kosaraju', 'graphs', 'kosaraju', 'Kosaraju'],
  ['tarjan-scc', 'graphs', 'tarjan_scc', 'TarjanScc'],
  ['graph-bridges', 'graphs', 'graph_bridges', 'GraphBridges'],
  ['articulation-points', 'graphs', 'articulation_points', 'ArticulationPoints'],
  ['disjoint-set-union', 'graphs', 'disjoint_set_union', 'DisjointSetUnion'],

  // Advanced Paradigms (25) — Phase 06
  ['fibonacci-recursion', 'recursion', 'fibonacci_recursion', 'FibonacciRecursion'],
  ['tower-of-hanoi', 'recursion', 'tower_of_hanoi', 'TowerOfHanoi'],
  ['recursive-subsets', 'recursion', 'recursive_subsets', 'RecursiveSubsets'],
  ['n-queens', 'backtracking', 'n_queens', 'NQueens'],
  ['sudoku-solver', 'backtracking', 'sudoku_solver', 'SudokuSolver'],
  ['rat-in-a-maze', 'backtracking', 'rat_in_a_maze', 'RatInAMaze'],
  ['permutations', 'backtracking', 'permutations', 'Permutations'],
  ['combination-sum', 'backtracking', 'combination_sum', 'CombinationSum'],
  ['word-search', 'backtracking', 'word_search', 'WordSearch'],
  ['activity-selection', 'greedy', 'activity_selection', 'ActivitySelection'],
  ['fractional-knapsack', 'greedy', 'fractional_knapsack', 'FractionalKnapsack'],
  ['job-sequencing', 'greedy', 'job_sequencing', 'JobSequencing'],
  ['huffman-coding', 'greedy', 'huffman_coding', 'HuffmanCoding'],
  ['jump-game', 'greedy', 'jump_game', 'JumpGame'],
  ['minimum-platforms', 'greedy', 'minimum_platforms', 'MinimumPlatforms'],
  ['fibonacci-dp', 'dp', 'fibonacci_dp', 'FibonacciDp'],
  ['zero-one-knapsack', 'dp', 'zero_one_knapsack', 'ZeroOneKnapsack'],
  ['longest-common-subsequence', 'dp', 'longest_common_subsequence', 'LongestCommonSubsequence'],
  ['longest-increasing-subsequence', 'dp', 'longest_increasing_subsequence', 'LongestIncreasingSubsequence'],
  ['edit-distance', 'dp', 'edit_distance', 'EditDistance'],
  ['coin-change-minimum', 'dp', 'coin_change_minimum', 'CoinChangeMinimum'],
  ['coin-change-count', 'dp', 'coin_change_count', 'CoinChangeCount'],
  ['matrix-chain-multiplication', 'dp', 'matrix_chain_multiplication', 'MatrixChainMultiplication'],
  ['rod-cutting', 'dp', 'rod_cutting', 'RodCutting'],
  ['subset-sum', 'dp', 'subset_sum', 'SubsetSum'],
];

function buildFilename(language, snakeName, javaClassName) {
  const langMeta = SOURCE_LANGUAGES[language];
  if (!langMeta) return null;
  if (language === 'java') {
    return `${javaClassName}${langMeta.extension}`;
  }
  return `${snakeName}${langMeta.extension}`;
}

async function defaultAdapterSourceLoader(algorithmId, language) {
  const { loadAdapterById } = await import('./adapterLoader.js');
  const adapter = await loadAdapterById(algorithmId);
  if (!adapter) {
    throw new Error(`Algorithm adapter "${algorithmId}" could not be resolved.`);
  }
  const code = adapter.code?.[language];
  if (typeof code !== 'string' || !code.trim()) {
    throw new Error(`Native ${language} source missing or empty for "${algorithmId}".`);
  }
  return code;
}

const registryMap = new Map();
const algorithmMap = new Map();

for (const [algorithmId, category, snakeName, javaClassName] of ALGORITHM_SPECS) {
  if (algorithmMap.has(algorithmId)) {
    throw new Error(`Duplicate algorithm id in sourceRegistry: ${algorithmId}`);
  }
  const perLang = {};
  for (const language of SUPPORTED_SOURCE_LANGUAGE_IDS) {
    const languageMeta = SOURCE_LANGUAGES[language];
    const filename = buildFilename(language, snakeName, javaClassName);
    const relativePath = `${languageMeta.directory}/${filename}`;
    const entry = Object.freeze({
      algorithmId,
      category,
      language,
      snakeName,
      javaClassName,
      filename,
      relativePath,
      languageMeta,
      lineMappingInfo: Object.freeze({
        mode: 'frame-metadata-codeLines',
        fallbackKey: 'codeLine',
      }),
      status: 'available',
      loadSource: () => defaultAdapterSourceLoader(algorithmId, language),
    });
    perLang[language] = entry;
    registryMap.set(`${algorithmId}:${language}`, entry);
  }
  algorithmMap.set(
    algorithmId,
    Object.freeze({
      algorithmId,
      category,
      snakeName,
      javaClassName,
      status: 'available',
      languages: Object.freeze(perLang),
    })
  );
}

export const REGISTERED_SOURCE_ALGORITHM_IDS = Object.freeze(
  ALGORITHM_SPECS.map(([id]) => id)
);

export const SOURCE_REGISTRY = Object.freeze(
  Array.from(registryMap.values())
);

/**
 * Retrieves a single native source registry entry for (algorithmId, language).
 * @param {string} algorithmId
 * @param {string} language
 */
export function getSourceEntry(algorithmId, language) {
  return registryMap.get(`${algorithmId}:${language}`) || null;
}

/**
 * Retrieves all 5 language entries for a given algorithm id.
 * @param {string} algorithmId
 */
export function getAlgorithmSourceEntries(algorithmId) {
  return algorithmMap.get(algorithmId) || null;
}

/**
 * Returns every registered entry (370 total across 74 algorithms x 5 languages).
 */
export function getAllSourceEntries() {
  return SOURCE_REGISTRY;
}

/**
 * Loads the native source string for (algorithmId, language) asynchronously with explicit error reporting.
 * Never falls back silently to another algorithm or language.
 * @param {string} algorithmId
 * @param {string} language
 * @param {{ customLoader?: (id: string, lang: string, entry: any) => Promise<string>, fallbackCodeMap?: Record<string, string> }} [options]
 */
export async function loadNativeSource(algorithmId, language, options = {}) {
  const entry = getSourceEntry(algorithmId, language);
  if (!entry) {
    throw new Error(`No native source registration found for "${algorithmId}" (${language}).`);
  }

  let code;
  if (typeof options.customLoader === 'function') {
    code = await options.customLoader(algorithmId, language, entry);
  } else if (
    options.fallbackCodeMap &&
    typeof options.fallbackCodeMap[language] === 'string' &&
    options.fallbackCodeMap[language].trim().length > 0
  ) {
    code = options.fallbackCodeMap[language];
  } else {
    code = await entry.loadSource();
  }

  if (typeof code !== 'string' || !code.trim()) {
    throw new Error(`Loaded native source for ${entry.relativePath} is empty.`);
  }

  return {
    code,
    entry,
  };
}

/**
 * Returns counts per category and language for auditing.
 */
export function getSourceRegistrySummary() {
  const byCategory = { sorting: 0, searching: 0, 'two-pointers': 0, 'sliding-window': 0, strings: 0, 'data-structures': 0, trees: 0, hashing: 0, graphs: 0, recursion: 0, backtracking: 0, greedy: 0, dp: 0 };
  const byLanguage = { c: 0, cpp: 0, javascript: 0, python: 0, java: 0 };

  for (const [, category] of ALGORITHM_SPECS) {
    byCategory[category] += 1;
  }
  for (const entry of SOURCE_REGISTRY) {
    byLanguage[entry.language] += 1;
  }

  return {
    algorithmCount: ALGORITHM_SPECS.length,
    totalFiles: SOURCE_REGISTRY.length,
    byCategory,
    byLanguage,
  };
}
