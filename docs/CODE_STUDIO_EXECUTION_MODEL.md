# Code Studio Execution Model

## 1. Pipeline

1. **Lexical Analysis** (`tokenize`): Converts source into tokens with 1-based `line` and `column` metadata; rejects forbidden keywords (`class`, `import`, `export`, `async`, `await`, `try`, `catch`, `new`, `this`, `throw`, etc.) and template literals.
2. **Parsing** (`parseTokens`): Builds an AST via recursive descent; rejects forbidden identifiers (`window`, `document`, `globalThis`, `eval`, `Function`, `fetch`, `localStorage`, `indexedDB`, `__proto__`, `constructor`, `prototype`, etc.).
3. **Evaluation** (`executeEducationalProgram`): Traverses the AST with explicit lexical scope chains (`Object.create(null)` variable maps) and immutable per-event snapshots.
4. **Worker Isolation** (`codeStudioWorker.js` / `codeStudioWorkerClient.js`): Executes inside a dedicated Web Worker with an external wall-clock timeout calling `worker.terminate()`.

## 2. Supported Educational JavaScript Subset

- Primitives: numbers, booleans, strings (up to 1024 chars), `null`, `undefined`.
- Declarations: `let`, `const`, `var`, `function`.
- Control flow: `if / else`, `while`, `for`, `break`, `continue`, `return`.
- Data structures: 1D/nested arrays (`[]`, `.length`, `.push()`, `.pop()`, index read/write).
- Built-ins: `console.log(...)`, `Math.{floor, ceil, round, abs, min, max, sqrt, pow}`, `Array.isArray(...)`, optional parsed `INPUT` global.

## 3. Immutable Execution Limits

| Limit | Value |
| --- | --- |
| `MAX_SOURCE_LENGTH` | 12,000 chars |
| `MAX_INPUT_SIZE` | 2,000 chars |
| `MAX_INSTRUCTIONS` | 5,000 steps |
| `MAX_RECURSION_DEPTH` | 48 frames |
| `MAX_ARRAY_SIZE` | 256 elements |
| `MAX_STRING_SIZE` | 1,024 chars |
| `MAX_OUTPUT_LINES` | 200 lines |
| `MAX_TRACE_EVENTS` | 5,000 events |
| `WALL_CLOCK_TIMEOUT_MS` | 3,000 ms |
