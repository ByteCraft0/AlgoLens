import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
  afterEach,
} from 'vitest';

import {
  createProjectAutosave,
} from '../codestudio/projectAutosave.js';

import {
  createProject,
  listProjects,
  saveProjectWithStatus,
} from '../codestudio/projectStorage.js';

import {
  setActiveAccountScope,
} from '../services/storageService.js';

function snapshot(id, content = 'original') {
  return {
    id,
    name: `Project ${id}`,
    files: [{
      id: `${id}-file`,
      name: 'main.js',
      content,
    }],
  };
}

function setup(overrides = {}) {
  const save = vi.fn(project => ({
    ok: true,
    projects: [project],
  }));

  const onResult = vi.fn();

  const coordinator = createProjectAutosave({
    save,
    onResult,
    ...overrides,
  });

  return { coordinator, save, onResult };
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.clearAllTimers();
  vi.useRealTimers();
  vi.restoreAllMocks();
  setActiveAccountScope(null);
});

describe('Batch 16.4.3B2 - Autosave scheduling', () => {
  it('requires a valid persistence function', () => {
    expect(() => createProjectAutosave())
      .toThrow(/save function/i);
  });

  it('does not save before the debounce delay', () => {
    const { coordinator, save } = setup();

    coordinator.enqueue(snapshot('a'));

    vi.advanceTimersByTime(399);

    expect(save).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);

    expect(save).toHaveBeenCalledTimes(1);
  });

  it('saves the latest snapshot for repeated edits', () => {
    const { coordinator, save } = setup();

    coordinator.enqueue(snapshot('a', 'first'));
    vi.advanceTimersByTime(200);

    coordinator.enqueue(snapshot('a', 'second'));
    vi.advanceTimersByTime(200);

    coordinator.enqueue(snapshot('a', 'third'));

    vi.advanceTimersByTime(400);

    expect(save).toHaveBeenCalledTimes(1);

    expect(save).toHaveBeenCalledWith(
      snapshot('a', 'third')
    );
  });

  it('maintains independent timers for different projects', () => {
    const { coordinator, save } = setup();

    coordinator.enqueue(snapshot('a', 'A'));

    vi.advanceTimersByTime(200);

    coordinator.enqueue(snapshot('b', 'B'));

    vi.advanceTimersByTime(200);

    expect(save).toHaveBeenCalledTimes(1);

    expect(save).toHaveBeenNthCalledWith(
      1, snapshot('a', 'A')
    );

    vi.advanceTimersByTime(200);

    expect(save).toHaveBeenNthCalledWith(
      2, snapshot('b', 'B')
    );
  });

  it('tracks the current pending snapshot', () => {
    const { coordinator } = setup();

    coordinator.enqueue(snapshot('a', 'old'));
    coordinator.enqueue(snapshot('a', 'new'));

    expect(coordinator.getPending('a'))
      .toEqual(snapshot('a', 'new'));

    expect(coordinator.getPendingCount()).toBe(1);

    expect(coordinator.getPending('missing'))
      .toBeNull();

    vi.advanceTimersByTime(400);

    expect(coordinator.getPendingCount()).toBe(0);
  });

  it.each([null, undefined, {}, { id: '' }])(
    'rejects invalid pending project identities',
    project => {
      const { coordinator, save } = setup();

      expect(coordinator.enqueue(project)).toBe(false);

      vi.runAllTimers();

      expect(save).not.toHaveBeenCalled();
    }
  );
});

describe('Batch 16.4.3B2 - Immediate save ownership', () => {
  it('prevents an old autosave from overwriting a manual save', () => {
    const { coordinator, save } = setup();

    coordinator.enqueue(snapshot('a', 'obsolete'));

    const result = coordinator.saveNow(
      snapshot('a', 'manual-current')
    );

    expect(result.ok).toBe(true);

    vi.runAllTimers();

    expect(save).toHaveBeenCalledTimes(1);

    expect(save).toHaveBeenCalledWith(
      snapshot('a', 'manual-current')
    );
  });

  it('invalidates obsolete snapshots before immediate saves', () => {
    const { coordinator, save, onResult } = setup();

    coordinator.enqueue(snapshot('a', 'old'));

    coordinator.saveNow(
      snapshot('a', 'new'),
      'immediate'
    );

    vi.runAllTimers();

    expect(save).toHaveBeenCalledTimes(1);

    expect(onResult).toHaveBeenCalledWith(
      expect.objectContaining({
        projectId: 'a',
        reason: 'immediate',
        project: snapshot('a', 'new'),
      })
    );
  });

  it('does not cancel another projects pending autosave', () => {
    const { coordinator, save } = setup();

    coordinator.enqueue(snapshot('a', 'pending A'));
    coordinator.enqueue(snapshot('b', 'pending B'));

    coordinator.saveNow(snapshot('a', 'manual A'));

    expect(coordinator.getPendingCount()).toBe(1);

    vi.runAllTimers();

    expect(save).toHaveBeenCalledTimes(2);

    expect(save).toHaveBeenNthCalledWith(
      2, snapshot('b', 'pending B')
    );
  });

  it('allows new autosaves after a manual save', () => {
    const { coordinator, save } = setup();

    coordinator.saveNow(snapshot('a', 'manual'));

    coordinator.enqueue(snapshot('a', 'new edit'));

    vi.runAllTimers();

    expect(save).toHaveBeenCalledTimes(2);

    expect(save).toHaveBeenLastCalledWith(
      snapshot('a', 'new edit')
    );
  });
});

