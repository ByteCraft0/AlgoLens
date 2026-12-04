"""AlgoLens Standalone Python 3 Algorithm Library (v1.2.2)."""

from . import contracts, searching, sorting, two_pointers
from .contracts import AlgoLensError

__version__ = "1.2.2"

__all__ = [
    "__version__",
    "AlgoLensError",
    "contracts",
    "sorting",
    "searching",
    "two_pointers",
]
