/**
 * @file practiceSession.js
 * Guided practice session lifecycle: deterministic generation, duplicate prevention,
 * progress tracking, pause/resume, skip, and summary.
 */

import { deterministicShuffle } from './challengeContract.js';
import { evaluateChallengeAnswer } from './validator.js';
import { classifyAttemptOutcome } from './hintEngine.js';

export const SESSION_LENGTHS = Object.freeze({
  quick: 5,
  standard: 10,
  extended: 20,
});

/**
 * Create a deterministic guided practice session from available validated challenges.
 * Never fabricates questions if inventory is smaller than requested.
 */
export function createPracticeSession({
  challenges = [],
  preset = 'standard',
  scope = 'mixed',
  categoryKey = null,
  algorithmId = null,
  challengeType = null,
  difficulty = null,
  seed = 'algolens-practice-v1',
  sessionId = null,
  now = new Date(),
} = {}) {
  const requestedCount = SESSION_LENGTHS[preset] || SESSION_LENGTHS.standard;

  let pool = Array.isArray(challenges) ? [...challenges] : [];

  if (categoryKey && categoryKey !== 'all') {
    pool = pool.filter((c) => c.categoryKey === categoryKey);
  }
  if (algorithmId) {
    pool = pool.filter((c) => c.algorithmId === algorithmId);
  }
  if (challengeType && challengeType !== 'all') {
    pool = pool.filter((c) => c.type === challengeType);
  }
  if (difficulty && difficulty !== 'all') {
    pool = pool.filter((c) => c.difficulty === difficulty);
  }

  // Deduplicate by stable challenge id
  const uniqueMap = new Map();
  for (const item of pool) {
    if (item && item.id && !uniqueMap.has(item.id)) {
      uniqueMap.set(item.id, item);
    }
  }
  const deduplicated = Array.from(uniqueMap.values());
  const shuffled = deterministicShuffle(deduplicated, seed);
  const selected = shuffled.slice(0, requestedCount);

  return {
    id: sessionId || `ps-${seed}-${now.getTime()}`,
    preset,
    scope,
    seed,
    requestedCount,
    availableCount: deduplicated.length,
    challengeIds: selected.map((c) => c.id),
    currentIndex: 0,
    status: selected.length > 0 ? 'active' : 'empty', // 'active' | 'paused' | 'completed' | 'empty'
    responses: {}, // challengeId -> { outcome, isCorrect, skipped, hintsUsed, learnerAnswer, feedback, correctSummary }
    startedAt: now.toISOString(),
    updatedAt: now.toISOString(),
  };
}

/**
 * Submit an answer for the current challenge in a session.
 */
export function submitSessionAnswer(session, challenge, learnerAnswer, hintsUsed = 0, now = new Date()) {
  if (!session || !challenge) return { session, evaluation: null };
  const evaluation = evaluateChallengeAnswer(challenge, learnerAnswer);
  if (!evaluation.validSubmission) {
    return { session, evaluation };
  }

  const outcome = classifyAttemptOutcome(evaluation.isCorrect, hintsUsed);
  const nextResponses = {
    ...session.responses,
    [challenge.id]: {
      challengeId: challenge.id,
      algorithmId: challenge.algorithmId,
      categoryKey: challenge.categoryKey,
      challengeType: challenge.type,
      difficulty: challenge.difficulty,
      isCorrect: evaluation.isCorrect,
      skipped: false,
      hintsUsed,
      outcome,
      learnerAnswer,
      feedback: evaluation.feedback,
      correctSummary: evaluation.correctSummary,
      answeredAt: now.toISOString(),
    },
  };

  return {
    session: {
      ...session,
      responses: nextResponses,
      updatedAt: now.toISOString(),
    },
    evaluation,
  };
}

/**
 * Skip the current challenge and advance index (or complete if at end).
 */
export function skipSessionChallenge(session, challengeId, now = new Date()) {
  if (!session || !challengeId) return session;
  const nextResponses = {
    ...session.responses,
    [challengeId]: session.responses[challengeId] || {
      challengeId,
      isCorrect: false,
      skipped: true,
      hintsUsed: 0,
      outcome: 'skipped',
      answeredAt: now.toISOString(),
    },
  };
  return advanceSessionIndex({
    ...session,
    responses: nextResponses,
    updatedAt: now.toISOString(),
  });
}

export function advanceSessionIndex(session, now = new Date()) {
  if (!session) return session;
  const nextIdx = session.currentIndex + 1;
  if (nextIdx >= session.challengeIds.length) {
    return {
      ...session,
      currentIndex: Math.max(0, session.challengeIds.length - 1),
      status: 'completed',
      updatedAt: now.toISOString(),
    };
  }
  return {
    ...session,
    currentIndex: nextIdx,
    updatedAt: now.toISOString(),
  };
}

export function pausePracticeSession(session, now = new Date()) {
  if (!session || session.status === 'completed') return session;
  return { ...session, status: 'paused', updatedAt: now.toISOString() };
}

export function resumePracticeSession(session, now = new Date()) {
  if (!session || session.status === 'completed') return session;
  return { ...session, status: 'active', updatedAt: now.toISOString() };
}

/**
 * Compute session summary metrics.
 */
export function summarizePracticeSession(session) {
  const total = session?.challengeIds?.length || 0;
  const entries = Object.values(session?.responses || {});
  const independentCorrect = entries.filter((r) => r.outcome === 'independent_correct').length;
  const guidedCorrect = entries.filter((r) => r.outcome === 'guided_correct').length;
  const incorrect = entries.filter((r) => !r.skipped && r.isCorrect === false).length;
  const skipped = entries.filter((r) => r.skipped).length;
  const answered = independentCorrect + guidedCorrect + incorrect;
  const incorrectIds = entries.filter((r) => !r.skipped && r.isCorrect === false).map((r) => r.challengeId);

  return {
    total,
    answered,
    independentCorrect,
    guidedCorrect,
    incorrect,
    skipped,
    accuracyPercent: answered > 0 ? Math.round(((independentCorrect + guidedCorrect) / answered) * 100) : 0,
    incorrectIds,
  };
}
