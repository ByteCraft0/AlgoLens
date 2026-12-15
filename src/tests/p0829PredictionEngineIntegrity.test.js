import { describe, it, expect } from 'vitest';

import {
  isPredictionSupported,
  getPredictionCapability,
  getSupportedPredictionAlgorithmIds,
  getCuratedPredictionChallenges,
  buildPredictionFromExecutionFrames,
} from '../learning/predictionEngine.js';

import {
  validateChallengeDefinition,
} from '../learning/challengeContract.js';

import {
  evaluateChallengeAnswer,
} from '../learning/validator.js';

function predict(algorithmId, current, next, options = {}) {
  return buildPredictionFromExecutionFrames({
    algorithmId,
    frames: [current, next],
    currentStepIndex: 0,
    ...options,
  });
}

function challengeOf(result) {
  expect(result.supported).toBe(true);
  expect(result.challenge).not.toBeNull();

  const validation = validateChallengeDefinition(result.challenge);

  expect(
    validation.valid,
    validation.errors.join(', ')
  ).toBe(true);

  return result.challenge;
}

describe('Batch 16.3.1 - Prediction capability validation', () => {
  it('preserves all 28 registered algorithm capabilities', () => {
    const ids = getSupportedPredictionAlgorithmIds();

    expect(ids).toHaveLength(28);
    expect(new Set(ids).size).toBe(28);

    for (const id of ids) {
      expect(isPredictionSupported(id)).toBe(true);

      expect(getPredictionCapability(id)).toMatchObject({
        supported: true,
        algorithmId: id,
      });
    }
  });

  it.each([
    undefined,
    null,
    '',
    42,
    'unknown-algorithm',
    'constructor',
    'toString',
    '__proto__',
    'hasOwnProperty',
  ])('rejects unregistered identifier %s', id => {
    expect(isPredictionSupported(id)).toBe(false);
    expect(getPredictionCapability(id).supported).toBe(false);

    expect(predict(id, {}, { opType: 'swap' }))
      .toMatchObject({
        supported: false,
        challenge: null,
      });
  });

  it('validates every curated prediction challenge', () => {
    const challenges = getCuratedPredictionChallenges();

    expect(challenges).toHaveLength(6);

    expect(new Set(challenges.map(c => c.id)).size)
      .toBe(6);

    for (const challenge of challenges) {
      expect(validateChallengeDefinition(challenge).valid)
        .toBe(true);

      const correct =
        challenge.validationRule.correctBoolean ??
        challenge.validationRule.correctOptionId ??
        challenge.validationRule.expectedNumber;

      expect(evaluateChallengeAnswer(challenge, correct).isCorrect)
        .toBe(true);
    }
  });
});

describe('Batch 16.3.1 - Playback frame validation', () => {
  it.each([
    -1, 0.5, NaN, Infinity, '0', null, 1, 2,
  ])('rejects invalid playback step %s', currentStepIndex => {
    const result = predict(
      'bubble-sort',
      { opType: 'compare' },
      { opType: 'swap' },
      { currentStepIndex }
    );

    expect(result.supported).toBe(false);
    expect(result.challenge).toBeNull();
  });

  it.each([null, {}, [], [null]])(
    'rejects missing frame collections %s',
    frames => {
      const result = buildPredictionFromExecutionFrames({
        algorithmId: 'bubble-sort',
        frames,
      });

      expect(result.supported).toBe(false);
      expect(result.challenge).toBeNull();
    }
  );

  it.each([null, false, 7, 'invalid', []])(
    'rejects malformed current frames %s',
    current => {
      expect(predict(
        'bubble-sort',
        current,
        { opType: 'swap' }
      )).toMatchObject({
        supported: false,
        challenge: null,
      });
    }
  );

  it.each([
    'idle', 'noop', 'frame-pause', 'visual-only', '',
  ])('rejects decorative or absent operation %s', opType => {
    expect(predict(
      'bubble-sort',
      { opType: 'compare' },
      { opType }
    )).toMatchObject({
      supported: false,
      challenge: null,
    });
  });

  it('rejects non-string operation metadata', () => {
    expect(predict(
      'bubble-sort',
      {},
      { opType: { invalid: true } }
    ).supported).toBe(false);
  });

  it('never skips the immediate next frame to find an answer', () => {
    const result = buildPredictionFromExecutionFrames({
      algorithmId: 'bubble-sort',
      frames: [
        { opType: 'compare' },
        { opType: 'idle' },
        { opType: 'swap' },
      ],
    });

    expect(result.supported).toBe(false);
    expect(result.challenge).toBeNull();
  });
});