describe('Batch 16.4.3B2 - Stale timer isolation', () => {
  function uncontrolledTimers() {
    const callbacks = [];

    const { coordinator, save } = setup({
      schedule: vi.fn(callback => {
        callbacks.push(callback);
        return callbacks.length - 1;
      }),
      unschedule: vi.fn(),
    });

    return { coordinator, save, callbacks };
  }

  it('ignores a superseded timer even if invoked manually', () => {
    const {
      coordinator, save, callbacks,
    } = uncontrolledTimers();

    coordinator.enqueue(snapshot('a', 'obsolete'));
    coordinator.enqueue(snapshot('a', 'current'));

    callbacks[0]();

    expect(save).not.toHaveBeenCalled();

    callbacks[1]();

    expect(save).toHaveBeenCalledTimes(1);

    expect(save).toHaveBeenCalledWith(
      snapshot('a', 'current')
    );
  });

  it('ignores cancelled callbacks after immediate saves', () => {
    const {
      coordinator, save, callbacks,
    } = uncontrolledTimers();

    coordinator.enqueue(snapshot('a', 'obsolete'));
    coordinator.saveNow(snapshot('a', 'current'));

    callbacks[0]();

    expect(save).toHaveBeenCalledTimes(1);
  });

  it('does not resurrect deleted projects through obsolete timers', () => {
    const {
      coordinator, save, callbacks,
    } = uncontrolledTimers();

    coordinator.enqueue(snapshot('deleted'));

    expect(coordinator.cancel('deleted')).toBe(true);

    callbacks[0]();

    expect(save).not.toHaveBeenCalled();
  });

  it('invalidates every callback during scope changes', () => {
    const {
      coordinator, save, callbacks,
    } = uncontrolledTimers();

    coordinator.enqueue(snapshot('a'));
    coordinator.enqueue(snapshot('b'));

    expect(coordinator.cancelAll()).toBe(2);

    callbacks.forEach(callback => callback());

    expect(save).not.toHaveBeenCalled();
    expect(coordinator.getPendingCount()).toBe(0);
  });

  it('ignores repeated invocations of an already completed callback', () => {
    const {
      coordinator, save, callbacks,
    } = uncontrolledTimers();

    coordinator.enqueue(snapshot('a'));

    callbacks[0]();
    callbacks[0]();

    expect(save).toHaveBeenCalledTimes(1);
  });
});

describe('Batch 16.4.3B2 - Flush and cleanup', () => {
  it('flushes a project exactly once', () => {
    const { coordinator, save, onResult } = setup();

    coordinator.enqueue(snapshot('a'));

    expect(coordinator.flush('a').ok).toBe(true);

    vi.runAllTimers();

    expect(save).toHaveBeenCalledTimes(1);

    expect(onResult).toHaveBeenCalledWith(
      expect.objectContaining({
        reason: 'flush',
        projectId: 'a',
      })
    );

    expect(coordinator.flush('a')).toBeNull();
  });

  it('flushes all projects without leaving obsolete callbacks', () => {
    const { coordinator, save } = setup();

    coordinator.enqueue(snapshot('a'));
    coordinator.enqueue(snapshot('b'));

    const results = coordinator.flushAll();

    expect(results.map(r => r.projectId))
      .toEqual(['a', 'b']);

    expect(results.every(r => r.result.ok)).toBe(true);

    expect(coordinator.getPendingCount()).toBe(0);

    vi.runAllTimers();

    expect(save).toHaveBeenCalledTimes(2);
  });

  it('returns false when cancelling nonexistent work', () => {
    const { coordinator } = setup();

    expect(coordinator.cancel('missing')).toBe(false);
  });

  it('disposes without flushing by default', () => {
    const { coordinator, save } = setup();

    coordinator.enqueue(snapshot('a'));

    expect(coordinator.dispose()).toEqual([]);

    vi.runAllTimers();

    expect(save).not.toHaveBeenCalled();
    expect(coordinator.isDisposed()).toBe(true);
    expect(coordinator.getPendingCount()).toBe(0);
  });

  it('supports explicit flushing before disposal', () => {
    const { coordinator, save } = setup();

    coordinator.enqueue(snapshot('a'));
    coordinator.enqueue(snapshot('b'));

    expect(
      coordinator.dispose({ flushPending: true })
    ).toHaveLength(2);

    vi.runAllTimers();

    expect(save).toHaveBeenCalledTimes(2);
    expect(coordinator.isDisposed()).toBe(true);
  });

  it('rejects future persistence after disposal', () => {
    const { coordinator, save } = setup();

    coordinator.dispose();

    expect(coordinator.enqueue(snapshot('a')))
      .toBe(false);

    expect(coordinator.saveNow(snapshot('a')).ok)
      .toBe(false);

    expect(coordinator.flush('a')).toBeNull();
    expect(coordinator.flushAll()).toEqual([]);
    expect(coordinator.dispose()).toEqual([]);

    expect(save).not.toHaveBeenCalled();
  });
});

