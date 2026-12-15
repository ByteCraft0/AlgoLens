export const GENERATED_TEST_LIMITS = Object.freeze({
  MAX_PROJECT_TESTS: 50,
  MAX_GENERATED_CASES: 20,
  MAX_NAME_LENGTH: 80,
  MAX_INPUT_LENGTH: 4096,
});

function isRecord(value) {
  return Boolean(
    value &&
    typeof value === 'object' &&
    !Array.isArray(value)
  );
}

function failure(error) {
  return {
    ok: false,
    error,
    addedCount: 0,
  };
}

export function prepareGeneratedTests(
  existingTests,
  generatedCases
) {
  const limits = GENERATED_TEST_LIMITS;

  if (!Array.isArray(existingTests)) {
    return failure(
      'Existing project test inventory is invalid.'
    );
  }

  if (
    !Array.isArray(generatedCases) ||
    generatedCases.length === 0
  ) {
    return failure(
      'Generate at least one input before saving.'
    );
  }

  if (
    generatedCases.length >
    limits.MAX_GENERATED_CASES
  ) {
    return failure(
      `A generated batch cannot exceed ${limits.MAX_GENERATED_CASES} cases.`
    );
  }

  if (
    existingTests.length + generatedCases.length >
    limits.MAX_PROJECT_TESTS
  ) {
    const available = Math.max(
      0,
      limits.MAX_PROJECT_TESTS -
        existingTests.length
    );

    return failure(
      `Only ${available} test slots remain. Reduce the generated batch or remove existing tests.`
    );
  }

  const usedIds = new Set();

  for (const test of existingTests) {
    if (
      !isRecord(test) ||
      typeof test.id !== 'string' ||
      !test.id.trim() ||
      usedIds.has(test.id)
    ) {
      return failure(
        'Existing project tests contain invalid or duplicate identifiers.'
      );
    }

    usedIds.add(test.id);
  }

  const mapped = [];

  for (let index = 0;
       index < generatedCases.length;
       index += 1) {
    const item = generatedCases[index];

    if (
      !isRecord(item) ||
      typeof item.stdin !== 'string'
    ) {
      return failure(
        `Generated case ${index + 1} has invalid input.`
      );
    }

    if (
      item.stdin.length > limits.MAX_INPUT_LENGTH ||
      new TextEncoder().encode(item.stdin).length >
        limits.MAX_INPUT_LENGTH
    ) {
      return failure(
        `Generated case ${index + 1} exceeds the input limit.`
      );
    }

    const name =
      typeof item.name === 'string' &&
      item.name.trim()
        ? item.name.trim().slice(
            0,
            limits.MAX_NAME_LENGTH
          )
        : `Generated Input ${index + 1}`;

    const rawId =
      typeof item.id === 'string'
        ? item.id.trim()
        : '';

    const baseId =
      /^[A-Za-z0-9_-]{1,80}$/.test(rawId)
        ? rawId
        : `generated-input-${index + 1}`;

    let id = baseId;
    let suffix = 2;

    while (usedIds.has(id)) {
      id = `${baseId}-${suffix}`;
      suffix += 1;
    }

    usedIds.add(id);

    mapped.push({
      id,
      name,
      stdin: item.stdin,
      expectedOutput: '',
      comparisonMode: 'trim-trailing',
      tolerance: 1e-6,
      selected: false,
    });
  }

  return {
    ok: true,
    addedCount: mapped.length,
    testCases: [
      ...existingTests,
      ...mapped,
    ],
    addedTests: mapped,
    error: null,
  };
}