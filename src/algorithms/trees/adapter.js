/**
 * @file adapter.js
 * Shared lazy-loaded source adapter for Phase 04 Trees & Hashing.
 * Uses scoped brace-expanded import.meta.glob so only the 25 Phase 04 sources are registered
 * (avoiding unused non-Phase-04 loader thunks).
 */

import { getTreeOrHashById } from './catalogue.js';
import { createBoundedCache } from '../../utils/boundedCache.js';

const cSources = import.meta.glob(
  '../../../implementations/c/{binary_tree_preorder,binary_tree_inorder,binary_tree_postorder,binary_tree_level_order,binary_tree_height,binary_tree_diameter,bst_insertion,bst_deletion,bst_searching,bst_validation,avl_tree_insertion,avl_tree_deletion,red_black_tree_insertion,min_heap,max_heap,priority_queue,trie_insertion,trie_searching,trie_prefix_matching,segment_tree,fenwick_tree,hash_separate_chaining,hash_linear_probing,hash_quadratic_probing,hash_double_hashing}.c',
  { query: '?raw', import: 'default' }
);

const cppSources = import.meta.glob(
  '../../../implementations/cpp/{binary_tree_preorder,binary_tree_inorder,binary_tree_postorder,binary_tree_level_order,binary_tree_height,binary_tree_diameter,bst_insertion,bst_deletion,bst_searching,bst_validation,avl_tree_insertion,avl_tree_deletion,red_black_tree_insertion,min_heap,max_heap,priority_queue,trie_insertion,trie_searching,trie_prefix_matching,segment_tree,fenwick_tree,hash_separate_chaining,hash_linear_probing,hash_quadratic_probing,hash_double_hashing}.cpp',
  { query: '?raw', import: 'default' }
);

const pySources = import.meta.glob(
  '../../../implementations/python/{binary_tree_preorder,binary_tree_inorder,binary_tree_postorder,binary_tree_level_order,binary_tree_height,binary_tree_diameter,bst_insertion,bst_deletion,bst_searching,bst_validation,avl_tree_insertion,avl_tree_deletion,red_black_tree_insertion,min_heap,max_heap,priority_queue,trie_insertion,trie_searching,trie_prefix_matching,segment_tree,fenwick_tree,hash_separate_chaining,hash_linear_probing,hash_quadratic_probing,hash_double_hashing}.py',
  { query: '?raw', import: 'default' }
);

const jsSources = import.meta.glob(
  '../../../implementations/javascript/{binary_tree_preorder,binary_tree_inorder,binary_tree_postorder,binary_tree_level_order,binary_tree_height,binary_tree_diameter,bst_insertion,bst_deletion,bst_searching,bst_validation,avl_tree_insertion,avl_tree_deletion,red_black_tree_insertion,min_heap,max_heap,priority_queue,trie_insertion,trie_searching,trie_prefix_matching,segment_tree,fenwick_tree,hash_separate_chaining,hash_linear_probing,hash_quadratic_probing,hash_double_hashing}.js',
  { query: '?raw', import: 'default' }
);

const javaSources = import.meta.glob(
  '../../../implementations/java/{BinaryTreePreorder,BinaryTreeInorder,BinaryTreePostorder,BinaryTreeLevelOrder,BinaryTreeHeight,BinaryTreeDiameter,BstInsertion,BstDeletion,BstSearching,BstValidation,AvlTreeInsertion,AvlTreeDeletion,RedBlackTreeInsertion,MinHeap,MaxHeap,PriorityQueueDS,TrieInsertion,TrieSearching,TriePrefixMatching,SegmentTree,FenwickTree,HashSeparateChaining,HashLinearProbing,HashQuadraticProbing,HashDoubleHashing}.java',
  { query: '?raw', import: 'default' }
);

const adapterCache = createBoundedCache(16);

export function getCachedTreeOrHashAdapter(id) {
  return adapterCache.get(id) || null;
}

export async function loadTreeOrHashAdapter(id) {
  if (adapterCache.has(id)) return adapterCache.get(id);
  const meta = getTreeOrHashById(id);
  if (!meta) return null;

  const [c, cpp, python, javascript, java] = await Promise.all([
    cSources[`../../../implementations/c/${meta.stem}.c`]?.() ?? Promise.resolve(''),
    cppSources[`../../../implementations/cpp/${meta.stem}.cpp`]?.() ?? Promise.resolve(''),
    pySources[`../../../implementations/python/${meta.stem}.py`]?.() ?? Promise.resolve(''),
    jsSources[`../../../implementations/javascript/${meta.stem}.js`]?.() ?? Promise.resolve(''),
    javaSources[`../../../implementations/java/${meta.javaClass}.java`]?.() ?? Promise.resolve(''),
  ]);

  const adapter = {
    id: meta.id,
    name: meta.name,
    category: meta.category,
    meta,
    code: { c, cpp, python, javascript, java },
  };
  adapterCache.set(id, adapter);
  return adapter;
}
