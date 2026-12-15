/**
 * @file validator.js
 * Independent answer evaluation for all P04 challenge answer formats.
 */

import { ANSWER_FORMATS } from './challengeContract.js';

function arraysEqualOrdered(a, b) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

function setsEqual(a, b) {
  const sa = new Set(a);
  const sb = new Set(b);
  if (sa.size !== sb.size) return false;
  for (const item of sa) {
    if (!sb.has(item)) return false;
  }
  return true;
}

/**
 * Evaluate a learner response against a challenge's validationRule.
 * @param {object} challenge
 * @param {unknown} learnerAnswer
 * @returns {{
 *   validSubmission: boolean,
 *   isCorrect: boolean,
 *   feedback: string,
 *   correctSummary: string,
 *   error?: string
 * }}
 */
function invalidDefinition() {
  return {
    validSubmission: false,
    isCorrect: false,
    feedback: 'Challenge definition is invalid.',
    correctSummary: '',
    error: 'Invalid validationRule',
  };
}

function isIdentifier(value) {
  return typeof value === 'string' &&
    value.trim().length > 0;
}

function isIdentifierList(values) {
  return Array.isArray(values) &&
    values.length > 0 &&
    values.every(isIdentifier) &&
    new Set(values).size === values.length;
}

function parseNumericAnswer(value) {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : NaN;
  }

  if (typeof value !== 'string') return NaN;

  const text = value.trim();

  if (!text) return NaN;

  if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(text)) {
    return NaN;
  }

  const parsed = Number(text);

  return Number.isFinite(parsed)
    ? parsed
    : NaN;
}

function parseLineNumber(value) {
  if (typeof value === 'string') {
    if (!/^\d+$/.test(value.trim())) {
      return NaN;
    }
    value = Number(value);
  }

  return Number.isSafeInteger(value) && value >= 1
    ? value
    : NaN;
}

