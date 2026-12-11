# Learning Challenge Architecture

## Versioned Challenge Contract (`CHALLENGE_CONTRACT_VERSION = 1`)
Every P04 and P05 challenge conforms to:
- `id`: Stable unique string identifier
- `version`: `1`
- `algorithmId`: Canonical curriculum ID (or `sys-*` for P05 systems labs)
- `categoryKey`: One of the 10 curriculum category keys or `'systems'`
- `type`: `'prediction' | 'debugging' | 'concept' | 'complexity'`
- `difficulty`: `'beginner' | 'intermediate' | 'advanced'`
- `learningObjective`: Concise pedagogical goal
- `question`: Prompt text
- `answerFormat`: `'single-choice' | 'multi-select' | 'true-false' | 'numeric' | 'ordering' | 'line-select' | 'line-and-fix'`
- `validationRule`: Format-specific expected answer
- `hints`: Array of 4 progressive hints (`Conceptual Direction`, `Algorithm Principle`, `Detailed Reasoning`, `Full Explanation`)
- `explanation`: Full post-submission explanation

## Lazy Question Bank Loading
Category concept banks (`src/learning/banks/concept/*.js`), `debuggingBank.js`, `complexityBank.js`, and `systemsLabBank.js` are dynamically `import()`ed on demand via `questionBankLoader.js` and cached in memory. None are bundled into the initial startup JS chunk.
