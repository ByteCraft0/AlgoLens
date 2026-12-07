"""AlgoLens Standalone Python 3 Algorithm Library (v3.0.0)."""

from . import contracts, data_structures, searching, sliding_window, sorting, strings, trees_hashing, two_pointers
from .contracts import AlgoLensError

__version__ = "3.0.0"

__all__ = [
    "__version__",
    "AlgoLensError",
    "contracts",
    "data_structures",
    "sorting",
    "searching",
    "sliding_window",
    "strings",
    "trees_hashing",
    "two_pointers",
]
