# AlgoLens Python 3 Package (`algolens`)

Standalone Python 3 package exposing all **59** AlgoLens algorithms with zero runtime dependencies.

## Usage

```python
from algolens.sorting import merge_sort
from algolens.searching import binary_search_iterative, lower_bound
from algolens.two_pointers import three_sum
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
