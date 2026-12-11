/**
 * @file masteryModel.js
 * Transparent, evidence-based mastery computation for P04.
 * Repeat attempts on the same challenge do not artificially inflate mastery,
 * and passive page visits never grant mastery.
 */

export const MASTERY_STATES = Object.freeze({
  NOT_ATTEMPTED: 'not_attempted',
  INTRODUCED: 'introduced',
  PRACTICING: 'practicing',
  DEVELOPING: 'developing',
  DEMONSTRATED: 'demonstrated',
  REVISION_RECOMMENDED: 'revision_recommended',
});

export const MASTERY_LABELS = Object.freeze({
  not_attempted: 'Not Attempted',
  introduced: 'Introduced',
  practicing: 'Practicing',
  developing: 'Developing Understanding',
  demonstrated: 'Demonstrated Understanding',
  revision_recommended: 'Revision Recommended',
});

const STALE_REVISION_DAYS = 14;

function daysBetweenLocalDays(dayA, dayB) {
  if (!dayA || !dayB) return 0;
  const a = Date.parse(`${dayA}T00:00:00Z`);
  const b = Date.parse(`${dayB}T00:00:00Z`);
  if (Number.isNaN(a) || Number.isNaN(b)) return 0;
  return Math.floor((b - a) / 86400000);
}

/**
 * Compute mastery evidence for a single algorithm from real attempt records.
 * @param {string} algorithmId
 * @param {Array<object>} attempts
 * @param {string} todayLocalDay YYYY-MM-DD
 * @returns {object}
 */
