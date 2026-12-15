# AlgoLens — Application Reliability & Fault Recovery Report (P07.4)

## 1. Persistence & Storage Recovery

- **Account-Scoped Isolation**: All Developer Studio projects, drafts, bookmarks, learning progress, and activity logs use `getAccountScopedStorageKey(baseKey)` (`::acct:<userId>`).
- **Quota Error Honesty**: `saveProjectWithStatus()` in `src/codestudio/projectStorage.js` catches `QuotaExceededError` and returns `{ ok: false, error }`. `CodeStudioPage.jsx` displays `Save failed — export recommended` and preserves dirty file indicators rather than falsely claiming `Saved locally`.
- **Corrupted JSON Recovery**: `listProjects()` preserves valid records when individual project entries are malformed, and backs up unparseable raw payloads to `${key}::corrupted_backup` before recovering.

## 2. Account Switching & Network Recovery

- **Account Scope Switch**: `CodeStudioPage.jsx` listens to `algolens:storage-updated` (`detail.area === 'scope'`) to cancel active jobs, reset the Python sandbox (`executionController.resetOnAccountChange()`), clear in-memory traces/outputs, and reload the new account's projects.
- **Remote Gateway Fault Tolerance**: `remoteGatewayClient.js` enforces a 20,000 ms request timeout, handles `401/403`, `429` rate limits, malformed JSON, and network interruptions without losing editor content.
- **Error Boundaries**: `LoadingErrorBoundary` (`ContextualLoaders.jsx`) isolates lazy-chunk and route failures with scoped Retry controls.