describe('Batch 16.3.1 - Sorting prediction correctness', () => {
  it.each(['opType', 'operationType', 'operation', 'type'])(
    'recognizes operation alias %s',
    key => {
      const challenge = challengeOf(predict(
        'bubble-sort',
        { [key]: 'compare', state: [5, 2] },
        { [key]: ' SWAP ', state: [2, 5] }
      ));

      expect(challenge.validationRule.correctBoolean).toBe(true);
      expect(evaluateChallengeAnswer(challenge, true).isCorrect)
        .toBe(true);
      expect(evaluateChallengeAnswer(challenge, false).isCorrect)
        .toBe(false);
    }
  );

  it.each([
    ['swap', true],
    ['exchange', true],
    ['shift', true],
    ['compare', false],
  ])('classifies upcoming operation %s', (opType, expected) => {
    const challenge = challengeOf(predict(
      'selection-sort',
      { opType: 'compare', array: [5, 2] },
      { opType }
    ));

    expect(challenge.validationRule.correctBoolean)
      .toBe(expected);
  });

  it.each(['array', 'items', 'values', 'state'])(
    'uses current values supplied through %s',
    key => {
      const challenge = challengeOf(predict(
        'bubble-sort',
        {
          opType: 'compare',
          [key]: [5, 2, 99],
          comparing: [0, 1],
        },
        {
          opType: 'swap',
          indices: [1, 2],
        }
      ));

      expect(challenge.question)
        .toContain('elements 5 and 2 at indices 0, 1');

      expect(challenge.question)
        .not.toContain('elements 2 and 99');
    }
  );

  it('does not use upcoming indices when current highlights are absent', () => {
    const challenge = challengeOf(predict(
      'bubble-sort',
      { state: [5, 2, 99] },
      { operationType: 'swap', swapping: [1, 2] }
    ));

    expect(challenge.question).not.toContain('elements 2 and 99');
  });

  it('ignores invalid and duplicate highlighted indices', () => {
    const challenge = challengeOf(predict(
      'bubble-sort',
      {
        state: [5, 2],
        comparing: [0, 0, -1, '1', 500],
      },
      { operationType: 'compare' }
    ));

    expect(challenge.question).not.toContain('undefined');
    expect(challenge.question).not.toContain('indices 0, 0');
  });

  it('uses exactly the next operation without inspecting later answers', () => {
    const challenge = challengeOf(
      buildPredictionFromExecutionFrames({
        algorithmId: 'bubble-sort',
        frames: [
          { operationType: 'init', state: [5, 2] },
          { operationType: 'compare', comparing: [0, 1] },
          { operationType: 'swap', swapping: [0, 1] },
        ],
        currentStepIndex: 0,
      })
    );

    expect(challenge.validationRule.correctBoolean).toBe(false);
  });
});

describe('Batch 16.3.1 - Search interval predictions', () => {
  it.each([
    [
      { low: 0, high: 6 },
      { low: 4, high: 6, opType: 'update' },
      'move-left-bound',
    ],
    [
      { left: 0, right: 6 },
      { left: 0, right: 2, opType: 'update' },
      'move-right-bound',
    ],
    [
      { l: 0, r: 6 },
      { l: 0, r: 6, opType: 'found' },
      'found',
    ],
    [
      { low: 0, high: 6 },
      { opType: 'match' },
      'found',
    ],
    [
      { low: 0, high: 6 },
      { opType: 'compare' },
      'stay',
    ],
    [
      {},
      { opType: 'compare' },
      'stay',
    ],
  ])('classifies binary search transitions', (
    current, next, expected
  ) => {
    const challenge = challengeOf(predict(
      'binary-search-iterative',
      current,
      next
    ));

    expect(challenge.validationRule.correctOptionId)
      .toBe(expected);

    expect(evaluateChallengeAnswer(challenge, expected).isCorrect)
      .toBe(true);
  });
});

