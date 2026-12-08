"""Standalone Python 3 unit & contract-fixture test suite for algolens."""

from __future__ import annotations

import concurrent.futures
import contextlib
import io
import json
import sys
import unittest
from pathlib import Path

PY_LIB_ROOT = Path(__file__).resolve().parents[1]
REPO_ROOT = Path(__file__).resolve().parents[3]
if str(PY_LIB_ROOT) not in sys.path:
    sys.path.insert(0, str(PY_LIB_ROOT))

import algolens  # noqa: E402
from algolens import AlgoLensError, searching, sorting, two_pointers  # noqa: E402

FIXTURES_PATH = REPO_ROOT / "libraries" / "contracts" / "fixtures.json"
CONTRACTS_PATH = REPO_ROOT / "libraries" / "contracts" / "algorithms.json"


class TestAlgoLensPythonLibrary(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        with FIXTURES_PATH.open("r", encoding="utf-8") as fh:
            cls.fixtures = json.load(fh)
        with CONTRACTS_PATH.open("r", encoding="utf-8") as fh:
            cls.contracts = json.load(fh)

    def test_import_produces_no_stdout(self) -> None:
        buf = io.StringIO()
        with contextlib.redirect_stdout(buf):
            import importlib
            importlib.reload(algolens)
        self.assertEqual(buf.getvalue(), "")
        self.assertEqual(algolens.__version__, "5.0.0")

    def test_sliding_window_fixtures(self):
        for entry in self.contracts["algorithms"]:
            if entry["category"] == "sliding-window":
                name = entry["publicApi"]["python"].split(".")[-1]
                for case in self.fixtures["slidingWindow"][entry["id"]]["invalid"]:
                    with self.assertRaises(ValueError):
                        getattr(algolens.sliding_window, name)(*case["args"])
                for case in self.fixtures["slidingWindow"][entry["id"]]["valid"]:
                    with self.subTest(algorithm=name, case=case["name"]):
                        self.assertEqual(getattr(algolens.sliding_window, name)(*case["args"]), case["expected"])

    def test_strings_fixtures(self):
        for entry in self.contracts["algorithms"]:
            if entry["category"] == "strings":
                name = entry["publicApi"]["python"].split(".")[-1]
                for case in self.fixtures["strings"][entry["id"]]["invalid"]:
                    with self.assertRaises(ValueError):
                        getattr(algolens.strings, name)(*case["args"])
                for case in self.fixtures["strings"][entry["id"]]["valid"]:
                    with self.subTest(algorithm=name, case=case["name"]):
                        expected = case["expected"]
                        if isinstance(expected, dict) and "isPeriodic" in expected:
                            expected = {("is_periodic" if k == "isPeriodic" else k): v for k, v in expected.items()}
                        self.assertEqual(getattr(algolens.strings, name)(*case["args"]), expected)

    def test_contract_public_api_inventory(self) -> None:
        self.assertEqual(len(self.contracts["algorithms"]), 184)
        for entry in self.contracts["algorithms"]:
            mod_path, fn_name = entry["publicApi"]["python"].rsplit(".", 1)
            pkg = {
                "algolens.sliding_window": algolens.sliding_window,
                "algolens.strings": algolens.strings,
                "algolens.data_structures": algolens.data_structures,
                "algolens.trees_hashing": algolens.trees_hashing,
                "algolens.graphs": algolens.graphs,
                "algolens.advanced": algolens.advanced,
                "algolens.sorting": sorting,
                "algolens.searching": searching,
                "algolens.two_pointers": two_pointers,
            }[mod_path]
            self.assertTrue(callable(getattr(pkg, fn_name)), f"Missing {entry['publicApi']['python']}")

    def test_all_25_sorting_fixtures(self) -> None:
        for algo_id, spec in self.fixtures["sorting"].items():
            fn_name = "tim_sort" if algo_id == "tim-sort" else algo_id.replace("-", "_")
            fn = getattr(sorting, fn_name)
            for case in spec["valid"]:
                with self.subTest(algo=algo_id, case=case["name"]):
                    arr = list(case["input"])
                    out = fn(arr)
                    self.assertIs(out, arr)
                    self.assertEqual(arr, case["expected"])
                    # Repeated invocation stability/idempotence
                    fn(arr)
                    self.assertEqual(arr, case["expected"])
            for inv in spec.get("invalid", []):
                with self.subTest(algo=algo_id, invalid=inv["name"]):
                    if "bucketCount" in inv:
                        with self.assertRaises(AlgoLensError):
                            fn(list(inv["input"]), bucket_count=inv["bucketCount"])
                    else:
                        with self.assertRaises(AlgoLensError):
                            fn(list(inv["input"]))

        with self.assertRaises(TypeError):
            sorting.merge_sort("not-a-list")  # type: ignore[arg-type]
        with self.assertRaises(TypeError):
            sorting.bubble_sort([1, True, 3])  # type: ignore[list-item]
        with self.assertRaises(AlgoLensError):
            sorting.radix_sort([1, 2], base=1)

    def test_all_20_searching_fixtures(self) -> None:
        self.assertIs(searching.binary_search, searching.binary_search_iterative)
        for algo_id, spec in self.fixtures["searching"].items():
            fn_name = algo_id.replace("-", "_")
            fn = getattr(searching, fn_name)
            for case in spec["valid"]:
                with self.subTest(algo=algo_id, case=case["name"]):
                    if spec["kind"] == "matrix":
                        mat = [list(r) for r in case["matrix"]]
                        snap = [list(r) for r in mat]
                        got = fn(mat, case["target"])
                        self.assertEqual(list(got), case["expected"])
                        self.assertEqual(mat, snap)
                    else:
                        arr = list(case["arr"])
                        snap = list(arr)
                        got = fn(arr, case["target"])
                        if "anyOf" in case:
                            self.assertIn(got, case["anyOf"])
                        else:
                            self.assertEqual(got, case["expected"])
                        self.assertEqual(arr, snap)
            for inv in spec.get("invalid", []):
                with self.subTest(algo=algo_id, invalid=inv["name"]):
                    with self.assertRaises(AlgoLensError):
                        fn(inv["matrix"], inv["target"])

        with self.assertRaises(AlgoLensError):
            searching.jump_search([1, 2, 3], 2, block_size=-1)
        with self.assertRaises(AlgoLensError):
            searching.block_search([1, 2, 3], 2, block_size=-1)

    def test_all_14_two_pointer_fixtures(self) -> None:
        tp = self.fixtures["twoPointers"]
        for c in tp["pair-with-target-sum"]["valid"]:
            arr = list(c["arr"])
            self.assertEqual(list(two_pointers.pair_with_target_sum(arr, c["target"])), c["expected"])
            self.assertEqual(arr, c["arr"])

        for c in tp["container-with-most-water"]["valid"]:
            self.assertEqual(two_pointers.container_with_most_water(c["arr"]), c["expected"])
        for inv in tp["container-with-most-water"]["invalid"]:
            with self.assertRaises(AlgoLensError):
                two_pointers.container_with_most_water(inv["arr"])

        for c in tp["trapping-rain-water"]["valid"]:
            self.assertEqual(two_pointers.trapping_rain_water(c["arr"]), c["expected"])
        for inv in tp["trapping-rain-water"]["invalid"]:
            with self.assertRaises(AlgoLensError):
                two_pointers.trapping_rain_water(inv["arr"])

        for c in tp["reverse-array"]["valid"]:
            arr = list(c["arr"])
            two_pointers.reverse_array(arr)
            self.assertEqual(arr, c["expected"])

        for c in tp["sorted-squares"]["valid"]:
            arr = list(c["arr"])
            self.assertEqual(two_pointers.sorted_squares(arr), c["expected"])
            self.assertEqual(arr, c["arr"])

        for c in tp["remove-duplicates-sorted-array"]["valid"]:
            arr = list(c["arr"])
            k = two_pointers.remove_duplicates_sorted_array(arr)
            self.assertEqual(k, c["expectedLen"])
            self.assertEqual(arr[:k], c["expectedPrefix"])

        for c in tp["remove-element"]["valid"]:
            arr = list(c["arr"])
            k = two_pointers.remove_element(arr, c["target"])
            self.assertEqual(k, c["expectedLen"])
            self.assertEqual(arr[:k], c["expectedPrefix"])

        for c in tp["move-zeroes"]["valid"]:
            arr = list(c["arr"])
            two_pointers.move_zeroes(arr)
            self.assertEqual(arr, c["expected"])

        for c in tp["merge-two-sorted-arrays"]["valid"]:
            self.assertEqual(two_pointers.merge_two_sorted_arrays(c["a"], c["b"]), c["expected"])

        for c in tp["intersection-sorted-arrays"]["valid"]:
            self.assertEqual(two_pointers.intersection_sorted_arrays(c["a"], c["b"]), c["expected"])

        for c in tp["three-sum"]["valid"]:
            arr = list(c["arr"])
            self.assertEqual(two_pointers.three_sum(arr, c["target"]), c["expected"])
            self.assertEqual(arr, c["arr"])

        for c in tp["four-sum"]["valid"]:
            arr = list(c["arr"])
            self.assertEqual(two_pointers.four_sum(arr, c["target"]), c["expected"])
            self.assertEqual(arr, c["arr"])

        for c in tp["dutch-national-flag"]["valid"]:
            arr = list(c["arr"])
            two_pointers.dutch_national_flag(arr)
            self.assertEqual(arr, c["expected"])
        for inv in tp["dutch-national-flag"]["invalid"]:
            with self.assertRaises(AlgoLensError):
                two_pointers.dutch_national_flag(list(inv["arr"]))

        for c in tp["partition-array"]["valid"]:
            arr = list(c["arr"])
            b = two_pointers.partition_array(arr, c["pivot"])
            self.assertEqual(b, c["expectedBoundary"])
            self.assertTrue(all(x < c["pivot"] for x in arr[:b]))
            self.assertTrue(all(x >= c["pivot"] for x in arr[b:]))

    def test_concurrent_invocations(self) -> None:
        def work(idx: int) -> int:
            arr = [9, 3, 7, 1, 5, idx]
            sorting.merge_sort(arr)
            return searching.binary_search_iterative(arr, idx)

        with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
            results = list(pool.map(work, [2, 4, 6, 8, 10, 12]))
        for idx, pos in zip([2, 4, 6, 8, 10, 12], results):
            self.assertGreaterEqual(pos, 0)
            self.assertLess(pos, 6)


if __name__ == "__main__":
    unittest.main(verbosity=2)
