/**
 * @file correctnessOracles.js
 * Independent correctness oracles for P06 Race & Stress-Test Arena.
 * Validates algorithm outputs against domain invariants without trusting the algorithm under test.
 * Failed runs preserve seed, input snapshot, and exact violated invariant, and are excluded from rankings.
 */

/**
 * Build a multiset frequency map for an array of numbers.
 */
function buildFrequencyMap(arr) {
  const counts = new Map();
  for (let i = 0; i < arr.length; i += 1) {
    const v = arr[i];
    counts.set(v, (counts.get(v) || 0) + 1);
  }
  return counts;
}

/**
 * Independent Sorting Oracle:
 * 1. Output length matches input length.
 * 2. Nondecreasing (or nonincreasing if descending) order invariant.
 * 3. Exact multiset preservation (no dropped, duplicated, or fabricated elements).
 */
export function verifySortingOutput({ input, output, descending = false, seed = null }) {
  if (!Array.isArray(input) || !Array.isArray(output)) {
    return {
      passed: false,
      violatedInvariant: 'TYPE_INVARIANT',
      details: 'Sorting input and output must both be arrays.',
      seed,
      inputSnapshot: Array.isArray(input) ? [...input] : null,
    };
  }

  if (output.length !== input.length) {
    return {
      passed: false,
      violatedInvariant: 'LENGTH_PRESERVATION',
      details: `Expected output length ${input.length}, got ${output.length}.`,
      seed,
      inputSnapshot: [...input],
    };
  }

  for (let i = 1; i < output.length; i += 1) {
    const outOfOrder = descending ? output[i - 1] < output[i] : output[i - 1] > output[i];
    if (outOfOrder) {
      return {
        passed: false,
        violatedInvariant: descending ? 'NONINCREASING_ORDER' : 'NONDECREASING_ORDER',
        details: `Order violation at index ${i - 1} -> ${i}: ${output[i - 1]} vs ${output[i]}.`,
        seed,
        inputSnapshot: [...input],
      };
    }
  }

  const inCounts = buildFrequencyMap(input);
  const outCounts = buildFrequencyMap(output);
  if (inCounts.size !== outCounts.size) {
    return {
      passed: false,
      violatedInvariant: 'MULTISET_PRESERVATION',
      details: `Distinct element count mismatch: input=${inCounts.size}, output=${outCounts.size}.`,
      seed,
      inputSnapshot: [...input],
    };
  }
  for (const [val, count] of inCounts.entries()) {
    if (outCounts.get(val) !== count) {
      return {
        passed: false,
        violatedInvariant: 'MULTISET_PRESERVATION',
        details: `Frequency mismatch for value ${val}: input=${count}, output=${outCounts.get(val) || 0}.`,
        seed,
        inputSnapshot: [...input],
      };
    }
  }

  return {
    passed: true,
    violatedInvariant: null,
    details: 'Nondecreasing order and multiset invariants verified.',
    seed,
    inputSnapshot: null,
  };
}

/**
 * Independent Searching Oracle:
 * Validates exact-match, first-occurrence, last-occurrence, lower-bound, and upper-bound semantics.
 */
export function verifySearchingOutput({
  input,
  target,
  returnedIndex,
  semantics = 'exact-match',
  seed = null,
}) {
  if (!Array.isArray(input)) {
    return {
      passed: false,
      violatedInvariant: 'TYPE_INVARIANT',
      details: 'Search input must be an array.',
      seed,
      inputSnapshot: null,
    };
  }

  const idx = Number(returnedIndex);
  if (!Number.isInteger(idx)) {
    return {
      passed: false,
      violatedInvariant: 'INDEX_TYPE',
      details: `Returned index must be an integer, got ${String(returnedIndex)}.`,
      seed,
      inputSnapshot: [...input],
    };
  }

  if (semantics === 'lower-bound') {
    let expected = input.length;
    for (let i = 0; i < input.length; i += 1) {
      if (input[i] >= target) {
        expected = i;
        break;
      }
    }
    const ok = idx === expected;
    return {
      passed: ok,
      violatedInvariant: ok ? null : 'LOWER_BOUND_SEMANTICS',
      details: ok
        ? `Lower bound verified at index ${idx}.`
        : `Expected lower-bound index ${expected}, got ${idx}.`,
      seed,
      inputSnapshot: ok ? null : [...input],
    };
  }

  if (semantics === 'upper-bound') {
    let expected = input.length;
    for (let i = 0; i < input.length; i += 1) {
      if (input[i] > target) {
        expected = i;
        break;
      }
    }
    const ok = idx === expected;
    return {
      passed: ok,
      violatedInvariant: ok ? null : 'UPPER_BOUND_SEMANTICS',
      details: ok
        ? `Upper bound verified at index ${idx}.`
        : `Expected upper-bound index ${expected}, got ${idx}.`,
      seed,
      inputSnapshot: ok ? null : [...input],
    };
  }

  if (semantics === 'first-occurrence') {
    const expected = input.indexOf(target);
    const ok = idx === expected;
    return {
      passed: ok,
      violatedInvariant: ok ? null : 'FIRST_OCCURRENCE_SEMANTICS',
      details: ok
        ? `First occurrence verified at ${idx}.`
        : `Expected first occurrence ${expected}, got ${idx}.`,
      seed,
      inputSnapshot: ok ? null : [...input],
    };
  }

  if (semantics === 'last-occurrence') {
    const expected = input.lastIndexOf(target);
    const ok = idx === expected;
    return {
      passed: ok,
      violatedInvariant: ok ? null : 'LAST_OCCURRENCE_SEMANTICS',
      details: ok
        ? `Last occurrence verified at ${idx}.`
        : `Expected last occurrence ${expected}, got ${idx}.`,
      seed,
      inputSnapshot: ok ? null : [...input],
    };
  }

  // Default: exact-match
  const exists = input.includes(target);
  if (!exists) {
    const ok = idx === -1;
    return {
      passed: ok,
      violatedInvariant: ok ? null : 'ABSENT_TARGET_SEMANTICS',
      details: ok ? 'Absent target correctly returned -1.' : `Target absent, expected -1 but got ${idx}.`,
      seed,
      inputSnapshot: ok ? null : [...input],
    };
  }

  const valid = idx >= 0 && idx < input.length && input[idx] === target;
  return {
    passed: valid,
    violatedInvariant: valid ? null : 'EXACT_MATCH_INDEX',
    details: valid
      ? `Target ${target} verified at index ${idx}.`
      : `Expected an index where arr[idx] === ${target}, got ${idx}.`,
    seed,
    inputSnapshot: valid ? null : [...input],
  };
}

