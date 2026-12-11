# P07 — Live Code & Time Travel Report

## 1. Overview

P07 introduces **Code Studio** at protected route `/code-studio` (`src/pages/CodeStudioPage.jsx`), combining the existing lazy-loaded offline `@monaco-editor/react` integration with a deterministic, bounded Educational JavaScript Subset interpreter and time-travel debugger.

## 2. Implemented Capabilities

- **Tokenizer & AST Parser** (`src/codestudio/interpreter/tokenizer.js`, `src/codestudio/interpreter/parser.js`): 1-based line/column tracking, lexical scoping, shadowing, arrays, loops (`for`, `while`, `break`, `continue`), conditionals, functions, recursion, and safe `Math.*` / `console.log` built-ins.
- **Time-Travel Debugger** (`src/codestudio/interpreter/interpreter.js`): Records immutable, frozen snapshots (`TRACE_CONTRACT_VERSION = '1.0.0'`) at every meaningful event so forward stepping, backward stepping, and random timeline scrubbing reconstruct identical historical state.
- **Breakpoints**: Gutter click & keyboard line-number breakpoint toggling, Continue to next breakpoint, Clear All, and automatic trace-stale notification on source/input edits.
- **Call-Depth Stepping**: `Step Over` (`callStack.length <= baseDepth`) and `Step Out` (`callStack.length < baseDepth`) using genuine call-stack depth semantics.
- **Built-in Examples** (`src/codestudio/examples.js`): 12 validated executable examples separate from canonical curriculum files.
- **Local Drafts** (`src/codestudio/draftStorage.js`): Account-scoped, local-only drafts (max 15 drafts, max 12 KB source) with malformed-JSON recovery.
- **Language Honesty**: C99, C++17, Python 3, and Java 17 remain source-viewing only in Code Studio; only the Educational JS Subset is executed in-browser.

## 3. Verification

- Tested in `src/tests/p07CodeStudio.test.js` and `src/tests/p06P07UiAndRoutes.test.jsx`.