describe('Batch 16.4.3B2 - Persistence failure reporting', () => {
  it('preserves failed project snapshots in result notifications', () => {
    const save = vi.fn(() => ({
      ok: false,
      error: 'Storage quota exceeded',
    }));

    const { coordinator, onResult } = setup({ save });

    const project = snapshot('a', 'unsaved work');

    coordinator.enqueue(project);

    vi.runAllTimers();

    expect(onResult).toHaveBeenCalledWith({
      project,
      projectId: 'a',
      reason: 'autosave',
      result: {
        ok: false,
        error: 'Storage quota exceeded',
      },
    });
  });

  it('normalizes thrown persistence errors', () => {
    const { coordinator } = setup({
      save: () => {
        throw new Error('Synthetic storage failure');
      },
    });

    expect(coordinator.saveNow(snapshot('a')))
      .toEqual({
        ok: false,
        error: 'Synthetic storage failure',
      });
  });

  it('normalizes non-Error persistence exceptions', () => {
    const { coordinator } = setup({
      save: () => {
        throw 'synthetic non-Error failure';
      },
    });

    expect(coordinator.saveNow(snapshot('a')))
      .toEqual({
        ok: false,
        error: 'Unable to persist project.',
      });
  });

  it.each([null, undefined, {}, { ok: 'true' }])(
    'rejects malformed persistence results',
    invalid => {
      const { coordinator } = setup({
        save: () => invalid,
      });

      expect(coordinator.saveNow(snapshot('a')))
        .toMatchObject({
          ok: false,
          error: 'Invalid project persistence result.',
        });
    }
  );

  it('allows retry after failed persistence', () => {
    const save = vi.fn()
      .mockReturnValueOnce({
        ok: false,
        error: 'Temporary quota failure',
      })
      .mockReturnValueOnce({
        ok: true,
      });

    const { coordinator } = setup({ save });

    const project = snapshot('a', 'retain this code');

    expect(coordinator.saveNow(project).ok).toBe(false);
    expect(coordinator.saveNow(project).ok).toBe(true);
  });
});

describe('Batch 16.4.3B2 - Real storage integration', () => {
  it('persists independent project edits without overwriting either project', () => {
    localStorage.clear();

    setActiveAccountScope('autosave-integration');

    const first = createProject({ name: 'First' }).project;
    const second = createProject({ name: 'Second' }).project;

    const coordinator = createProjectAutosave({
      save: saveProjectWithStatus,
    });

    const editedFirst = {
      ...first,
      files: [{
        ...first.files[0],
        content: 'console.log("First edit");',
      }],
    };

    const editedSecond = {
      ...second,
      files: [{
        ...second.files[0],
        content: 'console.log("Second edit");',
      }],
    };

    coordinator.enqueue(editedFirst);
    coordinator.enqueue(editedSecond);

    vi.runAllTimers();

    const saved = listProjects();

    expect(
      saved.find(p => p.id === first.id).files[0].content
    ).toBe('console.log("First edit");');

    expect(
      saved.find(p => p.id === second.id).files[0].content
    ).toBe('console.log("Second edit");');

    coordinator.dispose();
  });

  it('prevents an earlier snapshot from replacing a newer saved version', () => {
    localStorage.clear();

    setActiveAccountScope('autosave-replacement');

    const project = createProject({
      name: 'Replacement',
    }).project;

    const coordinator = createProjectAutosave({
      save: saveProjectWithStatus,
    });

    coordinator.enqueue({
      ...project,
      files: [{
        ...project.files[0],
        content: 'obsolete source',
      }],
    });

    const result = coordinator.saveNow({
      ...project,
      files: [{
        ...project.files[0],
        content: 'latest saved source',
      }],
    });

    expect(result.ok).toBe(true);

    vi.runAllTimers();

    expect(
      listProjects().find(p => p.id === project.id)
        .files[0].content
    ).toBe('latest saved source');

    coordinator.dispose();
  });

  it('prevents cancelled account work from writing into a new account', () => {
    localStorage.clear();

    setActiveAccountScope('autosave-account-a');

    const project = createProject({
      name: 'Private A',
    }).project;

    const coordinator = createProjectAutosave({
      save: saveProjectWithStatus,
    });

    coordinator.enqueue({
      ...project,
      files: [{
        ...project.files[0],
        content: 'private unsaved code',
      }],
    });

    coordinator.cancelAll();

    setActiveAccountScope('autosave-account-b');

    vi.runAllTimers();

    expect(
      listProjects().some(p => p.id === project.id)
    ).toBe(false);

    coordinator.dispose();
  });
});
