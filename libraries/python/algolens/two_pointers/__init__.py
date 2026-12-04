"""Public two-pointer algorithms (14/14) reusing implementations/python/*.py."""

from __future__ import annotations

from typing import List, Sequence, Tuple

from .._loader import load_native_module
from ..contracts import (
    validate_dnf_domain,
    validate_int_scalar,
    validate_int_sequence,
    validate_mutable_int_list,
    validate_non_negative_ints,
)


def pair_with_target_sum(arr: Sequence[int], target: int) -> Tuple[int, int]:
    """Return 0-based index pair `(i, j)` in sorted `arr` summing to `target`, or `(-1, -1)`."""
    seq = validate_int_sequence(arr)
    validate_int_scalar(target)
    res = load_native_module("pair_with_target_sum").pair_with_target_sum(seq, target)
    return (int(res[0]), int(res[1]))


def container_with_most_water(height: Sequence[int]) -> int:
    """Return maximum area formed by two lines in non-negative `height`."""
    seq = validate_int_sequence(height, "height")
    validate_non_negative_ints(seq, "height")
    return int(load_native_module("container_with_most_water").container_with_most_water(seq))


def trapping_rain_water(height: Sequence[int]) -> int:
    """Return total trapped rain water for non-negative elevations `height`."""
    seq = validate_int_sequence(height, "height")
    validate_non_negative_ints(seq, "height")
    return int(load_native_module("trapping_rain_water").trapping_rain_water(seq))


def reverse_array(arr: List[int]) -> List[int]:
    """Reverse `arr` in-place. Returns `arr`."""
    validate_mutable_int_list(arr)
    return load_native_module("reverse_array").reverse_array(arr)


def sorted_squares(arr: Sequence[int]) -> List[int]:
    """Return sorted non-decreasing squares of ascending `arr` without mutating `arr`."""
    seq = validate_int_sequence(arr)
    return list(load_native_module("sorted_squares").sorted_squares(seq))


def remove_duplicates_sorted_array(arr: List[int]) -> int:
    """Compact unique elements in sorted `arr` in-place and return logical length k."""
    validate_mutable_int_list(arr)
    return int(
        load_native_module("remove_duplicates_sorted_array").remove_duplicates_sorted_array(arr)
    )


def remove_element(arr: List[int], target_val: int) -> int:
    """Compact elements != `target_val` in `arr` in-place and return logical length k."""
    validate_mutable_int_list(arr)
    validate_int_scalar(target_val, "target_val")
    return int(load_native_module("remove_element").remove_element(arr, target_val))


def move_zeroes(arr: List[int]) -> List[int]:
    """Move zeroes to tail of `arr` in-place preserving non-zero order. Returns `arr`."""
    validate_mutable_int_list(arr)
    return load_native_module("move_zeroes").move_zeroes(arr)


def merge_two_sorted_arrays(a: Sequence[int], b: Sequence[int]) -> List[int]:
    """Merge ascending sequences `a` and `b` into a new ascending list."""
    seq_a = validate_int_sequence(a, "a")
    seq_b = validate_int_sequence(b, "b")
    return list(load_native_module("merge_two_sorted_arrays").merge_two_sorted_arrays(seq_a, seq_b))


def intersection_sorted_arrays(a: Sequence[int], b: Sequence[int]) -> List[int]:
    """Return sorted multiset intersection of ascending sequences `a` and `b`."""
    seq_a = validate_int_sequence(a, "a")
    seq_b = validate_int_sequence(b, "b")
    return list(
        load_native_module("intersection_sorted_arrays").intersection_sorted_arrays(seq_a, seq_b)
    )


def three_sum(nums: Sequence[int], target: int = 0) -> List[List[int]]:
    """Return unique sorted triplets `[a, b, c]` in `nums` summing to `target`."""
    seq = validate_int_sequence(nums, "nums")
    validate_int_scalar(target)
    return list(load_native_module("three_sum").three_sum(list(seq), target=target))


def four_sum(nums: Sequence[int], target: int = 0) -> List[List[int]]:
    """Return unique sorted quadruplets `[a, b, c, d]` in `nums` summing to `target`."""
    seq = validate_int_sequence(nums, "nums")
    validate_int_scalar(target)
    return list(load_native_module("four_sum").four_sum(list(seq), target=target))


def dutch_national_flag(arr: List[int]) -> List[int]:
    """Partition `arr` containing values strictly in {0, 1, 2} in-place. Returns `arr`."""
    validate_mutable_int_list(arr)
    validate_dnf_domain(arr)
    return load_native_module("dutch_national_flag").dutch_national_flag(arr)


def partition_array(arr: List[int], pivot: int) -> int:
    """Partition `arr` in-place so elements < `pivot` precede elements >= `pivot`."""
    validate_mutable_int_list(arr)
    validate_int_scalar(pivot, "pivot")
    return int(load_native_module("partition_array").partition_array(arr, pivot))


__all__ = [
    "pair_with_target_sum",
    "container_with_most_water",
    "trapping_rain_water",
    "reverse_array",
    "sorted_squares",
    "remove_duplicates_sorted_array",
    "remove_element",
    "move_zeroes",
    "merge_two_sorted_arrays",
    "intersection_sorted_arrays",
    "three_sum",
    "four_sum",
    "dutch_national_flag",
    "partition_array",
]
