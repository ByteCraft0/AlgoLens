# AlgoLens JavaScript ESM Library (`@algolens/native-js`)

Standalone Node.js ESM library exposing all **59** AlgoLens algorithms with zero React, DOM, Vite, or Monaco dependencies.

## Usage

```javascript
import { mergeSort, binarySearchIterative, threeSum } from './libraries/javascript/src/index.js';
```

Or via subpath exports (`./sorting`, `./searching`, `./two-pointers`, `./contracts`).

## Run Tests, Example & Benchmark

```bash
node --test libraries/javascript/tests/algolens.test.mjs
node libraries/javascript/examples/basic_usage.mjs
node libraries/javascript/benchmarks/benchmark.mjs
```
