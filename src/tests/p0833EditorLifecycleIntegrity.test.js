import {
  describe,
  it,
  expect,
  vi,
} from 'vitest';

import {
  createEditorLifecycle,
} from '../codestudio/editorLifecycle.js';

function mockEditor() {
  const callbacks = {};

  const mouseSubscription = {
    dispose: vi.fn(),
  };

  const cursorSubscription = {
    dispose: vi.fn(),
  };

  const disposalSubscription = {
    dispose: vi.fn(),
  };

  const editor = {
    layout: vi.fn(),

    onMouseDown: vi.fn(callback => {
      callbacks.mouse = callback;
      return mouseSubscription;
    }),

    onDidChangeCursorPosition: vi.fn(callback => {
      callbacks.cursor = callback;
      return cursorSubscription;
    }),

    onDidDispose: vi.fn(callback => {
      callbacks.dispose = callback;
      return disposalSubscription;
    }),
  };

  return {
    editor,
    callbacks,
    mouseSubscription,
    cursorSubscription,
    disposalSubscription,
  };
}

function setup() {
  const frames = new Map();

  let nextId = 1;

  const onBreakpoint = vi.fn();
  const onCursorChange = vi.fn();

  const scheduleFrame = vi.fn(callback => {
    const id = nextId++;
    frames.set(id, callback);
    return id;
  });

  const cancelFrame = vi.fn(id => {
    frames.delete(id);
  });

  const lifecycle = createEditorLifecycle({
    onBreakpoint,
    onCursorChange,
    scheduleFrame,
    cancelFrame,
  });

  return {
    lifecycle,
    frames,
    onBreakpoint,
    onCursorChange,
    scheduleFrame,
    cancelFrame,
  };
}

function glyph(line, type = 2) {
  return {
    target: {
      type,
      position: {
        lineNumber: line,
      },
    },
  };
}

describe('Batch 16.4.4B35 - Editor ownership', () => {
  it('starts without an active editor', () => {
    const { lifecycle } = setup();

    expect(lifecycle.getEditor()).toBeNull();

    expect(lifecycle.isCurrent(null))
      .toBe(false);
  });

  it('attaches a valid editor', () => {
    const { lifecycle } = setup();
    const a = mockEditor();

    expect(lifecycle.attach(a.editor))
      .toBe(true);

    expect(lifecycle.getEditor())
      .toBe(a.editor);

    expect(lifecycle.isCurrent(a.editor))
      .toBe(true);
  });

  it('registers one subscription per event', () => {
    const { lifecycle } = setup();
    const a = mockEditor();

    lifecycle.attach(a.editor);

    expect(a.editor.onMouseDown)
      .toHaveBeenCalledTimes(1);

    expect(a.editor.onDidChangeCursorPosition)
      .toHaveBeenCalledTimes(1);

    expect(a.editor.onDidDispose)
      .toHaveBeenCalledTimes(1);
  });

  it('disposes subscriptions on detach', () => {
    const { lifecycle } = setup();
    const a = mockEditor();

    lifecycle.attach(a.editor);
    lifecycle.detach();

    expect(a.mouseSubscription.dispose)
      .toHaveBeenCalledTimes(1);

    expect(a.cursorSubscription.dispose)
      .toHaveBeenCalledTimes(1);

    expect(a.disposalSubscription.dispose)
      .toHaveBeenCalledTimes(1);

    expect(lifecycle.getEditor()).toBeNull();
  });

  it('supports repeated cleanup safely', () => {
    const { lifecycle } = setup();
    const a = mockEditor();

    lifecycle.attach(a.editor);

    lifecycle.detach();
    lifecycle.detach();

    expect(a.mouseSubscription.dispose)
      .toHaveBeenCalledTimes(1);
  });

  it('replaces the previous editor', () => {
    const { lifecycle } = setup();
    const a = mockEditor();
    const b = mockEditor();

    lifecycle.attach(a.editor);
    lifecycle.attach(b.editor);

    expect(a.mouseSubscription.dispose)
      .toHaveBeenCalledTimes(1);

    expect(lifecycle.isCurrent(a.editor))
      .toBe(false);

    expect(lifecycle.isCurrent(b.editor))
      .toBe(true);
  });

  it('invalidates earlier subscriptions when reattaching the same editor', () => {
    const { lifecycle, onBreakpoint } = setup();
    const a = mockEditor();

    lifecycle.attach(a.editor);

    const previousCallback = a.callbacks.mouse;

    lifecycle.attach(a.editor);

    previousCallback(glyph(7));

    expect(onBreakpoint)
      .not.toHaveBeenCalled();

    a.callbacks.mouse(glyph(8));

    expect(onBreakpoint)
      .toHaveBeenCalledExactlyOnceWith(8);
  });

  it('automatically detaches a disposed editor', () => {
    const { lifecycle } = setup();
    const a = mockEditor();

    lifecycle.attach(a.editor);

    a.callbacks.dispose();

    expect(lifecycle.getEditor()).toBeNull();

    expect(a.mouseSubscription.dispose)
      .toHaveBeenCalledTimes(1);
  });

  it('ignores disposal callbacks from obsolete editors', () => {
    const { lifecycle } = setup();
    const a = mockEditor();
    const b = mockEditor();

    lifecycle.attach(a.editor);
    lifecycle.attach(b.editor);

    a.callbacks.dispose();

    expect(lifecycle.getEditor())
      .toBe(b.editor);
  });

  it.each([null, undefined, false, 42, 'editor'])(
    'rejects invalid editor values',
    value => {
      const { lifecycle } = setup();

      expect(lifecycle.attach(value))
        .toBe(false);

      expect(lifecycle.getEditor())
        .toBeNull();
    }
  );
});

