# Python 3 Algorithm Implementations (`implementations/python/`)

Contains **59 standalone Python 3 implementations** (`25` sorting + `20` searching + `14` two-pointer algorithms) relying exclusively on the Python standard library (zero external packages, zero built-in `.sort()` / `sorted()` shortcuts inside sorting implementations).

## Guidelines
- Follow readable PEP 8 naming and indentation conventions.
- Focus on clean, explicit algorithmic logic rather than standard-library shortcuts that mask the algorithm being taught.
- Avoid browser or visualization dependencies.

## Execution & Verification

Syntax-check all 59 files without emitting `__pycache__`:

```bash
python -B -m py_compile implementations/python/*.py
```

Import and execute any module directly in Python 3:

```bash
python -B -c "from implementations.python.bubble_sort import bubble_sort; print(bubble_sort([64, 34, 25, 12, 22, 11, 90]))"
```

Run full multi-case parity verification across all 59 Python modules:

```bash
node scripts/verify-algorithms.mjs
```

## Notes
- Extracted and verified in Phase 02.2.1 (`v1.2.1`).
- Use `python -B` when running local checks so `.pyc` / `__pycache__/` artifacts are not generated in the source tree.
