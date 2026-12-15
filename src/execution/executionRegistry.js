/**
 * @file executionRegistry.js
 * Maps validated language IDs to their local execution adapters.
 */

export function createExecutionRegistry({
  jsAdapter,
  pythonAdapter,
  cAdapter,
  cppAdapter,
  javaAdapter,
} = {}) {
  const adapters = new Map();
  if (jsAdapter) adapters.set('js-subset', jsAdapter);
  if (pythonAdapter) adapters.set('python', pythonAdapter);
  if (cAdapter) adapters.set('c', cAdapter);
  if (cppAdapter) adapters.set('cpp', cppAdapter);
  if (javaAdapter) adapters.set('java', javaAdapter);

  function getAdapter(languageId) {
    return adapters.get(languageId) || null;
  }

  function hasAdapter(languageId) {
    return adapters.has(languageId);
  }

  function disposeAll() {
    const seen = new Set();
    const failures = [];

    for (const [languageId, adapter] of adapters.entries()) {
      if (adapter && !seen.has(adapter)) {
        seen.add(adapter);

        try {
          adapter.dispose?.();
        } catch {
          failures.push({
            languageId,
            error: 'Adapter disposal failed.',
          });
        }
      }
    }

    adapters.clear();

    return {
      ok: failures.length === 0,
      disposedCount: seen.size,
      failures,
    };
  }

  return {
    getAdapter,
    hasAdapter,
    disposeAll,
  };
}