export function evaluateChallengeAnswer(challenge, learnerAnswer) {
  if (!challenge || !challenge.validationRule) {
    return {
      validSubmission: false,
      isCorrect: false,
      feedback: 'Challenge definition is incomplete.',
      correctSummary: '',
      error: 'Missing validationRule',
    };
  }

  const { answerFormat, validationRule } = challenge;

  if (
    typeof validationRule !== 'object' ||
    Array.isArray(validationRule)
  ) {
    return invalidDefinition();
  }

  if (answerFormat === ANSWER_FORMATS.SINGLE_CHOICE) {
    if (!isIdentifier(validationRule.correctOptionId)) {
      return invalidDefinition();
    }
    if (typeof learnerAnswer !== 'string' || !learnerAnswer.trim()) {
      return {
        validSubmission: false,
        isCorrect: false,
        feedback: 'Select one option before submitting.',
        correctSummary: formatCorrectAnswer(challenge),
      };
    }
    const isCorrect = learnerAnswer === validationRule.correctOptionId;
    return {
      validSubmission: true,
      isCorrect,
      feedback: isCorrect ? 'Correct.' : 'Not quite. Review the explanation or try a hint.',
      correctSummary: formatCorrectAnswer(challenge),
    };
  }

  if (answerFormat === ANSWER_FORMATS.MULTI_SELECT) {
    if (!isIdentifierList(validationRule.correctOptionIds)) {
      return invalidDefinition();
    }

    if (!isIdentifierList(learnerAnswer)) {
      return {
        validSubmission: false,
        isCorrect: false,
        feedback: 'Select at least one option before submitting.',
        correctSummary: formatCorrectAnswer(challenge),
      };
    }
    const isCorrect = setsEqual(learnerAnswer, validationRule.correctOptionIds);
    return {
      validSubmission: true,
      isCorrect,
      feedback: isCorrect
        ? 'Correct — all required choices selected.'
        : 'Selection does not match the complete set of true statements.',
      correctSummary: formatCorrectAnswer(challenge),
    };
  }

  if (answerFormat === ANSWER_FORMATS.TRUE_FALSE) {
    if (typeof validationRule.correctBoolean !== 'boolean') {
      return invalidDefinition();
    }

    if (typeof learnerAnswer !== 'boolean') {
      return {
        validSubmission: false,
        isCorrect: false,
        feedback: 'Choose True or False before submitting.',
        correctSummary: formatCorrectAnswer(challenge),
      };
    }
    const isCorrect = learnerAnswer === validationRule.correctBoolean;
    return {
      validSubmission: true,
      isCorrect,
      feedback: isCorrect ? 'Correct.' : 'Incorrect truth value.',
      correctSummary: formatCorrectAnswer(challenge),
    };
  }

  if (answerFormat === ANSWER_FORMATS.NUMERIC) {
    if (!Number.isFinite(validationRule.expectedNumber)) {
      return invalidDefinition();
    }

    if (
      validationRule.tolerance !== undefined &&
      (
        !Number.isFinite(validationRule.tolerance) ||
        validationRule.tolerance < 0
      )
    ) {
      return invalidDefinition();
    }

    const parsed = parseNumericAnswer(learnerAnswer);

    if (!Number.isFinite(parsed)) {
      return {
        validSubmission: false,
        isCorrect: false,
        feedback: 'Enter a valid numeric value.',
        correctSummary: formatCorrectAnswer(challenge),
      };
    }
    const tol = typeof validationRule.tolerance === 'number' ? Math.max(0, validationRule.tolerance) : 1e-6;
    const isCorrect = Math.abs(parsed - validationRule.expectedNumber) <= tol;
    return {
      validSubmission: true,
      isCorrect,
      feedback: isCorrect ? 'Correct numeric result.' : `Expected ${validationRule.expectedNumber}.`,
      correctSummary: formatCorrectAnswer(challenge),
    };
  }

  if (answerFormat === ANSWER_FORMATS.ORDERING) {
    if (
      !isIdentifierList(validationRule.correctOrder) ||
      validationRule.correctOrder.length < 2
    ) {
      return invalidDefinition();
    }

    if (
      !isIdentifierList(learnerAnswer) ||
      learnerAnswer.length !== validationRule.correctOrder.length ||
      !learnerAnswer.every(
        id => validationRule.correctOrder.includes(id)
      )
    ) {
      return {
        validSubmission: false,
        isCorrect: false,
        feedback: 'Order all items before submitting.',
        correctSummary: formatCorrectAnswer(challenge),
      };
    }
    const isCorrect = arraysEqualOrdered(learnerAnswer, validationRule.correctOrder);
    return {
      validSubmission: true,
      isCorrect,
      feedback: isCorrect ? 'Correct order.' : 'The sequence order is not right yet.',
      correctSummary: formatCorrectAnswer(challenge),
    };
  }

  if (answerFormat === ANSWER_FORMATS.LINE_SELECT) {
    if (
      !Number.isSafeInteger(validationRule.buggyLine) ||
      validationRule.buggyLine < 1
    ) {
      return invalidDefinition();
    }

    const lineNum = parseLineNumber(learnerAnswer);

    if (!Number.isSafeInteger(lineNum)) {
      return {
        validSubmission: false,
        isCorrect: false,
        feedback: 'Select the defective source line first.',
        correctSummary: formatCorrectAnswer(challenge),
      };
    }
    const isCorrect = lineNum === validationRule.buggyLine;
    return {
      validSubmission: true,
      isCorrect,
      feedback: isCorrect
        ? `Correct — defect identified on line ${validationRule.buggyLine}.`
        : `Line ${lineNum} is not the primary defect.`,
      correctSummary: formatCorrectAnswer(challenge),
    };
  }

  if (answerFormat === ANSWER_FORMATS.LINE_AND_FIX) {
    if (
      !Number.isSafeInteger(validationRule.buggyLine) ||
      validationRule.buggyLine < 1 ||
      !isIdentifier(validationRule.correctOptionId)
    ) {
      return invalidDefinition();
    }

    const selectedLine = parseLineNumber(learnerAnswer?.line);
    const selectedFix = learnerAnswer?.fixOptionId;

    if (
      !Number.isSafeInteger(selectedLine) ||
      !isIdentifier(selectedFix)
    ) {
      return {
        validSubmission: false,
        isCorrect: false,
        feedback: 'Select both the defective line and a correction choice.',
        correctSummary: formatCorrectAnswer(challenge),
      };
    }
    const lineOk = selectedLine === validationRule.buggyLine;
    const fixOk = selectedFix === validationRule.correctOptionId;
    const isCorrect = lineOk && fixOk;
    let feedback = 'Both line and fix are correct.';
    if (!lineOk && !fixOk) {
      feedback = 'Neither the selected line nor the fix matches the defect.';
    } else if (!lineOk) {
      feedback = 'The fix is right, but the selected line number is not the defective line.';
    } else if (!fixOk) {
      feedback = `Line ${selectedLine} is the defective line, but that replacement does not fix the bug.`;
    }
    return {
      validSubmission: true,
      isCorrect,
      feedback,
      correctSummary: formatCorrectAnswer(challenge),
    };
  }

  return {
    validSubmission: false,
    isCorrect: false,
    feedback: `Unsupported answer format: ${answerFormat}`,
    correctSummary: '',
  };
}

/**
 * Format a human-readable representation of the expected correct answer.
 * @param {object} challenge
 * @returns {string}
 */
export function formatCorrectAnswer(challenge) {
  if (!challenge?.validationRule) return '';
  const { answerFormat, validationRule } = challenge;

  const options = Array.isArray(challenge.options)
    ? challenge.options
    : [];

  const optText = id =>
    options.find(option => option?.id === id)?.label ||
    String(id ?? '');

  switch (answerFormat) {
    case ANSWER_FORMATS.SINGLE_CHOICE:
      return optText(validationRule.correctOptionId);
    case ANSWER_FORMATS.MULTI_SELECT:
      return Array.isArray(validationRule.correctOptionIds)
        ? validationRule.correctOptionIds.map(optText).join('; ')
        : '';
    case ANSWER_FORMATS.TRUE_FALSE:
      return validationRule.correctBoolean ? 'True' : 'False';
    case ANSWER_FORMATS.NUMERIC:
      return String(validationRule.expectedNumber);
    case ANSWER_FORMATS.ORDERING:
      return Array.isArray(validationRule.correctOrder)
        ? validationRule.correctOrder.map(optText).join(' -> ')
        : '';
    case ANSWER_FORMATS.LINE_SELECT:
      return `Line ${validationRule.buggyLine}`;
    case ANSWER_FORMATS.LINE_AND_FIX:
      return `Line ${validationRule.buggyLine}: ${optText(validationRule.correctOptionId)}`;
    default:
      return '';
  }
}
