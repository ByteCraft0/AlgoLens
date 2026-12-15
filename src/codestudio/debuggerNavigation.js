export function parseBreakpointLine(value, source) {
  if (
    typeof value !== 'string' &&
    typeof value !== 'number'
  ) return null;

  if (typeof source !== 'string') return null;

  const text = String(value).trim();

  if (!/^\d+$/.test(text)) return null;

  const line = Number(text);

  if (!Number.isSafeInteger(line) || line < 1) {
    return null;
  }

  const lineCount = source.split(/\r\n|\r|\n/).length;

  return line <= lineCount ? line : null;
}

export function clampTraceIndex(value, events) {
  if (!Array.isArray(events) || events.length === 0) {
    return 0;
  }

  if (!Number.isSafeInteger(value)) return 0;

  return Math.max(
    0,
    Math.min(events.length - 1, value)
  );
}

export function isBreakpointEvent(event, breakpoints) {
  return Boolean(
    event &&
    Number.isSafeInteger(event.line) &&
    event.line > 0 &&
    breakpoints instanceof Set &&
    breakpoints.has(event.line)
  );
}

export function getCallDepth(event) {
  if (!Array.isArray(event?.callStack)) {
    return null;
  }

  return event.callStack.length;
}

export function findFirstBreakpoint(events, breakpoints) {
  if (!Array.isArray(events)) return 0;

  const index = events.findIndex(event =>
    isBreakpointEvent(event, breakpoints)
  );

  return index >= 0 ? index : 0;
}

export function navigateTrace(
  events,
  currentIndex,
  action,
  breakpoints = new Set()
) {
  if (!Array.isArray(events) || events.length === 0) {
    return 0;
  }

  const index = clampTraceIndex(currentIndex, events);
  const last = events.length - 1;

  switch (action) {
    case 'start':
      return 0;

    case 'end':
      return last;

    case 'previous':
      return Math.max(0, index - 1);

    case 'next':
      return Math.min(last, index + 1);

    case 'continue': {
      for (let i = index + 1; i <= last; i += 1) {
        if (isBreakpointEvent(events[i], breakpoints)) {
          return i;
        }
      }

      return last;
    }

    case 'step-over':
    case 'step-out': {
      if (index === last) return last;

      const depth = getCallDepth(events[index]);

      // Incomplete snapshots cannot establish call-depth
      // semantics. Advance one frame rather than guessing.
      if (depth === null) {
        return Math.min(last, index + 1);
      }

      for (let i = index + 1; i <= last; i += 1) {
        const candidateDepth = getCallDepth(events[i]);

        if (candidateDepth === null) continue;

        const matches = action === 'step-over'
          ? candidateDepth <= depth
          : candidateDepth < depth;

        if (matches) return i;
      }

      return last;
    }

    default:
      return index;
  }
}

export function advanceTracePlayback(
  events,
  currentIndex,
  breakpoints = new Set()
) {
  if (!Array.isArray(events) || events.length === 0) {
    return {
      index: 0,
      playing: false,
    };
  }

  const index = clampTraceIndex(currentIndex, events);
  const last = events.length - 1;

  if (index >= last) {
    return {
      index: last,
      playing: false,
    };
  }

  const next = index + 1;

  return {
    index: next,
    playing:
      next < last &&
      !isBreakpointEvent(events[next], breakpoints),
  };
}