describe('Batch 16.4.4B35 - Event isolation', () => {
  it('forwards valid glyph-margin breakpoint events', () => {
    const { lifecycle, onBreakpoint } = setup();
    const a = mockEditor();

    lifecycle.attach(a.editor);

    a.callbacks.mouse(glyph(4));

    expect(onBreakpoint)
      .toHaveBeenCalledExactlyOnceWith(4);
  });

  it('uses the Monaco glyph-margin enum when supplied', () => {
    const { lifecycle, onBreakpoint } = setup();
    const a = mockEditor();

    lifecycle.attach(a.editor, {
      editor: {
        MouseTargetType: {
          GUTTER_GLYPH_MARGIN: 9,
        },
      },
    });

    a.callbacks.mouse(glyph(4, 2));
    a.callbacks.mouse(glyph(5, 9));

    expect(onBreakpoint)
      .toHaveBeenCalledExactlyOnceWith(5);
  });

  it.each([0, -1, 1.5, Infinity, NaN, '2'])(
    'rejects invalid glyph line numbers',
    line => {
      const { lifecycle, onBreakpoint } = setup();
      const a = mockEditor();

      lifecycle.attach(a.editor);

      a.callbacks.mouse(glyph(line));

      expect(onBreakpoint)
        .not.toHaveBeenCalled();
    }
  );

  it('ignores non-glyph mouse events', () => {
    const { lifecycle, onBreakpoint } = setup();
    const a = mockEditor();

    lifecycle.attach(a.editor);

    a.callbacks.mouse(glyph(3, 6));
    a.callbacks.mouse(null);
    a.callbacks.mouse({});

    expect(onBreakpoint)
      .not.toHaveBeenCalled();
  });

  it('forwards valid cursor coordinates', () => {
    const { lifecycle, onCursorChange } = setup();
    const a = mockEditor();

    lifecycle.attach(a.editor);

    a.callbacks.cursor({
      position: {
        lineNumber: 7,
        column: 12,
      },
    });

    expect(onCursorChange)
      .toHaveBeenCalledExactlyOnceWith({
        line: 7,
        column: 12,
      });
  });

  it('rejects malformed cursor coordinates', () => {
    const { lifecycle, onCursorChange } = setup();
    const a = mockEditor();

    lifecycle.attach(a.editor);

    for (const position of [
      null,
      {},
      { lineNumber: 0, column: 1 },
      { lineNumber: 1, column: 0 },
      { lineNumber: 1.5, column: 2 },
      { lineNumber: 1, column: Infinity },
      { lineNumber: '1', column: 2 },
    ]) {
      a.callbacks.cursor({ position });
    }

    expect(onCursorChange)
      .not.toHaveBeenCalled();
  });

  it('ignores obsolete mouse and cursor callbacks', () => {
    const {
      lifecycle,
      onBreakpoint,
      onCursorChange,
    } = setup();

    const a = mockEditor();
    const b = mockEditor();

    lifecycle.attach(a.editor);
    lifecycle.attach(b.editor);

    a.callbacks.mouse(glyph(7));

    a.callbacks.cursor({
      position: {
        lineNumber: 7,
        column: 3,
      },
    });

    expect(onBreakpoint)
      .not.toHaveBeenCalled();

    expect(onCursorChange)
      .not.toHaveBeenCalled();
  });

  it('ignores all callbacks after detachment', () => {
    const {
      lifecycle,
      onBreakpoint,
      onCursorChange,
    } = setup();

    const a = mockEditor();

    lifecycle.attach(a.editor);
    lifecycle.detach();

    a.callbacks.mouse(glyph(1));

    a.callbacks.cursor({
      position: {
        lineNumber: 1,
        column: 1,
      },
    });

    expect(onBreakpoint)
      .not.toHaveBeenCalled();

    expect(onCursorChange)
      .not.toHaveBeenCalled();
  });
});