describe('Batch 16.3.1 - Graph and node prediction correctness', () => {
  it.each([
    ['relax', true],
    ['edge-update', true],
    ['edge-compare', false],
    ['compare', false],
  ])('classifies graph relaxation operation %s', (
    opType, expected
  ) => {
    const challenge = challengeOf(predict(
      'dijkstra',
      {},
      { opType }
    ));

    expect(challenge.validationRule.correctBoolean)
      .toBe(expected);
  });

  it.each([
    { currentNode: 'B' },
    { node: 'B' },
    { activeNode: 'B' },
    { visited: ['A', 'B'] },
  ])('recognizes node metadata variants', metadata => {
    const challenge = challengeOf(predict(
      'graph-bfs',
      { frontier: ['A', 'B', 'C'] },
      { opType: 'visit', ...metadata }
    ));

    expect(challenge.validationRule.correctOptionId).toBe('B');
    expect(challenge.options.some(o => o.id === 'B')).toBe(true);
  });

  it('supports numeric node zero without treating it as absent', () => {
    const challenge = challengeOf(predict(
      'graph-dfs',
      { queue: [0, 1, 2] },
      { opType: 'visit', node: 0 }
    ));

    expect(challenge.validationRule.correctOptionId).toBe('0');
  });

  it('provides unique alternatives for a single repeated node', () => {
    const challenge = challengeOf(predict(
      'graph-bfs',
      { frontier: ['Node-2', 'Node-2'] },
      { opType: 'visit', node: 'Node-2' }
    ));

    const ids = challenge.options.map(o => o.id);

    expect(ids).toHaveLength(2);
    expect(new Set(ids).size).toBe(2);
    expect(ids).toContain('Node-2');
  });

  it('uses operation prediction when no node metadata exists', () => {
    const challenge = challengeOf(predict(
      'graph-bfs',
      {},
      { opType: 'traverse', visited: [] }
    ));

    expect(challenge.validationRule.correctOptionId)
      .toBe('traverse');
  });
});

describe('Batch 16.3.1 - General prediction modes', () => {
  it.each([
    ['pair-with-target-sum', 'pointer-move'],
    ['maximum-sum-subarray-k', 'expand'],
    ['array-stack', 'push'],
    ['circular-queue', 'enqueue'],
    ['linear-search', 'inspect'],
    ['merge-sort', 'write'],
    ['bst-insertion', 'insert'],
  ])('preserves recorded operation semantics for %s', (
    algorithmId, opType
  ) => {
    const challenge = challengeOf(predict(
      algorithmId,
      { operationType: 'init' },
      { operationType: opType }
    ));

    expect(challenge.validationRule.correctOptionId)
      .toBe(opType);

    const choices = challenge.options.map(o => o.id);

    expect(choices).toContain(opType);
    expect(new Set(choices).size).toBe(choices.length);
  });

  it('generates deterministic predictions without mutating frames', () => {
    const frames = Object.freeze([
      Object.freeze({
        operationType: 'compare',
        state: Object.freeze([5, 2]),
        comparing: Object.freeze([0, 1]),
      }),
      Object.freeze({
        operationType: 'swap',
        state: Object.freeze([2, 5]),
      }),
    ]);

    const options = {
      algorithmId: 'bubble-sort',
      frames,
      seed: 'deterministic-test',
    };

    const before = JSON.stringify(frames);

    expect(buildPredictionFromExecutionFrames(options))
      .toEqual(buildPredictionFromExecutionFrames(options));

    expect(JSON.stringify(frames)).toBe(before);
  });

  it('preserves explicit category overrides and step identity', () => {
    const challenge = challengeOf(
      buildPredictionFromExecutionFrames({
        algorithmId: 'bubble-sort',
        categoryKey: 'sorting',
        frames: [
          { opType: 'init' },
          { opType: 'compare' },
          { opType: 'swap' },
        ],
        currentStepIndex: 1,
      })
    );

    expect(challenge.id).toBe('pred-bubble-sort-step-1');
    expect(challenge.categoryKey).toBe('sorting');
    expect(challenge.validationRule.correctBoolean).toBe(true);
  });
});
