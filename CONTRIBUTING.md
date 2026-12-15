# Contributing to AlgoLens

Thank you for your interest in contributing to **AlgoLens**!

AlgoLens follows a **hybrid development model**:
- Application infrastructure, visualization canvas, and UI shell are AI-assisted.
- Data structures, algorithmic implementations, and adapters are human-led to foster genuine understanding.

---

## Code of Conduct & Ground Rules

1. **Deterministic Execution:** Any proposed algorithm adapter must strictly output deterministic execution frames conforming to `src/engine/types.js`.
2. **Multi-Language Parity:** Whenever an algorithm is integrated, provide implementations across all five supported languages:
   - JavaScript (ES Modules)
   - Python 3 (with typing annotations)
   - C++ (modern C++17/C++20)
   - C (C99/C11 with memory management)
   - Java (Java 17+ LTS)
3. **Strict Verification:** All contributions must pass `npm run lint`, `npm run test`, and `npm run build` with zero warnings before being merged.

---

## Step-by-Step Contribution Process

1. **Fork & Branch:** Create a feature branch named after your topic (e.g. `feature/phase-01-bubble-sort`).
2. **Implement Algorithm Code:** Add standalone source implementations to `implementations/<lang>/`.
3. **Build Algorithm Adapter:** Create an adapter adhering to the specification in [docs/ALGORITHM_INTEGRATION_GUIDE.md](docs/ALGORITHM_INTEGRATION_GUIDE.md).
4. **Register Adapter:** Add the adapter to `src/algorithms/registry.js`.
5. **Write Unit Tests:** Add automated tests in `src/tests/` verifying step generation and bounds.
6. **Verify Locally:**
   ```bash
   npm run lint
   npm run test
   npm run build
   ```
7. **Submit Pull Request:** Detail the algorithm, complexity breakdown, and verification outputs.

## Development and review

See [getting started](docs/GETTING_STARTED.md). Use small focused branches, preserve canonical C references unless a reviewed correction is intended, and test invalid inputs and deterministic replay. For native changes run `npm run verify:native`; for runtime changes review the isolation model and run relevant strict/browser checks. Do not commit local env files, credentials, database dumps, logs or private screenshots. Never run destructive tests on production. Include third-party asset provenance and licenses. Documentation-only changes should validate links and whitespace. Historical warning-free goals are not a claim that the current test output has no warnings.