export function computeAlgorithmMastery(algorithmId, attempts = [], todayLocalDay = null) {
  const algoAttempts = (Array.isArray(attempts) ? attempts : []).filter(
    (a) => a && a.algorithmId === algorithmId
  );

  if (algoAttempts.length === 0) {
    return {
      algorithmId,
      state: MASTERY_STATES.NOT_ATTEMPTED,
      label: MASTERY_LABELS.not_attempted,
      totalAttempts: 0,
      uniqueChallengesAttempted: 0,
      uniqueIndependentCorrect: 0,
      uniqueGuidedCorrect: 0,
      incorrectAttempts: 0,
      difficultiesCleared: [],
      lastAttemptDay: null,
      reason: 'No practice attempts recorded yet.',
    };
  }

  // Group by unique challengeId so repeating the same question cannot inflate mastery
  const byChallenge = new Map();
  let incorrectAttempts = 0;
  let lastAttemptDay = null;
  let latestOutcomeIsIncorrect = false;

  // Attempts are newest-first when from storage, but sort defensively by timestamp desc
  const sorted = [...algoAttempts].sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp));
  if (sorted[0]) {
    lastAttemptDay = sorted[0].localDay || null;
    latestOutcomeIsIncorrect = !sorted[0].isCorrect;
  }

  for (const att of sorted) {
    if (!att.isCorrect) incorrectAttempts += 1;
    const prev = byChallenge.get(att.challengeId);
    if (!prev) {
      byChallenge.set(att.challengeId, {
        bestOutcome: att.outcome,
        difficulty: att.difficulty || 'beginner',
        latestIsCorrect: att.isCorrect,
      });
    } else {
      // Independent correct > guided correct > incorrect
      if (att.outcome === 'independent_correct') {
        prev.bestOutcome = 'independent_correct';
      } else if (att.outcome === 'guided_correct' && prev.bestOutcome === 'incorrect') {
        prev.bestOutcome = 'guided_correct';
      }
    }
  }

  let uniqueIndependentCorrect = 0;
  let uniqueGuidedCorrect = 0;
  const difficultiesCleared = new Set();

  for (const entry of byChallenge.values()) {
    if (entry.bestOutcome === 'independent_correct') {
      uniqueIndependentCorrect += 1;
      difficultiesCleared.add(entry.difficulty);
    } else if (entry.bestOutcome === 'guided_correct') {
      uniqueGuidedCorrect += 1;
      difficultiesCleared.add(entry.difficulty);
    }
  }

  const uniqueSolved = uniqueIndependentCorrect + uniqueGuidedCorrect;
  const daysSinceLast = todayLocalDay && lastAttemptDay ? daysBetweenLocalDays(lastAttemptDay, todayLocalDay) : 0;

  let state = MASTERY_STATES.INTRODUCED;
  let reason = 'Started attempting challenges for this algorithm.';

  if (uniqueIndependentCorrect >= 3 || (uniqueIndependentCorrect >= 2 && uniqueSolved >= 3)) {
    if (latestOutcomeIsIncorrect || daysSinceLast >= STALE_REVISION_DAYS) {
      state = MASTERY_STATES.REVISION_RECOMMENDED;
      reason = latestOutcomeIsIncorrect
        ? 'Recent incorrect response detected after prior mastery.'
        : `Last practiced ${daysSinceLast} days ago; spaced revision recommended.`;
    } else {
      state = MASTERY_STATES.DEMONSTRATED;
      reason = `Solved ${uniqueIndependentCorrect} unique challenges independently.`;
    }
  } else if (uniqueIndependentCorrect >= 1 && uniqueSolved >= 2) {
    if (latestOutcomeIsIncorrect && incorrectAttempts >= 2) {
      state = MASTERY_STATES.REVISION_RECOMMENDED;
      reason = 'Multiple recent mistakes suggest targeted review.';
    } else {
      state = MASTERY_STATES.DEVELOPING;
      reason = `${uniqueIndependentCorrect} independent and ${uniqueGuidedCorrect} guided unique solves.`;
    }
  } else if (uniqueSolved >= 1 || algoAttempts.length >= 2) {
    if (latestOutcomeIsIncorrect && uniqueSolved === 0) {
      state = MASTERY_STATES.REVISION_RECOMMENDED;
      reason = 'Needs review before advancing: no correct solutions yet.';
    } else {
      state = MASTERY_STATES.PRACTICING;
      reason = `Building familiarity (${uniqueSolved} unique solved across ${algoAttempts.length} attempts).`;
    }
  }

  return {
    algorithmId,
    state,
    label: MASTERY_LABELS[state],
    totalAttempts: algoAttempts.length,
    uniqueChallengesAttempted: byChallenge.size,
    uniqueIndependentCorrect,
    uniqueGuidedCorrect,
    incorrectAttempts,
    difficultiesCleared: Array.from(difficultiesCleared),
    lastAttemptDay,
    reason,
  };
}

/**
 * Aggregate overall mastery summary across all attempted algorithms.
 * @param {Array<object>} attempts
 * @param {string} todayLocalDay
 */
export function summarizeMasteryPortfolio(attempts = [], todayLocalDay = null) {
  const algoIds = Array.from(new Set((attempts || []).map((a) => a.algorithmId).filter(Boolean)));
  const items = algoIds.map((id) => computeAlgorithmMastery(id, attempts, todayLocalDay));

  const counts = {
    introduced: 0,
    practicing: 0,
    developing: 0,
    demonstrated: 0,
    revision_recommended: 0,
  };

  for (const item of items) {
    if (counts[item.state] !== undefined) counts[item.state] += 1;
  }

  const totalAttempts = (attempts || []).length;
  const independentCorrectTotal = (attempts || []).filter((a) => a.outcome === 'independent_correct').length;
  const guidedCorrectTotal = (attempts || []).filter((a) => a.outcome === 'guided_correct').length;
  const incorrectTotal = (attempts || []).filter((a) => a.outcome === 'incorrect').length;

  return {
    attemptedAlgorithms: items.length,
    counts,
    totalAttempts,
    independentCorrectTotal,
    guidedCorrectTotal,
    incorrectTotal,
    items,
  };
}
