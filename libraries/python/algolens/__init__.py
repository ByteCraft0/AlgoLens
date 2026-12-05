"""AlgoLens Standalone Python 3 Algorithm Library (v1.3.0)."""

from . import contracts, searching, sliding_window, sorting, two_pointers
from .contracts import AlgoLensError

__version__ = "1.3.0"

__all__ = [
    "__version__",
    "AlgoLensError",
    "contracts",
    "sorting",
    "searching",
    "sliding_window",
    "two_pointers",
]
