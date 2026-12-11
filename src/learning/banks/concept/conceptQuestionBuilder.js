/**
 * @file conceptQuestionBuilder.js
 * Shared builder helpers for category-split P04 concept quiz banks.
 * Ensures every question conforms to CHALLENGE_CONTRACT_VERSION = 1.
 */

import {
  ANSWER_FORMATS,
  CHALLENGE_CONTRACT_VERSION,
  CHALLENGE_TYPES,
  DIFFICULTIES,
} from '../../challengeContract.js';

export function makeConceptQuestion({
  id,
  algorithmId,
  categoryKey,
  difficulty = DIFFICULTIES.BEGINNER,
  learningObjective,
  question,
  answerFormat,
  options,
  validationRule,
  hints,
  explanation,
  tags = [],
}) {
  return {
    id,
    version: CHALLENGE_CONTRACT_VERSION,
    algorithmId,
    categoryKey,
    type: CHALLENGE_TYPES.CONCEPT,
    difficulty,
    learningObjective,
    question,
    answerFormat,
    ...(options ? { options } : {}),
    validationRule,
    hints,
    explanation,
    tags,
    sourceSystem: 'curriculum',
  };
}

/**
 * Build 3 distinct concept questions (Behavior/Precondition, Complexity/Trade-off, Misconception/Use-case)
 * from a verified algorithm fact record.
 * @param {string} categoryKey
 * @param {{
 *   id: string,
 *   name: string,
 *   behaviorQ: { q: string, options: Array<{id:string,label:string}>, correct: string, obj: string, hints: string[], exp: string, diff?: string },
 *   complexityQ: { q: string, options?: Array<{id:string,label:string}>, correct?: string, multiCorrect?: string[], expectedNum?: number, obj: string, hints: string[], exp: string, diff?: string },
 *   misconceptionQ: { q: string, correctBool?: boolean, options?: Array<{id:string,label:string}>, correct?: string, multiCorrect?: string[], obj: string, hints: string[], exp: string, diff?: string }
 * }} spec
 */
export function buildThreeConceptQuestions(categoryKey, spec) {
  const { id: algorithmId, behaviorQ, complexityQ, misconceptionQ } = spec;

  const q1 = makeConceptQuestion({
    id: `cq-${algorithmId}-1`,
    algorithmId,
    categoryKey,
    difficulty: behaviorQ.diff || DIFFICULTIES.BEGINNER,
    learningObjective: behaviorQ.obj,
    question: behaviorQ.q,
    answerFormat: ANSWER_FORMATS.SINGLE_CHOICE,
    options: behaviorQ.options,
    validationRule: { correctOptionId: behaviorQ.correct },
    hints: behaviorQ.hints,
    explanation: behaviorQ.exp,
    tags: ['behavior', 'invariant'],
  });

  let q2Format = ANSWER_FORMATS.SINGLE_CHOICE;
  let q2Rule = { correctOptionId: complexityQ.correct };
  if (Array.isArray(complexityQ.multiCorrect)) {
    q2Format = ANSWER_FORMATS.MULTI_SELECT;
    q2Rule = { correctOptionIds: complexityQ.multiCorrect };
  } else if (typeof complexityQ.expectedNum === 'number') {
    q2Format = ANSWER_FORMATS.NUMERIC;
    q2Rule = { expectedNumber: complexityQ.expectedNum, tolerance: 0 };
  }

  const q2 = makeConceptQuestion({
    id: `cq-${algorithmId}-2`,
    algorithmId,
    categoryKey,
    difficulty: complexityQ.diff || DIFFICULTIES.INTERMEDIATE,
    learningObjective: complexityQ.obj,
    question: complexityQ.q,
    answerFormat: q2Format,
    options: complexityQ.options,
    validationRule: q2Rule,
    hints: complexityQ.hints,
    explanation: complexityQ.exp,
    tags: ['complexity', 'trade-off'],
  });

  let q3Format = ANSWER_FORMATS.TRUE_FALSE;
  let q3Rule = { correctBoolean: misconceptionQ.correctBool };
  if (Array.isArray(misconceptionQ.multiCorrect)) {
    q3Format = ANSWER_FORMATS.MULTI_SELECT;
    q3Rule = { correctOptionIds: misconceptionQ.multiCorrect };
  } else if (misconceptionQ.correct) {
    q3Format = ANSWER_FORMATS.SINGLE_CHOICE;
    q3Rule = { correctOptionId: misconceptionQ.correct };
  }

  const q3 = makeConceptQuestion({
    id: `cq-${algorithmId}-3`,
    algorithmId,
    categoryKey,
    difficulty: misconceptionQ.diff || DIFFICULTIES.INTERMEDIATE,
    learningObjective: misconceptionQ.obj,
    question: misconceptionQ.q,
    answerFormat: q3Format,
    options: misconceptionQ.options,
    validationRule: q3Rule,
    hints: misconceptionQ.hints,
    explanation: misconceptionQ.exp,
    tags: ['misconception', 'use-case'],
  });

  return [q1, q2, q3];
}
