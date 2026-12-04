"""Validation helpers, exception types, and shared contract metadata for AlgoLens Python."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any, Dict, List, Sequence

MAX_COUNTING_RANGE = 10000
MAX_PIGEONHOLE_RANGE = 10000


class AlgoLensError(ValueError):
    """Base domain/validation error raised by AlgoLens library wrappers."""


def _contracts_path() -> Path:
    here = Path(__file__).resolve()
    bundled = here.with_name("algorithms.json")
    if bundled.is_file():
        return bundled
    for parent in here.parents:
        candidate = parent / "libraries" / "contracts" / "algorithms.json"
        if candidate.is_file():
            return candidate
    raise FileNotFoundError("Could not locate libraries/contracts/algorithms.json")


def load_algorithm_contracts() -> Dict[str, Any]:
    """Load the shared 59-algorithm cross-language contract specification."""
    with _contracts_path().open("r", encoding="utf-8") as fh:
        return json.load(fh)


def validate_mutable_int_list(arr: Any, name: str = "arr") -> List[int]:
    if not isinstance(arr, list):
        raise TypeError(f"{name} must be a mutable Python list of ints")
    for x in arr:
        if isinstance(x, bool) or not isinstance(x, int):
            raise TypeError(f"{name} elements must be integers (got {type(x).__name__})")
    return arr


def validate_int_sequence(arr: Any, name: str = "arr") -> Sequence[int]:
    if not isinstance(arr, (list, tuple)):
        raise TypeError(f"{name} must be a list or tuple of ints")
    for x in arr:
        if isinstance(x, bool) or not isinstance(x, int):
            raise TypeError(f"{name} elements must be integers (got {type(x).__name__})")
    return arr


def validate_sequence_container(arr: Any, name: str = "arr") -> Sequence[int]:
    """O(1) container check preserving sublinear O(log n)/O(sqrt(n)) search complexity."""
    if not isinstance(arr, (list, tuple)):
        raise TypeError(f"{name} must be a list or tuple of ints")
    return arr


def validate_int_scalar(value: Any, name: str = "target") -> int:
    if isinstance(value, bool) or not isinstance(value, int):
        raise TypeError(f"{name} must be an integer (got {type(value).__name__})")
    return value


def validate_non_negative_ints(arr: Sequence[int], name: str = "arr") -> None:
    for x in arr:
        if x < 0:
            raise AlgoLensError(f"{name} requires non-negative integers (got {x})")


def validate_range_limit(arr: Sequence[int], max_range: int, algo_name: str) -> None:
    if len(arr) <= 1:
        return
    span = max(arr) - min(arr) + 1
    if span > max_range:
        raise AlgoLensError(
            f"{algo_name} value range {span} exceeds safe library limit {max_range}"
        )


def validate_power_of_two(n: int, algo_name: str) -> None:
    if n > 1 and (n & (n - 1)) != 0:
        raise AlgoLensError(f"{algo_name} requires power-of-two length (got {n})")


def validate_dnf_domain(arr: Sequence[int]) -> None:
    for x in arr:
        if x not in (0, 1, 2):
            raise AlgoLensError(f"dutch_national_flag requires values in {{0, 1, 2}} (got {x})")


def validate_matrix(matrix: Any) -> List[List[int]]:
    if not isinstance(matrix, (list, tuple)):
        raise TypeError("matrix must be a 2D list or tuple of integers")
    if not matrix:
        return []
    first_len = None
    out: List[List[int]] = []
    for row in matrix:
        seq = validate_int_sequence(row, "matrix row")
        if first_len is None:
            first_len = len(seq)
        elif len(seq) != first_len:
            raise AlgoLensError("matrix must be rectangular (uniform row lengths)")
        out.append(list(seq))
    return out
