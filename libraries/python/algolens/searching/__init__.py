"""Public searching algorithms (20/20) reusing implementations/python/*.py."""

from __future__ import annotations

from typing import List, Sequence, Tuple

from .._loader import load_native_module
from ..contracts import (
    AlgoLensError,
    validate_int_scalar,
    validate_int_sequence,
    validate_matrix,
    validate_sequence_container,
)


def linear_search(arr: Sequence[int], target: int) -> int:
    """Return index of `target` in `arr`, or -1 if absent."""
    seq = validate_int_sequence(arr)
    validate_int_scalar(target)
    return int(load_native_module("linear_search").linear_search(seq, target))


def sentinel_linear_search(arr: Sequence[int], target: int) -> int:
    """Return index of `target` in `arr`, or -1 if absent (non-mutating copy wrapper)."""
    seq = validate_int_sequence(arr)
    validate_int_scalar(target)
    return int(load_native_module("sentinel_linear_search").sentinel_linear_search(list(seq), target))


def binary_search_iterative(arr: Sequence[int], target: int) -> int:
    """Return index of `target` in ascending sorted `arr`, or -1 if absent."""
    seq = validate_sequence_container(arr)
    validate_int_scalar(target)
    return int(load_native_module("binary_search_iterative").binary_search_iterative(seq, target))


binary_search = binary_search_iterative


def binary_search_recursive(arr: Sequence[int], target: int) -> int:
    """Return index of `target` in ascending sorted `arr`, or -1 if absent."""
    seq = validate_sequence_container(arr)
    validate_int_scalar(target)
    return int(load_native_module("binary_search_recursive").binary_search_recursive(seq, target))


def jump_search(arr: Sequence[int], target: int, block_size: int = 0) -> int:
    """Return index of `target` in ascending sorted `arr` using Jump Search."""
    seq = validate_sequence_container(arr)
    validate_int_scalar(target)
    validate_int_scalar(block_size, "block_size")
    if block_size < 0:
        raise AlgoLensError(f"block_size must be >= 0 (got {block_size})")
    return int(load_native_module("jump_search").jump_search(seq, target, block_size=block_size))


def interpolation_search(arr: Sequence[int], target: int) -> int:
    """Return index of `target` in ascending sorted `arr` using Interpolation Search."""
    seq = validate_sequence_container(arr)
    validate_int_scalar(target)
    return int(load_native_module("interpolation_search").interpolation_search(seq, target))


def exponential_search(arr: Sequence[int], target: int) -> int:
    """Return index of `target` in ascending sorted `arr` using Exponential Search."""
    seq = validate_sequence_container(arr)
    validate_int_scalar(target)
    return int(load_native_module("exponential_search").exponential_search(seq, target))


def fibonacci_search(arr: Sequence[int], target: int) -> int:
    """Return index of `target` in ascending sorted `arr` using Fibonacci Search."""
    seq = validate_sequence_container(arr)
    validate_int_scalar(target)
    return int(load_native_module("fibonacci_search").fibonacci_search(seq, target))


def ternary_search(arr: Sequence[int], target: int) -> int:
    """Return index of `target` in ascending sorted `arr` using Ternary Search."""
    seq = validate_sequence_container(arr)
    validate_int_scalar(target)
    return int(load_native_module("ternary_search").ternary_search(seq, target))


def uniform_binary_search(arr: Sequence[int], target: int) -> int:
    """Return index of `target` in ascending sorted `arr` using Uniform Binary Search."""
    seq = validate_sequence_container(arr)
    validate_int_scalar(target)
    return int(load_native_module("uniform_binary_search").uniform_binary_search(seq, target))


def meta_binary_search(arr: Sequence[int], target: int) -> int:
    """Return index of `target` in ascending sorted `arr` using Meta Binary Search."""
    seq = validate_sequence_container(arr)
    validate_int_scalar(target)
    return int(load_native_module("meta_binary_search").meta_binary_search(seq, target))


def galloping_search(arr: Sequence[int], target: int, start_hint: int = 0) -> int:
    """Return index of `target` in ascending sorted `arr` using Galloping Search."""
    seq = validate_sequence_container(arr)
    validate_int_scalar(target)
    validate_int_scalar(start_hint, "start_hint")
    return int(load_native_module("galloping_search").galloping_search(seq, target, start_hint=start_hint))


def block_search(arr: Sequence[int], target: int, block_size: int = 0) -> int:
    """Return index of `target` in ascending sorted `arr` using Indexed Sequential Search."""
    seq = validate_sequence_container(arr)
    validate_int_scalar(target)
    validate_int_scalar(block_size, "block_size")
    if block_size < 0:
        raise AlgoLensError(f"block_size must be >= 0 (got {block_size})")
    return int(load_native_module("block_search").block_search(seq, target, block_size=block_size))


def first_occurrence_search(arr: Sequence[int], target: int) -> int:
    """Return leftmost index of `target` in ascending sorted `arr`, or -1."""
    seq = validate_sequence_container(arr)
    validate_int_scalar(target)
    return int(load_native_module("first_occurrence_search").first_occurrence_search(seq, target))


def last_occurrence_search(arr: Sequence[int], target: int) -> int:
    """Return rightmost index of `target` in ascending sorted `arr`, or -1."""
    seq = validate_sequence_container(arr)
    validate_int_scalar(target)
    return int(load_native_module("last_occurrence_search").last_occurrence_search(seq, target))


def lower_bound(arr: Sequence[int], target: int) -> int:
    """Return first index i in ascending `arr` with `arr[i] >= target`, or len(arr)."""
    seq = validate_sequence_container(arr)
    validate_int_scalar(target)
    return int(load_native_module("lower_bound").lower_bound(seq, target))


def upper_bound(arr: Sequence[int], target: int) -> int:
    """Return first index i in ascending `arr` with `arr[i] > target`, or len(arr)."""
    seq = validate_sequence_container(arr)
    validate_int_scalar(target)
    return int(load_native_module("upper_bound").upper_bound(seq, target))


def rotated_array_search(arr: Sequence[int], target: int) -> int:
    """Return index of `target` in rotated sorted `arr`, or -1."""
    seq = validate_sequence_container(arr)
    validate_int_scalar(target)
    return int(load_native_module("rotated_array_search").rotated_array_search(seq, target))


def nearly_sorted_array_search(arr: Sequence[int], target: int) -> int:
    """Return index of `target` in nearly-sorted (±1 offset) `arr`, or -1."""
    seq = validate_sequence_container(arr)
    validate_int_scalar(target)
    return int(load_native_module("nearly_sorted_array_search").nearly_sorted_array_search(seq, target))


def sorted_matrix_search(matrix: Sequence[Sequence[int]], target: int) -> Tuple[int, int]:
    """Return `(row, col)` of `target` in row/col-sorted `matrix`, or `(-1, -1)`."""
    mat = validate_matrix(matrix)
    validate_int_scalar(target)
    res = load_native_module("sorted_matrix_search").sorted_matrix_search(mat, target)
    return (int(res[0]), int(res[1]))


__all__ = [
    "linear_search",
    "sentinel_linear_search",
    "binary_search",
    "binary_search_iterative",
    "binary_search_recursive",
    "jump_search",
    "interpolation_search",
    "exponential_search",
    "fibonacci_search",
    "ternary_search",
    "uniform_binary_search",
    "meta_binary_search",
    "galloping_search",
    "block_search",
    "first_occurrence_search",
    "last_occurrence_search",
    "lower_bound",
    "upper_bound",
    "rotated_array_search",
    "nearly_sorted_array_search",
    "sorted_matrix_search",
]
