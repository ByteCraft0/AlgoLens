"""Public sorting algorithms (25/25) reusing implementations/python/*.py."""

from __future__ import annotations

from typing import List

from .._loader import load_native_module
from ..contracts import (
    MAX_COUNTING_RANGE,
    MAX_PIGEONHOLE_RANGE,
    AlgoLensError,
    validate_int_scalar,
    validate_mutable_int_list,
    validate_non_negative_ints,
    validate_power_of_two,
    validate_range_limit,
)


def bubble_sort(arr: List[int]) -> List[int]:
    """Sort `arr` in-place in ascending order using Bubble Sort. Returns `arr`."""
    validate_mutable_int_list(arr)
    return load_native_module("bubble_sort").bubble_sort(arr)


def selection_sort(arr: List[int]) -> List[int]:
    """Sort `arr` in-place in ascending order using Selection Sort. Returns `arr`."""
    validate_mutable_int_list(arr)
    return load_native_module("selection_sort").selection_sort(arr)


def insertion_sort(arr: List[int]) -> List[int]:
    """Sort `arr` in-place in ascending order using Insertion Sort. Returns `arr`."""
    validate_mutable_int_list(arr)
    return load_native_module("insertion_sort").insertion_sort(arr)


def merge_sort(arr: List[int]) -> List[int]:
    """Sort `arr` in-place in ascending order using Merge Sort. Returns `arr`."""
    validate_mutable_int_list(arr)
    if len(arr) > 1:
        load_native_module("merge_sort").merge_sort(arr, 0, len(arr) - 1)
    return arr


def quick_sort_lomuto(arr: List[int]) -> List[int]:
    """Sort `arr` in-place using Lomuto Quick Sort. Returns `arr`."""
    validate_mutable_int_list(arr)
    if len(arr) > 1:
        load_native_module("quick_sort_lomuto").quick_sort(arr, 0, len(arr) - 1)
    return arr


def quick_sort_hoare(arr: List[int]) -> List[int]:
    """Sort `arr` in-place using Hoare Quick Sort. Returns `arr`."""
    validate_mutable_int_list(arr)
    if len(arr) > 1:
        load_native_module("quick_sort_hoare").quick_sort(arr, 0, len(arr) - 1)
    return arr


def heap_sort(arr: List[int]) -> List[int]:
    """Sort `arr` in-place using Heap Sort. Returns `arr`."""
    validate_mutable_int_list(arr)
    return load_native_module("heap_sort").heap_sort(arr)


def shell_sort(arr: List[int]) -> List[int]:
    """Sort `arr` in-place using Shell Sort. Returns `arr`."""
    validate_mutable_int_list(arr)
    return load_native_module("shell_sort").shell_sort(arr)


def counting_sort(arr: List[int]) -> List[int]:
    """Sort `arr` in-place using Counting Sort (range <= 10000). Returns `arr`."""
    validate_mutable_int_list(arr)
    validate_range_limit(arr, MAX_COUNTING_RANGE, "counting_sort")
    return load_native_module("counting_sort").counting_sort(arr)


def radix_sort(arr: List[int], base: int = 10) -> List[int]:
    """Sort non-negative integers in `arr` in-place using LSD Radix Sort. Returns `arr`."""
    validate_mutable_int_list(arr)
    validate_int_scalar(base, "base")
    if base < 2:
        raise AlgoLensError(f"radix_sort requires base >= 2 (got {base})")
    validate_non_negative_ints(arr, "radix_sort")
    return load_native_module("radix_sort").radix_sort(arr, base=base)


def bucket_sort(arr: List[int], bucket_count: int = 5) -> List[int]:
    """Sort `arr` in-place using Bucket Sort (`bucket_count >= 1`). Returns `arr`."""
    validate_mutable_int_list(arr)
    validate_int_scalar(bucket_count, "bucket_count")
    if bucket_count < 1:
        raise AlgoLensError(f"bucket_sort requires bucket_count >= 1 (got {bucket_count})")
    return load_native_module("bucket_sort").bucket_sort(arr, bucket_count=bucket_count)


def cocktail_shaker_sort(arr: List[int]) -> List[int]:
    """Sort `arr` in-place using Cocktail Shaker Sort. Returns `arr`."""
    validate_mutable_int_list(arr)
    return load_native_module("cocktail_shaker_sort").cocktail_shaker_sort(arr)


