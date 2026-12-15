const ARRAY_PRESETS = Object.freeze([
  'random',
  'sorted',
  'reverse-sorted',
  'duplicates',
  'all-equal',
  'negative',
  'zero',
  'single',
  'empty',
]);

export const GENERATOR_PRESETS = Object.freeze({
  'int-array': ARRAY_PRESETS,
  'linked-list': ARRAY_PRESETS,
  tree: ARRAY_PRESETS,

  int: Object.freeze([
    'random',
    'zero',
    'boundary',
  ]),

  string: Object.freeze([
    'random',
    'duplicates',
    'single',
    'empty',
  ]),

  'string-array': Object.freeze([
    'random',
    'sorted',
    'reverse-sorted',
    'single',
    'empty',
  ]),

  matrix: Object.freeze([
    'random',
  ]),

  graph: Object.freeze([
    'random',
    'sparse-graph',
    'dense-graph',
    'disconnected-graph',
  ]),
});

export function getGeneratorPresets(structure) {
  return Object.hasOwn(
    GENERATOR_PRESETS,
    structure
  )
    ? GENERATOR_PRESETS[structure]
    : [];
}

export function getGeneratorSizeBounds(structure) {
  switch (structure) {
    case 'int':
      return { min: 1, max: 1 };

    case 'string':
      return { min: 1, max: 64 };

    case 'string-array':
      return { min: 0, max: 40 };

    case 'matrix':
      return { min: 1, max: 20 };

    case 'graph':
      return { min: 2, max: 30 };

    default:
      return { min: 0, max: 200 };
  }
}

function parseInteger(value) {
  if (typeof value === 'number') {
    return Number.isSafeInteger(value)
      ? value
      : null;
  }

  if (typeof value !== 'string') return null;

  const text = value.trim();

  if (!/^-?\d+$/.test(text)) return null;

  const number = Number(text);

  return Number.isSafeInteger(number)
    ? number
    : null;
}

function failure(error) {
  return { ok: false, error };
}

export function validateGeneratorConfiguration(
  configuration
) {
  if (
    !configuration ||
    typeof configuration !== 'object' ||
    Array.isArray(configuration)
  ) {
    return failure('Invalid generator configuration.');
  }

  const {
    structure,
    preset,
    size,
    seed,
    count,
  } = configuration;

  if (
    typeof structure !== 'string' ||
    !Object.hasOwn(GENERATOR_PRESETS, structure)
  ) {
    return failure('Unsupported data structure.');
  }

  if (!getGeneratorPresets(structure).includes(preset)) {
    return failure(
      'This preset is not supported by the selected structure.'
    );
  }

  const safeCount = parseInteger(count);

  if (
    safeCount === null ||
    safeCount < 1 ||
    safeCount > 20
  ) {
    return failure(
      'Case count must be an integer from 1 to 20.'
    );
  }

  const safeSeed = parseInteger(seed);

  if (
    safeSeed === null ||
    safeSeed < 1 ||
    safeSeed > 4294967295
  ) {
    return failure(
      'Seed must be an integer from 1 to 4294967295.'
    );
  }

  const bounds = getGeneratorSizeBounds(structure);

  let safeSize = parseInteger(size);

  if (structure === 'int') {
    safeSize = 1;
  } else if (preset === 'empty') {
    safeSize = 0;
  } else if (preset === 'single') {
    safeSize = 1;
  } else if (
    safeSize === null ||
    safeSize < bounds.min ||
    safeSize > bounds.max
  ) {
    return failure(
      `Size must be an integer from ${bounds.min} to ${bounds.max}.`
    );
  }

  return {
    ok: true,
    error: null,
    configuration: {
      structure,
      preset,
      size: safeSize,
      seed: safeSeed,
      count: safeCount,
    },
  };
}