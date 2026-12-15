/**
 * @file analyticsAggregator.js
 * Pure deterministic analytics aggregation for Personal Coding Analytics (P07.10).
 * Computes summaries, timezone-aware activity heatmaps, streaks, language distribution,
 * and normalized error insights strictly from genuine recorded events.
 */

import { ANALYTICS_EVENT_TYPES } from './analyticsStorage.js';

export function toLocalDateKey(isoOrDate) {
  const d = isoOrDate instanceof Date ? isoOrDate : new Date(isoOrDate);
  if (Number.isNaN(d.getTime())) return null;
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function filterEventsByRange(events, range = '30d', now = new Date()) {
  if (!Array.isArray(events)) return [];
  if (range === 'all') return events;
  const days = range === '7d' ? 7 : range === '90d' ? 90 : 30;
  const cutoff = now.getTime() - days * 86400_000;
  return events.filter((e) => {
    const t = Date.parse(e.timestamp);
    return Number.isFinite(t) && t >= cutoff;
  });
}

export function computeAnalyticsSummary(events = []) {
  const summary = {
    totalEvents: events.length,
    programsExecuted: 0,
    successfulExecutions: 0,
    compilationFailures: 0,
    runtimeFailures: 0,
    submissionsCompleted: 0,
    practiceSessions: 0,
    algorithmsExplored: new Set(),
    visualizationsCompleted: 0,
    benchmarksCompleted: 0,
  };

  for (const ev of events) {
    if (ev.algorithmId) summary.algorithmsExplored.add(ev.algorithmId);
    switch (ev.type) {
      case ANALYTICS_EVENT_TYPES.EXECUTION_COMPLETED:
        summary.programsExecuted += 1;
        summary.successfulExecutions += 1;
        break;
      case ANALYTICS_EVENT_TYPES.COMPILATION_FAILED:
        summary.programsExecuted += 1;
        summary.compilationFailures += 1;
        break;
      case ANALYTICS_EVENT_TYPES.EXECUTION_FAILED:
        summary.programsExecuted += 1;
        summary.runtimeFailures += 1;
        break;
      case ANALYTICS_EVENT_TYPES.SUBMISSION_COMPLETED:
        summary.submissionsCompleted += 1;
        break;
      case ANALYTICS_EVENT_TYPES.PRACTICE_COMPLETED:
        summary.practiceSessions += 1;
        break;
      case ANALYTICS_EVENT_TYPES.VISUALIZATION_COMPLETED:
        summary.visualizationsCompleted += 1;
        break;
      case ANALYTICS_EVENT_TYPES.BENCHMARK_COMPLETED:
        summary.benchmarksCompleted += 1;
        break;
      default:
        break;
    }
  }

  return {
    ...summary,
    algorithmsExploredCount: summary.algorithmsExplored.size,
  };
}

export function computeLanguageDistribution(events = []) {
  const langs = ['js-subset', 'python', 'c', 'cpp', 'java'];
  const map = Object.fromEntries(
    langs.map((l) => [l, { languageId: l, executions: 0, successes: 0, compileErrors: 0, submissions: 0 }])
  );

  for (const ev of events) {
    if (!ev.languageId || !map[ev.languageId]) continue;
    const row = map[ev.languageId];
    if (ev.type === ANALYTICS_EVENT_TYPES.EXECUTION_COMPLETED) {
      row.executions += 1;
      row.successes += 1;
    } else if (ev.type === ANALYTICS_EVENT_TYPES.COMPILATION_FAILED) {
      row.executions += 1;
      row.compileErrors += 1;
    } else if (ev.type === ANALYTICS_EVENT_TYPES.EXECUTION_FAILED) {
      row.executions += 1;
    } else if (ev.type === ANALYTICS_EVENT_TYPES.SUBMISSION_COMPLETED) {
      row.submissions += 1;
    }
  }
  return Object.values(map);
}

const ERROR_GUIDANCE = {
  syntax_error: 'Check missing brackets, colons, semicolons, or indentation near the reported line.',
  compile_error: 'Verify header includes, type declarations, and language standard constraints.',
  filename_mismatch: 'Ensure Java public class names match the file name (e.g., Main.java).',
  runtime_error: 'Guard array bounds, null references, division by zero, and recursion depth.',
  timeout: 'Check loop termination conditions and input bounds to avoid infinite loops.',
  unsupported_feature: 'Review the runtime capability notes for subset restrictions.',
};

export function computeErrorInsights(events = []) {
  const counts = {};
  for (const ev of events) {
    if (ev.errorCategory && ev.errorCategory !== 'none') {
      counts[ev.errorCategory] = (counts[ev.errorCategory] || 0) + 1;
    }
  }
  return Object.entries(counts)
    .map(([category, count]) => ({
      category,
      count,
      guidance: ERROR_GUIDANCE[category] || 'Inspect diagnostics and test cases for details.',
    }))
    .sort((a, b) => b.count - a.count);
}

export function buildActivityHeatmap(events = [], totalDays = 112, now = new Date()) {
  const dailyCounts = new Map();
  for (const ev of events) {
    const key = toLocalDateKey(ev.timestamp);
    if (key) dailyCounts.set(key, (dailyCounts.get(key) || 0) + 1);
  }

  const cells = [];
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  for (let offset = totalDays - 1; offset >= 0; offset -= 1) {
    const d = new Date(end);
    d.setDate(end.getDate() - offset);
    const key = toLocalDateKey(d);
    const count = dailyCounts.get(key) || 0;
    cells.push({
      date: key,
      count,
      level: count === 0 ? 0 : count <= 2 ? 1 : count <= 5 ? 2 : count <= 10 ? 3 : 4,
    });
  }
  return cells;
}

export function computeStreaks(events = [], now = new Date()) {
  const activeDates = new Set();
  for (const ev of events) {
    const key = toLocalDateKey(ev.timestamp);
    if (key) activeDates.add(key);
  }
  const sortedDates = Array.from(activeDates).sort();
  if (sortedDates.length === 0) {
    return { currentStreak: 0, longestStreak: 0, activeDays: 0, weeklyConsistency: 0 };
  }

  let longestStreak = 1;
  let run = 1;
  for (let i = 1; i < sortedDates.length; i += 1) {
    const prev = new Date(`${sortedDates[i - 1]}T00:00:00`);
    const curr = new Date(`${sortedDates[i]}T00:00:00`);
    const diffDays = Math.round((curr - prev) / 86400_000);
    if (diffDays === 1) {
      run += 1;
      if (run > longestStreak) longestStreak = run;
    } else {
      run = 1;
    }
  }

  const todayKey = toLocalDateKey(now);
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  const yesterdayKey = toLocalDateKey(yesterday);

  let currentStreak = 0;
  let cursor = activeDates.has(todayKey)
    ? new Date(now.getFullYear(), now.getMonth(), now.getDate())
    : activeDates.has(yesterdayKey)
      ? yesterday
      : null;

  while (cursor && activeDates.has(toLocalDateKey(cursor))) {
    currentStreak += 1;
    cursor = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() - 1);
  }

  let activeLast7 = 0;
  for (let i = 0; i < 7; i += 1) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
    if (activeDates.has(toLocalDateKey(d))) activeLast7 += 1;
  }

  return {
    currentStreak,
    longestStreak,
    activeDays: activeDates.size,
    weeklyConsistency: Math.round((activeLast7 / 7) * 100),
  };
}
