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

  if (answerFormat === ANSWER_FORMATS.SINGLE_CHOICE) {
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
    if (!Array.isArray(learnerAnswer) || learnerAnswer.length === 0) {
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
    const parsed = typeof learnerAnswer === 'number'
      ? learnerAnswer
      : Number(String(learnerAnswer ?? '').trim());
    if (learnerAnswer === '' || learnerAnswer === null || learnerAnswer === undefined || !Number.isFinite(parsed)) {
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
    if (!Array.isArray(learnerAnswer) || learnerAnswer.length !== validationRule.correctOrder.length) {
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
    const lineNum = Number(learnerAnswer);
    if (!Number.isInteger(lineNum) || lineNum < 1) {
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
    const selectedLine = Number(learnerAnswer?.line);
    const selectedFix = learnerAnswer?.fixOptionId;
    if (!Number.isInteger(selectedLine) || selectedLine < 1 || typeof selectedFix !== 'string' || !selectedFix) {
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
  const { answerFormat, validationRule, options = [] } = challenge;
  const optText = (id) => options.find((o) => o.id === id)?.label || id;

  switch (answerFormat) {
    case ANSWER_FORMATS.SINGLE_CHOICE:
      return optText(validationRule.correctOptionId);
    case ANSWER_FORMATS.MULTI_SELECT:
      return (validationRule.correctOptionIds || []).map(optText).join('; ');
    case ANSWER_FORMATS.TRUE_FALSE:
      return validationRule.correctBoolean ? 'True' : 'False';
    case ANSWER_FORMATS.NUMERIC:
      return String(validationRule.expectedNumber);
    case ANSWER_FORMATS.ORDERING:
      return (validationRule.correctOrder || []).map(optText).join(' -> ');
    case ANSWER_FORMATS.LINE_SELECT:
      return `Line ${validationRule.buggyLine}`;
    case ANSWER_FORMATS.LINE_AND_FIX:
      return `Line ${validationRule.buggyLine}: ${optText(validationRule.correctOptionId)}`;
    default:
      return '';
  }
}
