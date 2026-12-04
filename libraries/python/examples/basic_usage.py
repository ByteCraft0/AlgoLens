"""Basic usage example for the standalone AlgoLens Python 3 library."""

from __future__ import annotations

import sys
from pathlib import Path

PY_LIB_ROOT = Path(__file__).resolve().parents[1]
if str(PY_LIB_ROOT) not in sys.path:
    sys.path.insert(0, str(PY_LIB_ROOT))

from algolens import AlgoLensError  # noqa: E402
from algolens.searching import binary_search, lower_bound  # noqa: E402
from algolens.sorting import merge_sort, radix_sort  # noqa: E402
from algolens.two_pointers import remove_duplicates_sorted_array, three_sum  # noqa: E402


def main() -> None:
    arr = [38, 27, 43, 3, 9, 82, 10]
    merge_sort(arr)
    print("Sorted:", arr)

    idx = binary_search(arr, 27)
    lb = lower_bound(arr, 28)
    print(f"binary_search(27)={idx}, lower_bound(28)={lb}")

    comp = [1, 1, 2, 2, 5, 5, 9]
    k = remove_duplicates_sorted_array(comp)
    triplets = three_sum([-1, 0, 1, 2, -1, -4], target=0)
    print(f"compacted={comp[:k]}, three_sum={triplets}")

    try:
        radix_sort([5, -1, 2])
    except AlgoLensError as exc:
        print(f"Caught expected error: {exc}")


if __name__ == "__main__":
    main()
