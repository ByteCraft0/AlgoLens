"""Reproducible Python 3 benchmark runner for AlgoLens standalone library."""

from __future__ import annotations

import json
import platform
import statistics
import sys
import time
from pathlib import Path
from typing import Callable, List

PY_LIB_ROOT = Path(__file__).resolve().parents[1]
if str(PY_LIB_ROOT) not in sys.path:
    sys.path.insert(0, str(PY_LIB_ROOT))

import algolens  # noqa: E402
from algolens import searching, sorting, two_pointers  # noqa: E402


def make_distribution(n: int, dist: str) -> List[int]:
    rng = 42
    out: List[int] = [0] * n
    if dist == "sorted":
        for i in range(n):
            out[i] = i
    elif dist == "reverse":
        for i in range(n):
            out[i] = n - i
    elif dist == "duplicates":
        for i in range(n):
            rng = (rng * 1664525 + 1013904223) & 0xFFFFFFFF
            out[i] = rng % 16
    else:
        for i in range(n):
            rng = (rng * 1664525 + 1013904223) & 0xFFFFFFFF
            out[i] = rng % 10000
    return out


def bench_mutating(algo_id: str, category: str, fn: Callable, dist: str, n: int, warmup: int = 2, reps: int = 7) -> dict:
    base = make_distribution(n, dist)
    for _ in range(warmup):
        fn(list(base))
    samples: List[float] = []
    for _ in range(reps):
        work = list(base)
        t0 = time.perf_counter()
        fn(work)
        t1 = time.perf_counter()
        samples.append((t1 - t0) * 1_000_000.0)
    return {
        "id": algo_id,
        "category": category,
        "distribution": dist,
        "n": n,
        "warmup": warmup,
        "reps": reps,
        "min_us": round(min(samples), 3),
        "median_us": round(statistics.median(samples), 3),
        "max_us": round(max(samples), 3),
    }


def bench_readonly(algo_id: str, category: str, fn: Callable, dist: str, n: int, warmup: int = 2, reps: int = 7) -> dict:
    samples: List[float] = []
    for _ in range(warmup):
        fn()
    for _ in range(reps):
        t0 = time.perf_counter()
        fn()
        t1 = time.perf_counter()
        samples.append((t1 - t0) * 1_000_000.0)
    return {
        "id": algo_id,
        "category": category,
        "distribution": dist,
        "n": n,
        "warmup": warmup,
        "reps": reps,
        "min_us": round(min(samples), 3),
        "median_us": round(statistics.median(samples), 3),
        "max_us": round(max(samples), 3),
    }


def main() -> None:
    sorts = [
        ("bubble-sort", sorting.bubble_sort),
        ("insertion-sort", sorting.insertion_sort),
        ("merge-sort", sorting.merge_sort),
        ("quick-sort-lomuto", sorting.quick_sort_lomuto),
        ("heap-sort", sorting.heap_sort),
        ("tim-sort", sorting.tim_sort),
        ("counting-sort", sorting.counting_sort),
    ]
    results = []
    for algo_id, fn in sorts:
        for dist in ("random", "sorted", "reverse", "duplicates"):
            for n in (64, 256, 512):
                results.append(bench_mutating(algo_id, "sorting", fn, dist, n))

    for n in (1024, 8192):
        arr = make_distribution(n, "sorted")
        target = arr[(n * 3) // 4]
        results.append(bench_readonly("linear-search", "searching", lambda a=arr, t=target: searching.linear_search(a, t), "sorted", n))
        results.append(bench_readonly("binary-search-iterative", "searching", lambda a=arr, t=target: searching.binary_search_iterative(a, t), "sorted", n))
        results.append(bench_readonly("lower-bound", "searching", lambda a=arr, t=target: searching.lower_bound(a, t), "sorted", n))

    tp_arr = make_distribution(1024, "random")
    results.append(bench_readonly("container-with-most-water", "two-pointers", lambda: two_pointers.container_with_most_water(tp_arr), "random", 1024))
    results.append(bench_readonly("trapping-rain-water", "two-pointers", lambda: two_pointers.trapping_rain_water(tp_arr), "random", 1024))

    ts_arr = make_distribution(128, "random")
    results.append(bench_readonly("three-sum", "two-pointers", lambda: two_pointers.three_sum(ts_arr, 1500), "random", 128))

    payload = {
        "language": "python3",
        "runtime": platform.python_version(),
        "version": algolens.__version__,
        "units": "us",
        "seed": 42,
        "results": results,
    }
    print(json.dumps(payload, indent=2))


if __name__ == "__main__":
    main()
