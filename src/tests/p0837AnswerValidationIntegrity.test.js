import { describe, it, expect } from 'vitest';

import {
  evaluateChallengeAnswer,
  formatCorrectAnswer,
} from '../learning/validator.js';

import {
  ANSWER_FORMATS,
  CHALLENGE_CONTRACT_VERSION,
  validateChallengeDefinition,
} from '../learning/challengeContract.js';

const F = ANSWER_FORMATS;

function challenge(answerFormat, validationRule, extra = {}) {
  return {
    id: 'validation-fixture',
    version: CHALLENGE_CONTRACT_VERSION,
    algorithmId: 'bubble-sort',
    categoryKey: 'sorting',
    type: 'concept',
    difficulty: 'beginner',
    learningObjective: 'Verify answer evaluation correctness.',
    question: 'Evaluate the supplied algorithm challenge.',
    answerFormat,
    validationRule,
    options: [
      { id: 'a', label: 'Alpha' },
      { id: 'b', label: 'Beta' },
      { id: 'c', label: 'Gamma' },
    ],
    hints: [
      'First hint',
      'Second hint',
      'Third hint',
      'Fourth hint',
    ],
    explanation: 'Independent expected answer explanation.',
    ...extra,
  };
}

function evaluate(format, rule, answer) {
  return evaluateChallengeAnswer(
    challenge(format, rule),
    answer
  );
}

function assertInvalid(result) {
  expect(result).toMatchObject({
    validSubmission: false,
    isCorrect: false,
  });
}

describe('Batch 4 - Numeric answer integrity', () => {
  it.each([
    '',
    ' ',
    '\t',
    '\n',
    ' \r\n ',
    null,
    undefined,
    true,
    false,
    [],
    [0],
    {},
    Infinity,
    -Infinity,
    NaN,
    'Infinity',
    'NaN',
    '0x10',
    '0b10',
    '0o10',
    '1,000',
    '2.3.4',
    '1e999',
  ])('rejects invalid numeric answer %j', answer => {
    assertInvalid(
      evaluate(
        F.NUMERIC,
        { expectedNumber: 0 },
        answer
      )
    );
  });

  it.each([
    0,
    '0',
    '-0',
    '+0',
    ' 0 ',
    '0.0',
    '0e10',
  ])('accepts valid zero representation %j', answer => {
    expect(
      evaluate(
        F.NUMERIC,
        { expectedNumber: 0 },
        answer
      )
    ).toMatchObject({
      validSubmission: true,
      isCorrect: true,
    });
  });

  it.each([
    [2.5, '2.5'],
    [-12, '-12'],
    [0.5, '.5'],
    [1000, '1e3'],
    [-0.01, '-1e-2'],
  ])('accepts decimal result %s', (expectedNumber, answer) => {
    expect(
      evaluate(
        F.NUMERIC,
        { expectedNumber },
        answer
      )
    ).toMatchObject({
      validSubmission: true,
      isCorrect: true,
    });
  });

  it('accepts values within the declared tolerance', () => {
    expect(
      evaluate(
        F.NUMERIC,
        {
          expectedNumber: 10,
          tolerance: 0.1,
        },
        10.05
      ).isCorrect
    ).toBe(true);
  });

  it('rejects incorrect values outside tolerance', () => {
    expect(
      evaluate(
        F.NUMERIC,
        {
          expectedNumber: 10,
          tolerance: 0.1,
        },
        10.2
      )
    ).toMatchObject({
      validSubmission: true,
      isCorrect: false,
    });
  });

  it('honors an exact zero tolerance', () => {
    expect(
      evaluate(
        F.NUMERIC,
        {
          expectedNumber: 1,
          tolerance: 0,
        },
        1.0000001
      ).isCorrect
    ).toBe(false);
  });

  it.each([
    Infinity,
    -Infinity,
    NaN,
    '10',
    null,
    undefined,
  ])('rejects malformed expected value %j', expectedNumber => {
    assertInvalid(
      evaluate(
        F.NUMERIC,
        { expectedNumber },
        10
      )
    );
  });

  it.each([
    -1,
    NaN,
    Infinity,
    -Infinity,
    '0.1',
    null,
  ])('rejects malformed tolerance %j', tolerance => {
    assertInvalid(
      evaluate(
        F.NUMERIC,
        {
          expectedNumber: 10,
          tolerance,
        },
        10
      )
    );
  });
});

