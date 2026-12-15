/**
 * Project-specific, synchronous-persistence autosave coordinator.
 *
 * Timers are isolated by project identity. Each scheduled callback
 * must retain ownership of its pending entry before writing.
 */

export function createProjectAutosave({
  save,
  onResult = () => {},
  delayMs = 400,
  schedule = setTimeout,
  unschedule = clearTimeout,
} = {}) {
  if (typeof save !== 'function') {
    throw new TypeError('A project save function is required.');
  }

  const pending = new Map();

  let disposed = false;

  function normalizeFailure(error) {
    return {
      ok: false,
      error: error instanceof Error
        ? error.message
        : 'Unable to persist project.',
    };
  }

  function persist(project, reason) {
    let result;

    try {
      result = save(project);

      if (!result || typeof result.ok !== 'boolean') {
        result = normalizeFailure(
          new Error('Invalid project persistence result.')
        );
      }
    } catch (error) {
      result = normalizeFailure(error);
    }

    onResult({
      project,
      projectId: project.id,
      reason,
      result,
    });

    return result;
  }

  function cancel(projectId) {
    const entry = pending.get(projectId);

    if (!entry) return false;

    // Revoke ownership before clearing the timer.
    pending.delete(projectId);

    unschedule(entry.timer);

    return true;
  }

  function cancelAll() {
    const ids = [...pending.keys()];

    for (const id of ids) {
      cancel(id);
    }

    return ids.length;
  }

  function enqueue(project) {
    if (disposed || !project?.id) return false;

    cancel(project.id);

    const entry = {
      project,
      timer: null,
    };

    pending.set(project.id, entry);

    entry.timer = schedule(() => {
      if (
        disposed ||
        pending.get(project.id) !== entry
      ) return;

      pending.delete(project.id);

      persist(entry.project, 'autosave');
    }, delayMs);

    return true;
  }

  function saveNow(project, reason = 'manual') {
    if (disposed || !project?.id) {
      return {
        ok: false,
        error: 'Project autosave coordinator is unavailable.',
      };
    }

    cancel(project.id);

    return persist(project, reason);
  }

  function flush(projectId) {
    if (disposed) return null;

    const entry = pending.get(projectId);

    if (!entry) return null;

    cancel(projectId);

    return persist(entry.project, 'flush');
  }

  function flushAll() {
    if (disposed) return [];

    const results = [];

    for (const id of [...pending.keys()]) {
      results.push({
        projectId: id,
        result: flush(id),
      });
    }

    return results;
  }

  function getPending(projectId) {
    return pending.get(projectId)?.project || null;
  }

  function dispose({ flushPending = false } = {}) {
    if (disposed) return [];

    const results = flushPending ? flushAll() : [];

    disposed = true;

    cancelAll();

    return results;
  }

  return {
    enqueue,
    saveNow,
    cancel,
    cancelAll,
    flush,
    flushAll,
    getPending,
    getPendingCount: () => pending.size,
    isDisposed: () => disposed,
    dispose,
  };
}
