export function createEditorLifecycle({
  onBreakpoint = () => {},
  onCursorChange = () => {},
  onDetach = () => {},
  scheduleFrame = callback =>
    requestAnimationFrame(callback),
  cancelFrame = id =>
    cancelAnimationFrame(id),
} = {}) {
  let active = null;

  function disposeSubscription(subscription) {
    try {
      subscription?.dispose?.();
    } catch {
      // One failed disposal must not prevent remaining cleanup.
    }
  }

  function detach() {
    const owner = active;

    // Invalidate ownership before calling external cleanup.
    active = null;

    if (!owner) return;

    if (owner.frameId !== null) {
      try {
        cancelFrame(owner.frameId);
      } catch {
        // The ownership guard still prevents stale callbacks.
      }

      owner.frameId = null;
    }

    for (const subscription of owner.subscriptions) {
      disposeSubscription(subscription);
    }

    owner.subscriptions.length = 0;

    try {
      onDetach(owner.editor);
    } catch {
      // Notification failure must not revive editor ownership.
    }
  }

  function attach(editor, monaco = null) {
    detach();

    if (!editor || typeof editor !== 'object') {
      return false;
    }

    const owner = {
      editor,
      subscriptions: [],
      frameId: null,
    };

    active = owner;

    function subscribe(method, callback) {
      if (typeof editor[method] !== 'function') {
        return;
      }

      const subscription = editor[method](callback);

      if (active !== owner) {
        disposeSubscription(subscription);
        return;
      }

      if (subscription) {
        owner.subscriptions.push(subscription);
      }
    }

    try {
      subscribe('onMouseDown', event => {
        if (active !== owner) return;

        const glyphTarget =
          monaco?.editor?.MouseTargetType?.GUTTER_GLYPH_MARGIN
          ?? 2;

        const line =
          event?.target?.position?.lineNumber;

        if (
          event?.target?.type === glyphTarget &&
          Number.isSafeInteger(line) &&
          line > 0
        ) {
          onBreakpoint(line);
        }
      });

      subscribe('onDidChangeCursorPosition', event => {
        if (active !== owner) return;

        const line = event?.position?.lineNumber;
        const column = event?.position?.column;

        if (
          Number.isSafeInteger(line) &&
          line > 0 &&
          Number.isSafeInteger(column) &&
          column > 0
        ) {
          onCursorChange({ line, column });
        }
      });

      subscribe('onDidDispose', () => {
        if (active === owner) {
          detach();
        }
      });

      if (active !== owner) return false;

      let frameCompleted = false;

      const frameId = scheduleFrame(() => {
        frameCompleted = true;

        if (active !== owner) return;

        owner.frameId = null;

        editor.layout?.();
      });

      if (active !== owner) {
        if (!frameCompleted) {
          try {
            cancelFrame(frameId);
          } catch {
            // A stale callback cannot regain ownership.
          }
        }

        return false;
      }

      owner.frameId =
        frameCompleted ? null : frameId;

      return true;
    } catch {
      if (active === owner) {
        detach();
      }

      return false;
    }
  }

  function isCurrent(editor) {
    return active !== null &&
      active.editor === editor;
  }

  function getEditor() {
    return active?.editor ?? null;
  }

  return {
    attach,
    detach,
    isCurrent,
    getEditor,
  };
}