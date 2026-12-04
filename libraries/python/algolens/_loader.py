"""Internal lazy loader for native implementations under implementations/python/."""

from __future__ import annotations

import importlib.util
from pathlib import Path
from types import ModuleType
from typing import Dict

_MODULE_CACHE: Dict[str, ModuleType] = {}


def _find_python_impl_dir() -> Path:
    here = Path(__file__).resolve()
    bundled = here.parent / "_implementations"
    if bundled.is_dir():
        return bundled
    for parent in here.parents:
        candidate = parent / "implementations" / "python"
        if candidate.is_dir():
            return candidate
    raise FileNotFoundError(
        "Unable to locate AlgoLens native Python directory 'implementations/python'."
    )


def load_native_module(module_stem: str) -> ModuleType:
    """Load an algorithm module from implementations/python/<module_stem>.py without executing __main__."""
    if module_stem in _MODULE_CACHE:
        return _MODULE_CACHE[module_stem]

    impl_dir = _find_python_impl_dir()
    file_path = impl_dir / f"{module_stem}.py"
    if not file_path.is_file():
        raise FileNotFoundError(f"Native Python implementation missing: {file_path}")

    spec = importlib.util.spec_from_file_location(
        f"algolens._native.{module_stem}", str(file_path)
    )
    if spec is None or spec.loader is None:
        raise ImportError(f"Could not create module spec for {file_path}")

    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    _MODULE_CACHE[module_stem] = module
    return module