describe('Batch 4 - Choice answer integrity', () => {
  it.each([
    ['a', true],
    ['b', false],
  ])('evaluates single choice %s', (answer, correct) => {
    expect(
      evaluate(
        F.SINGLE_CHOICE,
        { correctOptionId: 'a' },
        answer
      )
    ).toMatchObject({
      validSubmission: true,
      isCorrect: correct,
    });
  });

  it.each([
    '',
    ' ',
    null,
    true,
    1,
    [],
  ])('rejects invalid single choice %j', answer => {
    assertInvalid(
      evaluate(
        F.SINGLE_CHOICE,
        { correctOptionId: 'a' },
        answer
      )
    );
  });

  it('rejects a missing single-choice rule', () => {
    assertInvalid(
      evaluate(F.SINGLE_CHOICE, {}, 'a')
    );
  });

  it.each([
    [['a', 'b'], true],
    [['b', 'a'], true],
    [['a'], false],
    [['a', 'b', 'c'], false],
    [['c'], false],
  ])('evaluates complete multi-select sets', (answer, correct) => {
    expect(
      evaluate(
        F.MULTI_SELECT,
        { correctOptionIds: ['a', 'b'] },
        answer
      )
    ).toMatchObject({
      validSubmission: true,
      isCorrect: correct,
    });
  });

  it.each([
    null,
    'a',
    [],
    ['a', 'a', 'b'],
    ['a', null],
    ['a', ' '],
    ['a', 1],
  ].map(answer => [answer]))(
    'rejects malformed multi-select response %j',
    answer => {
      assertInvalid(
        evaluate(
          F.MULTI_SELECT,
          { correctOptionIds: ['a', 'b'] },
          answer
        )
      );
    }
  );

  it.each([
    {},
    { correctOptionIds: null },
    { correctOptionIds: [] },
    { correctOptionIds: 'a' },
    { correctOptionIds: ['a', 'a'] },
  ])('rejects malformed multi-select rule %j', rule => {
    assertInvalid(
      evaluate(F.MULTI_SELECT, rule, ['a'])
    );
  });

  it.each([
    [true, true, true],
    [false, false, true],
    [true, false, false],
    [false, true, false],
  ])('evaluates boolean answer %s', (expected, answer, correct) => {
    expect(
      evaluate(
        F.TRUE_FALSE,
        { correctBoolean: expected },
        answer
      )
    ).toMatchObject({
      validSubmission: true,
      isCorrect: correct,
    });
  });

  it.each([
    'true',
    'false',
    0,
    1,
    null,
  ])('rejects non-boolean response %j', answer => {
    assertInvalid(
      evaluate(
        F.TRUE_FALSE,
        { correctBoolean: false },
        answer
      )
    );
  });

  it('rejects malformed boolean definitions', () => {
    assertInvalid(
      evaluate(
        F.TRUE_FALSE,
        { correctBoolean: 'false' },
        false
      )
    );
  });
});

describe('Batch 4 - Ordering answer integrity', () => {
  const rule = {
    correctOrder: ['a', 'b', 'c'],
  };

  it('accepts the expected permutation', () => {
    expect(
      evaluate(
        F.ORDERING,
        rule,
        ['a', 'b', 'c']
      ).isCorrect
    ).toBe(true);
  });

  it('scores a wrong but complete permutation as incorrect', () => {
    expect(
      evaluate(
        F.ORDERING,
        rule,
        ['b', 'a', 'c']
      )
    ).toMatchObject({
      validSubmission: true,
      isCorrect: false,
    });
  });

  it.each([
    [],
    ['a', 'b'],
    ['a', 'a', 'c'],
    ['a', 'b', 'unknown'],
    ['a', 'b', null],
    null,
    'abc',
  ].map(answer => [answer]))(
    'rejects incomplete or malformed ordering %j',
    answer => {
      assertInvalid(
        evaluate(F.ORDERING, rule, answer)
      );
    }
  );

  it.each([
    {},
    { correctOrder: null },
    { correctOrder: 'abc' },
    { correctOrder: [] },
    { correctOrder: ['a'] },
    { correctOrder: ['a', 'a'] },
  ])('rejects malformed ordering definition %j', malformed => {
    assertInvalid(
      evaluate(
        F.ORDERING,
        malformed,
        ['a', 'b', 'c']
      )
    );
  });
});

describe('Batch 4 - Debugging answer integrity', () => {
  it.each([
    [2, true],
    ['2', true],
    [' 2 ', true],
    [3, false],
  ])('evaluates selected source line %j', (answer, correct) => {
    expect(
      evaluate(
        F.LINE_SELECT,
        { buggyLine: 2 },
        answer
      )
    ).toMatchObject({
      validSubmission: true,
      isCorrect: correct,
    });
  });

  it.each([
    true,
    false,
    null,
    undefined,
    '',
    ' ',
    0,
    -1,
    1.5,
    Infinity,
    '0x2',
    [2],
    {},
    Number.MAX_SAFE_INTEGER + 1,
  ])('rejects invalid line selection %j', answer => {
    assertInvalid(
      evaluate(
        F.LINE_SELECT,
        { buggyLine: 2 },
        answer
      )
    );
  });

  it.each([
    [2, 'a', true],
    [2, 'b', false],
    [3, 'a', false],
    [3, 'b', false],
  ])('evaluates line and fix %s %s', (line, fixOptionId, correct) => {
    expect(
      evaluate(
        F.LINE_AND_FIX,
        {
          buggyLine: 2,
          correctOptionId: 'a',
        },
        { line, fixOptionId }
      )
    ).toMatchObject({
      validSubmission: true,
      isCorrect: correct,
    });
  });

  it.each([
    null,
    {},
    { line: 2 },
    { fixOptionId: 'a' },
    { line: true, fixOptionId: 'a' },
    { line: 2, fixOptionId: ' ' },
  ])('rejects incomplete line-and-fix response %j', answer => {
    assertInvalid(
      evaluate(
        F.LINE_AND_FIX,
        {
          buggyLine: 2,
          correctOptionId: 'a',
        },
        answer
      )
    );
  });
});