/**
 * Independent Shortest-Path Graph Oracle (Dijkstra reference for non-negative weights).
 */
export function verifyGraphShortestPath({ graph, path, reportedCost, seed = null }) {
  if (!graph || !Array.isArray(graph.nodes) || !Array.isArray(graph.edges)) {
    return {
      passed: false,
      violatedInvariant: 'GRAPH_STRUCTURE',
      details: 'Invalid graph structure.',
      seed,
      inputSnapshot: null,
    };
  }
  const n = graph.nodes.length;
  const adj = Array.from({ length: n }, () => []);
  for (const e of graph.edges) {
    adj[e.from].push({ to: e.to, weight: e.weight });
    adj[e.to].push({ to: e.from, weight: e.weight });
  }

  const dist = new Array(n).fill(Infinity);
  const visited = new Array(n).fill(false);
  dist[graph.source] = 0;

  for (let iter = 0; iter < n; iter += 1) {
    let u = -1;
    for (let i = 0; i < n; i += 1) {
      if (!visited[i] && (u === -1 || dist[i] < dist[u])) u = i;
    }
    if (u === -1 || dist[u] === Infinity) break;
    visited[u] = true;
    for (const edge of adj[u]) {
      if (dist[u] + edge.weight < dist[edge.to]) {
        dist[edge.to] = dist[u] + edge.weight;
      }
    }
  }

  const expectedCost = dist[graph.target];
  if (expectedCost === Infinity) {
    const ok = (!Array.isArray(path) || path.length === 0) && (reportedCost === Infinity || reportedCost === null);
    return {
      passed: ok,
      violatedInvariant: ok ? null : 'UNREACHABLE_TARGET',
      details: ok ? 'Unreachable target verified.' : 'Reported path for unreachable target.',
      seed,
      inputSnapshot: ok ? null : graph,
    };
  }

  if (!Array.isArray(path) || path[0] !== graph.source || path[path.length - 1] !== graph.target) {
    return {
      passed: false,
      violatedInvariant: 'PATH_ENDPOINTS',
      details: 'Path does not connect source to target.',
      seed,
      inputSnapshot: graph,
    };
  }

  let actualCost = 0;
  for (let i = 1; i < path.length; i += 1) {
    const edge = adj[path[i - 1]]?.find((e) => e.to === path[i]);
    if (!edge) {
      return {
        passed: false,
        violatedInvariant: 'INVALID_EDGE',
        details: `No edge between ${path[i - 1]} and ${path[i]}.`,
        seed,
        inputSnapshot: graph,
      };
    }
    actualCost += edge.weight;
  }

  const costOk = actualCost === expectedCost && (reportedCost === undefined || reportedCost === actualCost);
  return {
    passed: costOk,
    violatedInvariant: costOk ? null : 'OPTIMAL_COST',
    details: costOk
      ? `Optimal path cost ${actualCost} verified.`
      : `Expected optimal cost ${expectedCost}, got ${actualCost} (reported ${reportedCost}).`,
    seed,
    inputSnapshot: costOk ? null : graph,
  };
}

/**
 * Independent String Matching Oracle.
 */
export function verifyStringMatchOutput({ text, pattern, matches, seed = null }) {
  if (typeof text !== 'string' || typeof pattern !== 'string' || !Array.isArray(matches)) {
    return {
      passed: false,
      violatedInvariant: 'STRING_TYPE_INVARIANT',
      details: 'Invalid string matching inputs or output.',
      seed,
      inputSnapshot: null,
    };
  }

  const expected = [];
  if (pattern.length > 0) {
    for (let i = 0; i <= text.length - pattern.length; i += 1) {
      if (text.slice(i, i + pattern.length) === pattern) expected.push(i);
    }
  }

  const ok =
    expected.length === matches.length && expected.every((val, idx) => matches[idx] === val);

  return {
    passed: ok,
    violatedInvariant: ok ? null : 'MATCH_INDICES_MISMATCH',
    details: ok
      ? `Verified ${expected.length} match index(es).`
      : `Expected [${expected.join(', ')}], got [${matches.join(', ')}].`,
    seed,
    inputSnapshot: ok ? null : { text, pattern },
  };
}