describe('Batch 16.4.4B35 - Layout frame ownership', () => {
  it('schedules one initial layout frame', () => {
    const {
      lifecycle,
      scheduleFrame,
    } = setup();

    lifecycle.attach(mockEditor().editor);

    expect(scheduleFrame)
      .toHaveBeenCalledTimes(1);
  });

  it('layouts the current editor when its frame executes', () => {
    const { lifecycle, frames } = setup();
    const a = mockEditor();

    lifecycle.attach(a.editor);

    frames.get(1)();

    expect(a.editor.layout)
      .toHaveBeenCalledTimes(1);
  });

  it('cancels a pending frame on detach', () => {
    const {
      lifecycle,
      cancelFrame,
    } = setup();

    lifecycle.attach(mockEditor().editor);

    lifecycle.detach();

    expect(cancelFrame)
      .toHaveBeenCalledExactlyOnceWith(1);
  });

  it('ignores an obsolete animation frame even if cancellation fails to prevent delivery', () => {
    const { lifecycle, frames } = setup();

    const a = mockEditor();
    const b = mockEditor();

    lifecycle.attach(a.editor);

    const staleFrame = frames.get(1);

    lifecycle.attach(b.editor);

    staleFrame();

    expect(a.editor.layout)
      .not.toHaveBeenCalled();

    frames.get(2)();

    expect(b.editor.layout)
      .toHaveBeenCalledTimes(1);
  });

  it('does not cancel an already completed layout frame', () => {
    const {
      lifecycle,
      frames,
      cancelFrame,
    } = setup();

    lifecycle.attach(mockEditor().editor);

    frames.get(1)();

    lifecycle.detach();

    expect(cancelFrame)
      .not.toHaveBeenCalled();
  });
});

