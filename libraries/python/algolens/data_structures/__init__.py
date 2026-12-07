"""AlgoLens Standalone Python 3 Data Structures Module (Phase 03)."""

from .._loader import load_native_module

_STEMS = {
    "singly_linked_list_traversal": "singly_linked_list_traversal",
    "singly_linked_list_insert_beginning": "singly_linked_list_insert_beginning",
    "singly_linked_list_insert_end": "singly_linked_list_insert_end",
    "singly_linked_list_insert_position": "singly_linked_list_insert_position",
    "singly_linked_list_deletion": "singly_linked_list_deletion",
    "singly_linked_list_searching": "singly_linked_list_searching",
    "doubly_linked_list_insertion": "doubly_linked_list_insertion",
    "doubly_linked_list_deletion": "doubly_linked_list_deletion",
    "doubly_linked_list_traversal": "doubly_linked_list_traversal",
    "doubly_linked_list_reversal": "doubly_linked_list_reversal",
    "circular_linked_list_insertion": "circular_linked_list_insertion",
    "circular_linked_list_deletion": "circular_linked_list_deletion",
    "circular_linked_list_traversal": "circular_linked_list_traversal",
    "array_stack": "array_stack",
    "linked_stack": "linked_stack",
    "balanced_parentheses": "balanced_parentheses",
    "postfix_evaluation": "postfix_evaluation",
    "array_queue": "array_queue",
    "linked_queue": "linked_queue",
    "circular_queue": "circular_queue",
    "queue_using_stacks": "queue_using_stacks",
    "array_deque": "array_deque",
    "linked_deque": "linked_deque",
    "floyd_cycle_detection": "floyd_cycle_detection",
    "singly_linked_list_reversal": "singly_linked_list_reversal",
}

__all__ = list(_STEMS.keys())

for _fn_name, _stem in _STEMS.items():
    _mod = load_native_module(_stem)
    globals()[_fn_name] = getattr(_mod, _fn_name)
