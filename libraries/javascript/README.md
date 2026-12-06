# AlgoLens JavaScript ESM Library (`@algolens/native-js`)

Standalone Node.js ESM library exposing all **89** AlgoLens algorithms with zero React, DOM, Vite, or Monaco dependencies.

## Usage

```javascript
import { mergeSort, binarySearchIterative, threeSum, knuthMorrisPratt } from './libraries/javascript/src/index.js';
```

Or via subpath exports (`./sorting`, `./searching`, `./two-pointers`, `./sliding-window`, `./strings`, `./contracts`).

## Build a portable npm tarball

From the repository root, run `node scripts/package-native-libraries.mjs <output-directory>`.
The script stages the educational implementations and contract data before running
`npm pack` and testing an isolated install. Install the resulting
`algolens-native-js-1.4.0.tgz` with `npm install <path-to-tarball>`, then import from
`@algolens/native-js` or one of its subpaths.

## Run Tests, Example & Benchmark

```bash
node --test libraries/javascript/tests/algolens.test.mjs
node libraries/javascript/examples/basic_usage.mjs
node libraries/javascript/benchmarks/benchmark.mjs
```

## Phase 02.3 sliding windows

Import the named algorithms from `@algolens/native-js/sliding-window`. See the [API reference](../../docs/NATIVE_LIBRARY_API_REFERENCE.md).
