/**
 * @file learningMetrics.js
 * Pure deterministic calculations for the Personal Dashboard (P02.1).
 * Derives all counts, streaks, Continue Learning, and recommendations strictly
 * from real account-scoped storage records (zero fabricated activity).
 */

import { getLocalDateKey } from './storageService.js';

function addDays(date, deltaDays) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate() + deltaDays);
  return d;
}

/**
 * Compute consecutive active-day learning streak from real dailyActivityMap.
 * Counts backward from today (if active today) or yesterday (grace before today's session).
 * @param {Record<string, number>} dailyMap
 * @param {Date} [now]
 * @returns {number}
 */
export function computeLearningStreak(dailyMap = {}, now = new Date()) {
  if (!dailyMap || typeof dailyMap !== 'object') return 0;

  const todayKey = getLocalDateKey(now);
  const yesterdayKey = getLocalDateKey(addDays(now, -1));

  let cursorOffset = 0;
  if ((Number(dailyMap[todayKey]) || 0) > 0) {
    cursorOffset = 0;
  } else if ((Number(dailyMap[yesterdayKey]) || 0) > 0) {
    cursorOffset = -1;
  } else {
    return 0;
  }

  let streak = 0;
  for (let i = 0; i < 365; i += 1) {
    const key = getLocalDateKey(addDays(now, cursorOffset - i));
    if ((Number(dailyMap[key]) || 0) > 0) {
      streak += 1;
    } else {
      break;
    }
  }
  return streak;
}

/**
 * Derive compact daily progress metrics strictly from account-scoped storage.
 */
export function computeDailyProgressStats({
  progress = {},
  recentActivity = [],
  dailyMap = {},
  now = new Date(),
}) {
  const todayKey = getLocalDateKey(now);
  const todaySessions = Number(dailyMap?.[todayKey]) || 0;

  const exploredTodayIds = new Set();
  for (const item of Array.isArray(recentActivity) ? recentActivity : []) {
    if (!item?.timestamp) continue;
    const d = new Date(item.timestamp);
    if (!Number.isNaN(d.getTime()) && getLocalDateKey(d) === todayKey) {
      exploredTodayIds.add(item.id);
    }
  }

  const topicValues = Object.values(progress?.topics || {});
  const completedCount = topicValues.filter((t) => t.status === 'completed').length;
  const inProgressCount = topicValues.filter((t) => t.status === 'in_progress').length;
  const studiedCount = topicValues.filter(
    (t) => t.status === 'studied' || t.status === 'in_progress' || t.status === 'completed'
  ).length;

  return {
    todayKey,
    todaySessions,
    exploredTodayCount: exploredTodayIds.size,
    currentStreak: computeLearningStreak(dailyMap, now),
    completedCount,
    inProgressCount,
    studiedCount,
  };
}

/**
 * Select the most relevant unfinished recent algorithm workspace, or null for new accounts.
 */
export function selectContinueLearning({
  recentWorkspaces = [],
  progress = {},
}) {
  const recentAlgos = (Array.isArray(recentWorkspaces) ? recentWorkspaces : []).filter(
    (w) => w && w.kind !== 'tool' && w.path
  );
  if (recentAlgos.length === 0) return null;

  const unfinished = recentAlgos.find((item) => {
    const slug = item.path.split('/').filter(Boolean).pop();
    return progress?.topics?.[slug]?.status !== 'completed';
  });

  return unfinished || recentAlgos[0];
}

/**
 * Deterministic daily recommendation derived only from real saved/studied state.
 */
export function selectDailyRecommendation({
  savedIds = [],
  recentActivity = [],
  progress = {},
}) {
  const topics = progress?.topics || {};
  const recentIds = new Set((recentActivity || []).map((a) => a.id));

  const savedToReview = (savedIds || []).find((id) => !recentIds.has(id));
  if (savedToReview) {
    return {
      kind: 'saved',
      title: 'Revisit a saved algorithm',
      algorithmId: savedToReview,
      reason: 'Bookmarked in your Saved Algorithms collection.',
      to: `/saved`,
    };
  }

  const inProgressEntry = Object.entries(topics).find(
    ([, val]) => val?.status === 'in_progress' || val?.status === 'studied'
  );
  if (inProgressEntry) {
    return {
      kind: 'in-progress',
      title: 'Continue an explored topic',
      algorithmId: inProgressEntry[0],
      reason: 'Recorded in your account learning progress.',
      to: '/learning',
    };
  }

  return {
    kind: 'starter',
    title: 'Quick Sort (Hoare Partition)',
    algorithmId: 'quick-sort-hoare',
    reason: 'Foundational divide-and-conquer sorting algorithm to start your streak.',
    to: '/workspace/sorting/quick-sort-hoare',
  };
}