def comb_sort(arr: List[int]) -> List[int]:
    """Sort `arr` in-place using Comb Sort. Returns `arr`."""
    validate_mutable_int_list(arr)
    return load_native_module("comb_sort").comb_sort(arr)


def gnome_sort(arr: List[int]) -> List[int]:
    """Sort `arr` in-place using Gnome Sort. Returns `arr`."""
    validate_mutable_int_list(arr)
    return load_native_module("gnome_sort").gnome_sort(arr)


def cycle_sort(arr: List[int]) -> List[int]:
    """Sort `arr` in-place using Cycle Sort. Returns `arr`."""
    validate_mutable_int_list(arr)
    return load_native_module("cycle_sort").cycle_sort(arr)


def pigeonhole_sort(arr: List[int]) -> List[int]:
    """Sort `arr` in-place using Pigeonhole Sort (range <= 10000). Returns `arr`."""
    validate_mutable_int_list(arr)
    validate_range_limit(arr, MAX_PIGEONHOLE_RANGE, "pigeonhole_sort")
    return load_native_module("pigeonhole_sort").pigeonhole_sort(arr)


def tim_sort(arr: List[int]) -> List[int]:
    """Sort `arr` in-place using AlgoLens educational TimSort. Returns `arr`."""
    validate_mutable_int_list(arr)
    return load_native_module("tim_sort").tim_sort_edu(arr)


def intro_sort(arr: List[int]) -> List[int]:
    """Sort `arr` in-place using IntroSort. Returns `arr`."""
    validate_mutable_int_list(arr)
    return load_native_module("intro_sort").intro_sort(arr)


def three_way_quick_sort(arr: List[int]) -> List[int]:
    """Sort `arr` in-place using Three-Way Quick Sort. Returns `arr`."""
    validate_mutable_int_list(arr)
    if len(arr) > 1:
        load_native_module("quick_sort_three_way").three_way_quick_sort(arr, 0, len(arr) - 1)
    return arr


def randomized_quick_sort(arr: List[int]) -> List[int]:
    """Sort `arr` in-place using Randomized Quick Sort. Returns `arr`."""
    validate_mutable_int_list(arr)
    if len(arr) > 1:
        load_native_module("quick_sort_randomized").randomized_quick_sort(arr, 0, len(arr) - 1)
    return arr


def bitonic_sort(arr: List[int]) -> List[int]:
    """Sort `arr` in-place using Bitonic Sort (requires power-of-two length). Returns `arr`."""
    validate_mutable_int_list(arr)
    validate_power_of_two(len(arr), "bitonic_sort")
    return load_native_module("bitonic_sort").bitonic_sort(arr)


def odd_even_sort(arr: List[int]) -> List[int]:
    """Sort `arr` in-place using Odd-Even Sort. Returns `arr`."""
    validate_mutable_int_list(arr)
    return load_native_module("odd_even_sort").odd_even_sort(arr)


def pancake_sort(arr: List[int]) -> List[int]:
    """Sort `arr` in-place using Pancake Sort. Returns `arr`."""
    validate_mutable_int_list(arr)
    return load_native_module("pancake_sort").pancake_sort(arr)


def strand_sort(arr: List[int]) -> List[int]:
    """Sort `arr` in-place using Strand Sort. Returns `arr`."""
    validate_mutable_int_list(arr)
    return load_native_module("strand_sort").strand_sort(arr)


def tree_sort(arr: List[int]) -> List[int]:
    """Sort `arr` in-place using Binary Search Tree Sort. Returns `arr`."""
    validate_mutable_int_list(arr)
    return load_native_module("tree_sort").tree_sort(arr)


__all__ = [
    "bubble_sort",
    "selection_sort",
    "insertion_sort",
    "merge_sort",
    "quick_sort_lomuto",
    "quick_sort_hoare",
    "heap_sort",
    "shell_sort",
    "counting_sort",
    "radix_sort",
    "bucket_sort",
    "cocktail_shaker_sort",
    "comb_sort",
    "gnome_sort",
    "cycle_sort",
    "pigeonhole_sort",
    "tim_sort",
    "intro_sort",
    "three_way_quick_sort",
    "randomized_quick_sort",
    "bitonic_sort",
    "odd_even_sort",
    "pancake_sort",
    "strand_sort",
    "tree_sort",
]