describe('Batch 16.4.4B35 - Cleanup resilience', () => {
  it('continues cleanup when one subscription throws', () => {
    const { lifecycle } = setup();
    const a = mockEditor();

    a.mouseSubscription.dispose
      .mockImplementation(() => {
        throw new Error('Synthetic cleanup failure');
      });

    lifecycle.attach(a.editor);

    expect(() => lifecycle.detach())
      .not.toThrow();

    expect(a.cursorSubscription.dispose)
      .toHaveBeenCalledTimes(1);

    expect(a.disposalSubscription.dispose)
      .toHaveBeenCalledTimes(1);

    expect(lifecycle.getEditor())
      .toBeNull();
  });

  it('cleans up subscriptions after attachment failure', () => {
    const { lifecycle } = setup();
    const a = mockEditor();

    a.editor.onDidChangeCursorPosition
      .mockImplementation(() => {
        throw new Error('Synthetic subscription failure');
      });

    expect(lifecycle.attach(a.editor))
      .toBe(false);

    expect(a.mouseSubscription.dispose)
      .toHaveBeenCalledTimes(1);

    expect(lifecycle.getEditor())
      .toBeNull();
  });

  it('cleans up when layout scheduling fails', () => {
    const lifecycle = createEditorLifecycle({
      scheduleFrame: () => {
        throw new Error('Synthetic scheduling failure');
      },
    });

    const a = mockEditor();

    expect(lifecycle.attach(a.editor))
      .toBe(false);

    expect(a.mouseSubscription.dispose)
      .toHaveBeenCalledTimes(1);

    expect(a.cursorSubscription.dispose)
      .toHaveBeenCalledTimes(1);

    expect(lifecycle.getEditor())
      .toBeNull();
  });

  it('supports editors without optional event subscriptions', () => {
    const { lifecycle, frames } = setup();

    const editor = {
      layout: vi.fn(),
    };

    expect(lifecycle.attach(editor))
      .toBe(true);

    frames.get(1)();

    expect(editor.layout)
      .toHaveBeenCalledTimes(1);

    lifecycle.detach();

    expect(lifecycle.getEditor())
      .toBeNull();
  });
});

describe('Batch 16.4.4B35C - Detach notification integrity', () => {
  function createManager(onDetach) {
    return createEditorLifecycle({
      onDetach,
      scheduleFrame: () => 1,
      cancelFrame: () => {},
    });
  }

  it('notifies the caller when the active editor detaches', () => {
    const onDetach = vi.fn();
    const manager = createManager(onDetach);

    const a = mockEditor();

    manager.attach(a.editor);
    manager.detach();

    expect(onDetach)
      .toHaveBeenCalledExactlyOnceWith(a.editor);
  });

  it('notifies the caller when an editor disposes itself', () => {
    const onDetach = vi.fn();
    const manager = createManager(onDetach);

    const a = mockEditor();

    manager.attach(a.editor);
    a.callbacks.dispose();

    expect(onDetach)
      .toHaveBeenCalledExactlyOnceWith(a.editor);

    expect(manager.getEditor()).toBeNull();
  });

  it('notifies only the previous owner during replacement', () => {
    const onDetach = vi.fn();
    const manager = createManager(onDetach);

    const a = mockEditor();
    const b = mockEditor();

    manager.attach(a.editor);
    manager.attach(b.editor);

    expect(onDetach)
      .toHaveBeenCalledExactlyOnceWith(a.editor);

    expect(manager.getEditor()).toBe(b.editor);
  });

  it('does not notify twice for repeated cleanup', () => {
    const onDetach = vi.fn();
    const manager = createManager(onDetach);

    const a = mockEditor();

    manager.attach(a.editor);
    manager.detach();
    manager.detach();

    expect(onDetach).toHaveBeenCalledTimes(1);
  });

  it('invalidates ownership before notifying the caller', () => {
    let manager;

    const onDetach = vi.fn(() => {
      expect(manager.getEditor()).toBeNull();
    });

    manager = createManager(onDetach);

    manager.attach(mockEditor().editor);
    manager.detach();

    expect(onDetach).toHaveBeenCalledTimes(1);
  });

  it('remains detached if notification throws', () => {
    const onDetach = vi.fn(() => {
      throw new Error('Synthetic notification failure');
    });

    const manager = createManager(onDetach);

    manager.attach(mockEditor().editor);

    expect(() => manager.detach()).not.toThrow();

    expect(manager.getEditor()).toBeNull();

    expect(onDetach).toHaveBeenCalledTimes(1);
  });
});
