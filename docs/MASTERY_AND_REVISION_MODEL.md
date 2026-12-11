# Mastery and Revision Model

## Mastery States
1. `not_attempted`: No recorded challenge attempts.
2. `introduced`: First attempt(s) recorded without a solved challenge yet.
3. `practicing`: At least 1 unique challenge solved or >= 2 attempts.
4. `developing`: >= 1 independent solve and >= 2 unique challenges solved.
5. `demonstrated`: >= 3 unique independent solves (or >= 2 independent + >= 3 total unique solved) with recent activity.
6. `revision_recommended`: Recent incorrect response after mastery, repeated mistakes without a solve, or >= 14 days elapsed since last attempt.

## Anti-Inflation & Integrity Rules
- **Unique challenge deduplication**: Repeating the same `challengeId` multiple times cannot inflate `uniqueIndependentCorrect`.
- **No passive mastery**: Visiting an algorithm workspace or reading Learn mode never grants mastery.
- **No hint penalty**: Guided solves (`hintsUsed > 0`) are tracked separately from independent solves (`hintsUsed === 0`) without punitive deductions.
- **Local-day semantics**: Revision intervals (`1d, 3d, 7d, 14d`) and attempt dates use `getLocalDateKey()` from `storageService.js`.
