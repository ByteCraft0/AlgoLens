/**
 * @file revisionScheduler.js
 * Deterministic, explainable revision scheduler based on mistakes,
 * learning objectives, and spaced intervals using local-day semantics.
 */

import { getLocalDateKey } from '../services/storageService.js';
import { computeAlgorithmMastery, MASTERY_STATES } from './masteryModel.js';

const INTERVAL_DAYS_BY_SOLVE_COUNT = [1, 3, 7, 14];

function daysBetween(dayA, dayB) {
  if (!dayA || !dayB) return 0;
  const a = Date.parse(`${dayA}T00:00:00Z`);
  const b = Date.parse(`${dayB}T00:00:00Z`);
  if (Number.isNaN(a) || Number.isNaN(b)) return 0;
  return Math.floor((b - a) / 86400000);
}

/**
 * Generate prioritized, deterministic revision recommendations.
 * @param {{ attempts?: Array<object>, mistakes?: Array<object>, now?: Date, limit?: number }} params
 * @returns {Array<{
 *   algorithmId: string,
 *   categoryKey: string,
 *   priority: number,
 *   reason: string,
 *   recommendedChallengeIds: string[],
 *   dueStatus: 'overdue' | 'due_today' | 'mistake_review'
 * }>}
 */
export function buildRevisionRecommendations({
  attempts = [],
  mistakes = [],
  now = new Date(),
  limit = 8,
} = {}) {
  const todayKey = getLocalDateKey(now);
  const byAlgo = new Map();

  // 1. Unresolved mistakes get highest priority
  for (const m of Array.isArray(mistakes) ? mistakes : []) {
    if (!m || !m.algorithmId || m.resolvedOnRetry) continue;
    const entry = byAlgo.get(m.algorithmId) || {
      algorithmId: m.algorithmId,
      categoryKey: m.categoryKey || 'general',
      unresolvedMistakes: 0,
      challengeIds: new Set(),
      latestMistakeDay: m.localDay || todayKey,
    };
    entry.unresolvedMistakes += 1;
    entry.challengeIds.add(m.challengeId);
    if (m.localDay && m.localDay > entry.latestMistakeDay) {
      entry.latestMistakeDay = m.localDay;
    }
    byAlgo.set(m.algorithmId, entry);
  }

  const recommendations = [];

  for (const entry of byAlgo.values()) {
    recommendations.push({
      algorithmId: entry.algorithmId,
      categoryKey: entry.categoryKey,
      priority: 100 + entry.unresolvedMistakes * 15,
      reason: `${entry.unresolvedMistakes} unresolved mistake${entry.unresolvedMistakes > 1 ? 's' : ''} recorded (latest ${entry.latestMistakeDay}).`,
      recommendedChallengeIds: Array.from(entry.challengeIds),
      dueStatus: 'mistake_review',
    });
  }

  // 2. Spaced interval check for previously attempted algorithms not already queued for mistakes
  const attemptedAlgos = Array.from(
    new Set((Array.isArray(attempts) ? attempts : []).map((a) => a.algorithmId).filter(Boolean))
  ).sort();

  for (const algoId of attemptedAlgos) {
    if (byAlgo.has(algoId)) continue;
    const mastery = computeAlgorithmMastery(algoId, attempts, todayKey);
    const algoAttempts = attempts.filter((a) => a.algorithmId === algoId);
    const categoryKey = algoAttempts[0]?.categoryKey || 'general';
    const intervalIdx = Math.min(
      INTERVAL_DAYS_BY_SOLVE_COUNT.length - 1,
      Math.max(0, mastery.uniqueIndependentCorrect)
    );
    const intervalDays = INTERVAL_DAYS_BY_SOLVE_COUNT[intervalIdx];
    const elapsed = mastery.lastAttemptDay ? daysBetween(mastery.lastAttemptDay, todayKey) : 0;

    if (mastery.state === MASTERY_STATES.REVISION_RECOMMENDED || elapsed >= intervalDays) {
      const overdueDays = Math.max(0, elapsed - intervalDays);
      recommendations.push({
        algorithmId: algoId,
        categoryKey,
        priority: 60 + overdueDays * 5,
        reason:
          mastery.state === MASTERY_STATES.REVISION_RECOMMENDED
            ? mastery.reason
            : `Spaced revision interval (${intervalDays}d) reached after ${elapsed}d since ${mastery.lastAttemptDay}.`,
        recommendedChallengeIds: [],
        dueStatus: overdueDays > 0 ? 'overdue' : 'due_today',
      });
    }
  }

  recommendations.sort((a, b) => {
    if (b.priority !== a.priority) return b.priority - a.priority;
    return a.algorithmId.localeCompare(b.algorithmId);
  });

  return recommendations.slice(0, Math.max(1, limit));
}