describe('Batch 4 - Challenge definition and summary integrity', () => {
  it.each([
    Infinity,
    -Infinity,
    NaN,
    '12',
  ])('rejects invalid numeric definition %j', expectedNumber => {
    expect(
      validateChallengeDefinition(
        challenge(
          F.NUMERIC,
          { expectedNumber }
        )
      ).valid
    ).toBe(false);
  });

  it.each([
    NaN,
    Infinity,
    -1,
    '0.1',
  ])('rejects invalid definition tolerance %j', tolerance => {
    expect(
      validateChallengeDefinition(
        challenge(
          F.NUMERIC,
          {
            expectedNumber: 5,
            tolerance,
          }
        )
      ).valid
    ).toBe(false);
  });

  it('accepts a valid numeric definition', () => {
    expect(
      validateChallengeDefinition(
        challenge(
          F.NUMERIC,
          {
            expectedNumber: 0,
            tolerance: 0,
          }
        )
      )
    ).toEqual({
      valid: true,
      errors: [],
    });
  });

  it('rejects duplicate expected multi-select identifiers', () => {
    expect(
      validateChallengeDefinition(
        challenge(
          F.MULTI_SELECT,
          { correctOptionIds: ['a', 'a'] }
        )
      ).valid
    ).toBe(false);
  });

  it('rejects duplicate expected ordering identifiers', () => {
    expect(
      validateChallengeDefinition(
        challenge(
          F.ORDERING,
          { correctOrder: ['a', 'a'] }
        )
      ).valid
    ).toBe(false);
  });

  it('handles malformed option entries without throwing', () => {
    const result = validateChallengeDefinition(
      challenge(
        F.SINGLE_CHOICE,
        { correctOptionId: 'a' },
        { options: [null, {}] }
      )
    );

    expect(result.valid).toBe(false);
  });

  it.each([
    [F.SINGLE_CHOICE, { correctOptionId: 'a' }, 'Alpha'],
    [F.MULTI_SELECT, { correctOptionIds: ['a', 'b'] }, 'Alpha; Beta'],
    [F.TRUE_FALSE, { correctBoolean: false }, 'False'],
    [F.NUMERIC, { expectedNumber: 0 }, '0'],
    [F.ORDERING, { correctOrder: ['a', 'b'] }, 'Alpha -> Beta'],
    [F.LINE_SELECT, { buggyLine: 2 }, 'Line 2'],
    [F.LINE_AND_FIX, { buggyLine: 2, correctOptionId: 'a' }, 'Line 2: Alpha'],
  ])('formats correct answer for %s', (format, rule, expected) => {
    expect(
      formatCorrectAnswer(
        challenge(format, rule)
      )
    ).toBe(expected);
  });

  it('handles malformed option collections in summaries', () => {
    expect(
      formatCorrectAnswer(
        challenge(
          F.SINGLE_CHOICE,
          { correctOptionId: 'a' },
          { options: null }
        )
      )
    ).toBe('a');
  });

  it('handles null entries in option summaries', () => {
    expect(
      formatCorrectAnswer(
        challenge(
          F.SINGLE_CHOICE,
          { correctOptionId: 'a' },
          {
            options: [
              null,
              { id: 'a', label: 'Alpha' },
            ],
          }
        )
      )
    ).toBe('Alpha');
  });

  it('handles malformed ordering summaries', () => {
    expect(
      formatCorrectAnswer(
        challenge(
          F.ORDERING,
          { correctOrder: 'invalid' }
        )
      )
    ).toBe('');
  });

  it('handles malformed multi-select summaries', () => {
    expect(
      formatCorrectAnswer(
        challenge(
          F.MULTI_SELECT,
          { correctOptionIds: {} }
        )
      )
    ).toBe('');
  });

  it('rejects unsupported answer formats', () => {
    assertInvalid(
      evaluate('unsupported', {}, 'a')
    );
  });

  it('rejects a missing challenge', () => {
    assertInvalid(
      evaluateChallengeAnswer(null, 'a')
    );
  });
});