export const VISUALIZATION_LIMITS = Object.freeze({
  MAX_FRAMES: 1000,
  MAX_ARRAY_LENGTH: 64,
  MAX_VARIABLES: 128,
  MAX_DEPTH: 8,
  MAX_STRING_LENGTH: 4096,
  MAX_COLLECTION_LENGTH: 256,
  MAX_SNAPSHOT_NODES: 100000,
  MAX_SNAPSHOT_CHARACTERS: 2000000,
});

function isRecord(value) {
  return Boolean(
    value &&
    typeof value === 'object' &&
    !Array.isArray(value)
  );
}

function unsupported(reason) {
  return {
    supported: false,
    totalFrames: 0,
    sourceEventCount: 0,
    skippedEvents: 0,
    truncated: false,
    snapshotLimited: false,
    budgetTruncated: false,
    frames: [],
    reason,
  };
}

function createSnapshotCopier() {
  const budget = {
    nodes: 0,
    characters: 0,
    limited: false,
    exhausted: false,
  };

  function copyValue(
    value,
    depth = 0,
    ancestors = new Set()
  ) {
    if (
      budget.nodes >=
        VISUALIZATION_LIMITS.MAX_SNAPSHOT_NODES ||
      budget.characters >=
        VISUALIZATION_LIMITS.MAX_SNAPSHOT_CHARACTERS
    ) {
      budget.limited = true;
      budget.exhausted = true;
      return '[Snapshot budget reached]';
    }

    budget.nodes += 1;

    if (typeof value === 'string') {
      const length = Math.min(
        value.length,
        VISUALIZATION_LIMITS.MAX_STRING_LENGTH,
        VISUALIZATION_LIMITS.MAX_SNAPSHOT_CHARACTERS -
          budget.characters
      );

      budget.characters += length;

      if (length < value.length) {
        budget.limited = true;
      }

      return value.slice(0, length);
    }

    if (
      value === null ||
      typeof value === 'undefined' ||
      typeof value === 'number' ||
      typeof value === 'boolean'
    ) {
      return value;
    }

    if (typeof value === 'bigint') {
      return copyValue(`${value}n`);
    }

    if (typeof value !== 'object') {
      budget.limited = true;
      return '[Unsupported value]';
    }

    if (ancestors.has(value)) {
      budget.limited = true;
      return '[Circular reference]';
    }

    if (
      depth >= VISUALIZATION_LIMITS.MAX_DEPTH
    ) {
      budget.limited = true;
      return '[Depth limit reached]';
    }

    ancestors.add(value);

    try {
      if (Array.isArray(value)) {
        const limit = Math.min(
          value.length,
          VISUALIZATION_LIMITS.MAX_COLLECTION_LENGTH
        );

        if (limit < value.length) {
          budget.limited = true;
        }

        const result = [];

        for (let index = 0; index < limit; index += 1) {
          if (budget.exhausted) break;

          result.push(
            copyValue(
              value[index],
              depth + 1,
              ancestors
            )
          );
        }

        return result;
      }

      const entries = [];

      for (const key in value) {
        if (!Object.hasOwn(value, key)) continue;

        if (
          budget.exhausted ||
          entries.length >=
            VISUALIZATION_LIMITS.MAX_VARIABLES
        ) {
          budget.limited = true;
          break;
        }

        if (
          key.length >
            VISUALIZATION_LIMITS.MAX_STRING_LENGTH ||
          budget.characters + key.length >
            VISUALIZATION_LIMITS.MAX_SNAPSHOT_CHARACTERS
        ) {
          budget.limited = true;
          continue;
        }

        budget.characters += key.length;

        entries.push([
          key,
          copyValue(
            value[key],
            depth + 1,
            ancestors
          ),
        ]);
      }

      return Object.fromEntries(entries);
    } finally {
      ancestors.delete(value);
    }
  }

  return { copyValue, budget };
}

function readVariables(event) {
  const hasNativeScopes =
    isRecord(event.globals) ||
    isRecord(event.locals);

  if (hasNativeScopes) {
    return {
      ...(isRecord(event.globals)
        ? event.globals
        : {}),

      ...(isRecord(event.locals)
        ? event.locals
        : {}),
    };
  }

  return isRecord(event.variables)
    ? event.variables
    : {};
}

function isVisualizableArray(value) {
  return (
    Array.isArray(value) &&
    value.length <=
      VISUALIZATION_LIMITS.MAX_ARRAY_LENGTH &&
    Array.from(value).every(item =>
      typeof item === 'string' ||
      (
        typeof item === 'number' &&
        Number.isFinite(item)
      )
    )
  );
}

function collectArrays(event, variables) {
  const arrays = new Map();

  for (const [name, values] of
    Object.entries(variables)) {
    if (isVisualizableArray(values)) {
      arrays.set(name, values);
    }
  }

  if (Array.isArray(event.arrays)) {
    for (const snapshot of event.arrays.slice(
      0,
      VISUALIZATION_LIMITS.MAX_VARIABLES
    )) {
      if (
        isRecord(snapshot) &&
        typeof snapshot.name === 'string' &&
        snapshot.name &&
        isVisualizableArray(snapshot.values)
      ) {
        arrays.set(
          snapshot.name,
          snapshot.values
        );
      }
    }
  }

  return Array.from(arrays.entries()).slice(
    0,
    VISUALIZATION_LIMITS.MAX_VARIABLES
  );
}

