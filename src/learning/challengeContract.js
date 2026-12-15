/**
 * @file challengeContract.js
 * Versioned educational challenge contract, deterministic PRNG utilities,
 * and structural/educational validation for AlgoLens P04.
 */

export const CHALLENGE_CONTRACT_VERSION = 1;

export const CHALLENGE_TYPES = Object.freeze({
  PREDICTION: 'prediction',
  DEBUGGING: 'debugging',
  CONCEPT: 'concept',
  COMPLEXITY: 'complexity',
});

export const ANSWER_FORMATS = Object.freeze({
  SINGLE_CHOICE: 'single-choice',
  MULTI_SELECT: 'multi-select',
  TRUE_FALSE: 'true-false',
  NUMERIC: 'numeric',
  ORDERING: 'ordering',
  LINE_SELECT: 'line-select',
  LINE_AND_FIX: 'line-and-fix',
});

export const DIFFICULTIES = Object.freeze({
  BEGINNER: 'beginner',
  INTERMEDIATE: 'intermediate',
  ADVANCED: 'advanced',
});

export const HINT_LEVEL_LABELS = Object.freeze([
  'Conceptual Direction',
  'Algorithm Principle',
  'Detailed Reasoning',
  'Full Explanation',
]);

/**
 * Deterministic 32-bit FNV-1a string hash.
 * @param {string} input
 * @returns {number}
 */
export function hashSeed(input) {
  const str = String(input ?? 'algolens-seed');
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Mulberry32 deterministic PRNG.
 * @param {number|string} seed
 * @returns {() => number}
 */
export function createSeededRng(seed) {
  let state = typeof seed === 'number' ? seed >>> 0 : hashSeed(seed);
  if (state === 0) state = 0x6d2b79f5;
  return function next() {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Deterministic Fisher-Yates shuffle using a seeded RNG.
 * @template T
 * @param {T[]} items
 * @param {number|string} seed
 * @returns {T[]}
 */
export function deterministicShuffle(items, seed) {
  const copy = [...items];
  const rng = createSeededRng(seed);
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const VALID_TYPES = new Set(Object.values(CHALLENGE_TYPES));
const VALID_FORMATS = new Set(Object.values(ANSWER_FORMATS));
const VALID_DIFFICULTIES = new Set(Object.values(DIFFICULTIES));

/**
 * Validates a challenge definition against the versioned contract.
 * @param {object} challenge
 * @returns {{ valid: boolean, errors: string[] }}
 */
export function validateChallengeDefinition(challenge) {
  const errors = [];
  if (!challenge || typeof challenge !== 'object') {
    return { valid: false, errors: ['Challenge must be an object.'] };
  }

  if (typeof challenge.id !== 'string' || !challenge.id.trim()) {
    errors.push('Missing stable string id.');
  }
  if (challenge.version !== CHALLENGE_CONTRACT_VERSION) {
    errors.push(`Invalid contract version: expected ${CHALLENGE_CONTRACT_VERSION}.`);
  }
  if (typeof challenge.algorithmId !== 'string' || !challenge.algorithmId.trim()) {
    errors.push('Missing algorithmId.');
  }
  if (typeof challenge.categoryKey !== 'string' || !challenge.categoryKey.trim()) {
    errors.push('Missing categoryKey.');
  }
  if (!VALID_TYPES.has(challenge.type)) {
    errors.push(`Unsupported challenge type: ${challenge.type}`);
  }
  if (!VALID_DIFFICULTIES.has(challenge.difficulty)) {
    errors.push(`Invalid difficulty: ${challenge.difficulty}`);
  }
  if (typeof challenge.learningObjective !== 'string' || challenge.learningObjective.trim().length < 8) {
    errors.push('Missing or too-short learningObjective.');
  }
  if (typeof challenge.question !== 'string' || challenge.question.trim().length < 10) {
    errors.push('Missing or too-short question.');
  }
  if (!VALID_FORMATS.has(challenge.answerFormat)) {
    errors.push(`Unsupported answerFormat: ${challenge.answerFormat}`);
  }
  if (!challenge.validationRule || typeof challenge.validationRule !== 'object') {
    errors.push('Missing validationRule object.');
  } else {
    const { answerFormat, validationRule, options } = challenge;
    if (answerFormat === ANSWER_FORMATS.SINGLE_CHOICE) {
      if (!Array.isArray(options) || options.length < 2) {
        errors.push('single-choice requires at least 2 options.');
      } else if (!options.some((o) => o?.id === validationRule.correctOptionId)) {
        errors.push('single-choice correctOptionId must match one of options[].id.');
      }
    } else if (answerFormat === ANSWER_FORMATS.MULTI_SELECT) {
      if (!Array.isArray(options) || options.length < 2) {
        errors.push('multi-select requires at least 2 options.');
      } else if (
        !Array.isArray(validationRule.correctOptionIds) ||
        validationRule.correctOptionIds.length === 0 ||
        new Set(validationRule.correctOptionIds).size !==
          validationRule.correctOptionIds.length ||
        !validationRule.correctOptionIds.every((id) => options.some((o) => o?.id === id))
      ) {
        errors.push('multi-select correctOptionIds must be non-empty and match options[].id.');
      }
    } else if (answerFormat === ANSWER_FORMATS.TRUE_FALSE) {
      if (typeof validationRule.correctBoolean !== 'boolean') {
        errors.push('true-false requires boolean validationRule.correctBoolean.');
      }
    } else if (answerFormat === ANSWER_FORMATS.NUMERIC) {
      if (!Number.isFinite(validationRule.expectedNumber)) {
        errors.push('numeric requires finite validationRule.expectedNumber.');
      }

      if (
        validationRule.tolerance !== undefined &&
        (
          !Number.isFinite(validationRule.tolerance) ||
          validationRule.tolerance < 0
        )
      ) {
        errors.push('numeric tolerance must be finite and non-negative.');
      }
    } else if (answerFormat === ANSWER_FORMATS.ORDERING) {
      if (
        !Array.isArray(validationRule.correctOrder) ||
        validationRule.correctOrder.length < 2 ||
        !validationRule.correctOrder.every(
          id => typeof id === 'string' && id.trim()
        ) ||
        new Set(validationRule.correctOrder).size !==
          validationRule.correctOrder.length
      ) {
        errors.push('ordering requires validationRule.correctOrder array of length >= 2.');
      }
    } else if (answerFormat === ANSWER_FORMATS.LINE_SELECT || answerFormat === ANSWER_FORMATS.LINE_AND_FIX) {
      if (!Number.isInteger(validationRule.buggyLine) || validationRule.buggyLine < 1) {
        errors.push('debugging challenge requires integer validationRule.buggyLine >= 1.');
      }
      if (
        answerFormat === ANSWER_FORMATS.LINE_AND_FIX &&
        (!Array.isArray(options) || !options.some((o) => o?.id === validationRule.correctOptionId))
      ) {
        errors.push('line-and-fix requires options and matching validationRule.correctOptionId.');
      }
    }
  }

  if (!Array.isArray(challenge.hints) || challenge.hints.length !== 4) {
    errors.push('Challenge must provide exactly 4 progressive hints.');
  } else if (challenge.hints.some((h) => typeof h !== 'string' || !h.trim())) {
    errors.push('All 4 hints must be non-empty strings.');
  }

  if (typeof challenge.explanation !== 'string' || challenge.explanation.trim().length < 12) {
    errors.push('Missing or too-short explanation.');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}
