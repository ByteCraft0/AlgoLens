/**
 * @file hintEngine.js
 * 4-level progressive hint disclosure for P04.
 * Distinguishes independent solves from guided solves without penalizing learners.
 */

import { HINT_LEVEL_LABELS } from './challengeContract.js';

export const MAX_HINT_LEVEL = 4;

/**
 * Return the list of revealed hint objects up to `revealedCount` (0..4).
 * @param {object} challenge
 * @param {number} revealedCount
 * @returns {Array<{ level: number, label: string, text: string }>}
 */
export function getRevealedHints(challenge, revealedCount = 0) {
  const hints = Array.isArray(challenge?.hints) ? challenge.hints : [];
  const count = Math.max(0, Math.min(MAX_HINT_LEVEL, Math.floor(Number(revealedCount) || 0), hints.length));
  const result = [];
  for (let i = 0; i < count; i += 1) {
    result.push({
      level: i + 1,
      label: HINT_LEVEL_LABELS[i] || `Hint ${i + 1}`,
      text: hints[i],
    });
  }
  return result;
}

/**
 * Determine next hint count when learner requests one more hint.
 * @param {number} currentCount
 * @param {object} challenge
 * @returns {number}
 */
export function revealNextHintCount(currentCount, challenge) {
  const maxAvailable = Array.isArray(challenge?.hints) ? Math.min(MAX_HINT_LEVEL, challenge.hints.length) : 0;
  const current = Math.max(0, Math.floor(Number(currentCount) || 0));
  return Math.min(maxAvailable, current + 1);
}

/**
 * Classify solve mode for mastery evidence.
 * @param {boolean} isCorrect
 * @param {number} hintsUsed
 * @returns {'independent_correct' | 'guided_correct' | 'incorrect'}
 */
export function classifyAttemptOutcome(isCorrect, hintsUsed = 0) {
  if (!isCorrect) return 'incorrect';
  return Number(hintsUsed) > 0 ? 'guided_correct' : 'independent_correct';
}
