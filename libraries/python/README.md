# AlgoLens Python 3 Package (`algolens`)

Standalone Python 3 package exposing all **89** AlgoLens algorithms with zero runtime dependencies.

## Usage

```python
from algolens.sorting import merge_sort
from algolens.searching import binary_search_iterative, lower_bound
from algolens.two_pointers import three_sum
from algolens.strings import knuth_morris_pratt, manachers_algorithm
```

## Run Directly from Repository Checkout

```bash
PYTHONPATH=libraries/python python -B libraries/python/examples/basic_usage.py
PYTHONPATH=libraries/python python -B -m unittest discover -s libraries/python/tests -v
PYTHONPATH=libraries/python python -B libraries/python/benchmarks/benchmark_py.py
```

## Editable Local Install (Optional)

```bash
python -m pip install --no-build-isolation --no-deps -e libraries/python
```

## Build a portable wheel

From the repository root, run `node scripts/package-native-libraries.mjs <output-directory>`.
The script stages the educational implementations and contract data, builds the wheel, and
tests it in a temporary virtual environment. Install the resulting
`algolens-1.4.0-py3-none-any.whl` with `python -m pip install <path-to-wheel>`.

## Phase 02.3 sliding windows

Import `sliding_window` from `algolens`. See the [API reference](../../docs/NATIVE_LIBRARY_API_REFERENCE.md).
