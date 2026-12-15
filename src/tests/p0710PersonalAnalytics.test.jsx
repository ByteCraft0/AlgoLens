import { describe, expect, it, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import {
  ANALYTICS_EVENT_TYPES,
  clearAnalyticsEvents,
  classifyErrorCategory,
  exportAnalyticsJson,
  listAnalyticsEvents,
  recordAnalyticsEvent,
  saveAnalyticsPrefs,
} from '../analytics/analyticsStorage.js';
import {
  buildActivityHeatmap,
  computeAnalyticsSummary,
  computeErrorInsights,
  computeLanguageDistribution,
  computeStreaks,
  filterEventsByRange,
} from '../analytics/analyticsAggregator.js';
import { createProject, listProjects } from '../codestudio/projectStorage.js';
import { setActiveAccountScope } from '../services/storageService.js';
import AnalyticsPage from '../pages/AnalyticsPage.jsx';

describe('P07.10 Personal Coding Analytics', () => {
  beforeEach(() => {
    setActiveAccountScope('p0710-user-a');
    clearAnalyticsEvents();
    saveAnalyticsPrefs({ enabled: true, hideStreaks: false, retentionDays: 365 });
  });

  it('deduplicates events, isolates across accounts, and strips sensitive source fields', () => {
    const r1 = recordAnalyticsEvent({
      id: 'evt-1',
      type: ANALYTICS_EVENT_TYPES.EXECUTION_COMPLETED,
      languageId: 'c',
      algorithmId: 'merge-sort',
      status: 'completed',
      durationMs: 14,
      source: 'SECRET_SOURCE_SHOULD_NOT_BE_STORED',
    });
    expect(r1.recorded).toBe(true);
    expect(r1.event.source).toBeUndefined();

    // Duplicate ID rejected
    const dup = recordAnalyticsEvent({
      id: 'evt-1',
      type: ANALYTICS_EVENT_TYPES.EXECUTION_COMPLETED,
      languageId: 'c',
    });
    expect(dup.recorded).toBe(false);
    expect(dup.reason).toBe('duplicate');

    // Account isolation
    setActiveAccountScope('p0710-user-b');
    expect(listAnalyticsEvents()).toHaveLength(0);

    setActiveAccountScope('p0710-user-a');
    expect(listAnalyticsEvents()).toHaveLength(1);
  });

  it('computes accurate streaks, heatmap buckets, language distribution, and error insights', () => {
    const now = new Date('2026-12-12T12:00:00Z');
    const events = [
      { id: '1', type: ANALYTICS_EVENT_TYPES.EXECUTION_COMPLETED, languageId: 'python', timestamp: '2026-12-12T10:00:00Z', errorCategory: 'none' },
      { id: '2', type: ANALYTICS_EVENT_TYPES.EXECUTION_COMPLETED, languageId: 'python', timestamp: '2026-12-11T10:00:00Z', errorCategory: 'none' },
      { id: '3', type: ANALYTICS_EVENT_TYPES.COMPILATION_FAILED, languageId: 'c', timestamp: '2026-12-10T10:00:00Z', errorCategory: classifyErrorCategory('undeclared identifier', 'compile_error') },
      { id: '4', type: ANALYTICS_EVENT_TYPES.BENCHMARK_COMPLETED, languageId: null, timestamp: '2026-10-01T10:00:00Z', errorCategory: 'none' },
    ];

    const last7 = filterEventsByRange(events, '7d', now);
    expect(last7).toHaveLength(3);

    const summary = computeAnalyticsSummary(events);
    expect(summary.programsExecuted).toBe(3);
    expect(summary.successfulExecutions).toBe(2);
    expect(summary.compilationFailures).toBe(1);
    expect(summary.benchmarksCompleted).toBe(1);

    const streaks = computeStreaks(events, now);
    expect(streaks.currentStreak).toBe(3);
    expect(streaks.longestStreak).toBe(3);
    expect(streaks.activeDays).toBe(4);

    const heatmap = buildActivityHeatmap(events, 14, now);
    expect(heatmap).toHaveLength(14);
    expect(heatmap[heatmap.length - 1].count).toBe(1);

    const dist = computeLanguageDistribution(events);
    expect(dist.find((d) => d.languageId === 'python').executions).toBe(2);
    expect(dist.find((d) => d.languageId === 'c').compileErrors).toBe(1);

    const insights = computeErrorInsights(events);
    expect(insights[0].category).toBe('compile_error');
  });

  it('respects disable toggle and clears analytics without deleting user projects', () => {
    createProject({ name: 'Keep My Project' });
    recordAnalyticsEvent({ id: 'e-a', type: ANALYTICS_EVENT_TYPES.EXECUTION_COMPLETED, languageId: 'js-subset' });
    expect(listAnalyticsEvents()).toHaveLength(1);

    const exported = JSON.parse(exportAnalyticsJson());
    expect(exported.events).toHaveLength(1);

    clearAnalyticsEvents();
    expect(listAnalyticsEvents()).toHaveLength(0);
    expect(listProjects().some((p) => p.name === 'Keep My Project')).toBe(true);

    saveAnalyticsPrefs({ enabled: false });
    const disabledRes = recordAnalyticsEvent({ id: 'e-b', type: ANALYTICS_EVENT_TYPES.EXECUTION_COMPLETED });
    expect(disabledRes.recorded).toBe(false);
    expect(disabledRes.reason).toBe('disabled');
  });

  it('renders AnalyticsPage cleanly with honest empty state', () => {
    render(
      <MemoryRouter>
        <AnalyticsPage />
      </MemoryRouter>
    );
    expect(screen.getByText('Personal Coding Analytics')).toBeInTheDocument();
    expect(screen.getByText('No Coding Activity Recorded Yet')).toBeInTheDocument();
  });
});