export function buildVisualizationFromTrace(
  traceResult,
  languageId
) {
  if (languageId !== 'js-subset') {
    return unsupported(
      `Source-to-Visualization currently requires genuine step-by-step trace instrumentation, which is available for Educational JavaScript only (not ${String(languageId)}).`
    );
  }

  const events =
    Array.isArray(traceResult?.events)
      ? traceResult.events
      : [];

  if (events.length === 0) {
    return unsupported(
      'Run & Trace an Educational JavaScript program to generate execution visualization frames.'
    );
  }

  const boundedEvents = events.slice(
    0,
    VISUALIZATION_LIMITS.MAX_FRAMES
  );

  const frames = [];

  const { copyValue, budget } =
    createSnapshotCopier();

  let budgetTruncated = false;

  let previousArrays = new Map();
  let skippedEvents = 0;

  for (
    let index = 0;
    index < boundedEvents.length;
    index += 1
  ) {
    if (budget.exhausted) {
      budgetTruncated = true;
      break;
    }

    const event = boundedEvents[index];

    if (
      !isRecord(event) ||
      !Number.isSafeInteger(event.line) ||
      event.line < 1
    ) {
      skippedEvents += 1;

      // Never infer changes across missing events.
      previousArrays = new Map();

      continue;
    }

    const rawVariables = readVariables(event);

    const variables = copyValue(rawVariables);

    const scopeId =
      typeof event.scopeId === 'string' ||
      typeof event.scopeId === 'number'
        ? event.scopeId
        : null;

    const arrays = [];
    const currentArrays = new Map();

    const changedIndices =
      Object.create(null);

    for (const [name, values] of
      collectArrays(event, rawVariables)) {
      const key = JSON.stringify([
        scopeId,
        name,
      ]);

      const previous =
        previousArrays.get(key);

      const changes = [];

      if (previous) {
        for (
          let itemIndex = 0;
          itemIndex < values.length;
          itemIndex += 1
        ) {
          if (
            itemIndex >= previous.length ||
            !Object.is(
              previous[itemIndex],
              values[itemIndex]
            )
          ) {
            changes.push(itemIndex);
          }
        }
      }

      const copiedValues = values.map(
        value => copyValue(value)
      );

      arrays.push({
        name,
        values: copiedValues,
        changedIndices: [...changes],

        previousLength: previous
          ? previous.length
          : null,

        removedCount: previous
          ? Math.max(
              0,
              previous.length - values.length
            )
          : 0,
      });

      changedIndices[name] = [...changes];

      currentArrays.set(
        key,
        [...values]
      );
    }

    previousArrays = currentArrays;

    const kind =
      typeof event.eventType === 'string'
        ? event.eventType
        : typeof event.kind === 'string'
          ? event.kind
          : 'unknown';

    const explanation =
      typeof event.instruction === 'string' &&
      event.instruction
        ? event.instruction
        : typeof event.explanation === 'string' &&
            event.explanation
          ? event.explanation
          : `Recorded execution at line ${event.line}`;

    const output =
      Array.isArray(event.output)
        ? event.output
        : Array.isArray(event.consoleOutput)
          ? event.consoleOutput
          : [];

    frames.push({
      step: frames.length,
      sourceEventIndex: index,

      eventId:
        Number.isSafeInteger(event.eventId) &&
        event.eventId >= 0
          ? event.eventId
          : null,

      line: event.line,
      kind: copyValue(kind),

      explanation: copyValue(explanation),

      scopeId: copyValue(scopeId),

      functionName:
        typeof event.functionName === 'string'
          ? copyValue(event.functionName)
          : null,

      status:
        typeof event.status === 'string'
          ? copyValue(event.status)
          : null,

      variables,

      globals: isRecord(event.globals)
        ? copyValue(event.globals)
        : {},

      locals: isRecord(event.locals)
        ? copyValue(event.locals)
        : {},

      arrays,
      changedIndices,

      callStack: Array.isArray(event.callStack)
        ? copyValue(event.callStack)
        : [],

      consoleOutput: copyValue(output),

      diagnostic:
        copyValue(event.diagnostic ?? null),
    });

    if (budget.exhausted) {
      frames.pop();
      budgetTruncated = true;
      break;
    }
  }

  if (frames.length === 0) {
    return {
      ...unsupported(
        'The execution trace contains no valid visualization events.'
      ),
      sourceEventCount: events.length,
      skippedEvents,
      snapshotLimited: budget.limited,
      budgetTruncated,
      truncated:
        budgetTruncated ||
        events.length >
        VISUALIZATION_LIMITS.MAX_FRAMES,
    };
  }

  return {
    supported: true,

    totalFrames: frames.length,

    sourceEventCount: events.length,

    skippedEvents,

    snapshotLimited: budget.limited,
    budgetTruncated,

    truncated:
      budgetTruncated ||
      events.length >
      VISUALIZATION_LIMITS.MAX_FRAMES,

    frames,
    reason: null,
  };
}