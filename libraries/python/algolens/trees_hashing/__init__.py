"""AlgoLens Standalone Python 3 Trees & Hashing Module (Phase 04)."""

from .._loader import load_native_module

_STEMS = {
    "binary_tree_preorder": "binary_tree_preorder",
    "binary_tree_inorder": "binary_tree_inorder",
    "binary_tree_postorder": "binary_tree_postorder",
    "binary_tree_level_order": "binary_tree_level_order",
    "binary_tree_height": "binary_tree_height",
    "binary_tree_diameter": "binary_tree_diameter",
    "bst_insertion": "bst_insertion",
    "bst_deletion": "bst_deletion",
    "bst_searching": "bst_searching",
    "bst_validation": "bst_validation",
    "avl_tree_insertion": "avl_tree_insertion",
    "avl_tree_deletion": "avl_tree_deletion",
    "red_black_tree_insertion": "red_black_tree_insertion",
    "min_heap": "min_heap",
    "max_heap": "max_heap",
    "priority_queue": "priority_queue",
    "trie_insertion": "trie_insertion",
    "trie_searching": "trie_searching",
    "trie_prefix_matching": "trie_prefix_matching",
    "segment_tree": "segment_tree",
    "fenwick_tree": "fenwick_tree",
    "hash_separate_chaining": "hash_separate_chaining",
    "hash_linear_probing": "hash_linear_probing",
    "hash_quadratic_probing": "hash_quadratic_probing",
    "hash_double_hashing": "hash_double_hashing",
}

__all__ = list(_STEMS.keys())

for _fn_name, _stem in _STEMS.items():
    _mod = load_native_module(_stem)
    globals()[_fn_name] = getattr(_mod, _fn_name)
