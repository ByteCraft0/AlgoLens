import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, act, cleanup, screen, fireEvent } from '@testing-library/react';
import { SourceCodePanel } from '../components/workspace/SourceCodePanel.jsx';
import {
  clearAccountScopedStorage,
  clearStoredActivity,
  getDailyActivityMap,
  getSavedAlgorithmIds,
  getStoredActivity,
  getStoredProgress,
  recordStoredActivity,
  setActiveAccountScope,
  updateTopicProgress,
} from '../services/storageService.js';
import { toggleBookmark } from '../services/bookmarkService.js';
import {
  cancelPendingPreferenceSync,
  flushPendingPreferenceSync,
  schedulePreferencesPush,
  synchronizeAccountData,
} from '../services/cloudSyncService.js';
import { setSupabaseClientForTests } from '../auth/supabaseClient.js';
import {
  clearPerfMetrics,
  getPerfSnapshot,
  isPerfInstrumentationEnabled,
  measurePerfSync,
  recordPerfMetric,
} from '../utils/perfMonitor.js';
import { ThemeProvider, useTheme } from '../context/ThemeContext.jsx';
import { SettingsProvider, useSettings } from '../context/SettingsContext.jsx';

describe('P02.6–P02.7 Storage Caching, Sync Batching, Perf Monitor & Theme/Motion Preservation', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    setActiveAccountScope(null);
    clearStoredActivity();
    cancelPendingPreferenceSync();
    clearPerfMetrics();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.unstubAllEnvs();
    setSupabaseClientForTests(null);
    cancelPendingPreferenceSync();
    delete globalThis.__ALGOLENS_PERF_DEBUG__;
  });

  it('invalidates read cache on external localStorage mutations and cross-tab storage events', () => {
    updateTopicProgress('bubble-sort', 'studied');
    expect(getStoredProgress().topics['bubble-sort']?.status).toBe('studied');

    // Simulate another module or tab overwriting localStorage directly
    localStorage.setItem(
      'algolens_progress_v1',
      JSON.stringify({
        version: 1,
        lastUpdated: '2026-12-10T00:00:00Z',
        topics: { 'merge-sort': { status: 'completed' } },
      })
    );
    expect(getStoredProgress().topics['merge-sort']?.status).toBe('completed');
    expect(getStoredProgress().topics['bubble-sort']).toBeUndefined();

    // Verify cross-tab StorageEvent triggers scoped listener notification
    const listener = vi.fn();
    window.addEventListener('algolens:storage-updated', listener);
    window.dispatchEvent(new StorageEvent('storage', { key: 'algolens_saved_algorithms_v1' }));
    window.removeEventListener('algolens:storage-updated', listener);
    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener.mock.calls[0][0].detail.area).toBe('bookmarks');
  });

  it('emits a single activity update event and preserves strict guest/account isolation', () => {
    const events = [];
    const onUpdate = (e) => events.push(e.detail?.area);
    window.addEventListener('algolens:storage-updated', onUpdate);

    recordStoredActivity({ id: 'bubble-sort', title: 'Bubble Sort', category: 'Sorting', eventToken: 't1' });
    window.removeEventListener('algolens:storage-updated', onUpdate);

    expect(events).toEqual(['activity']);
    expect(Object.values(getDailyActivityMap()).reduce((a, b) => a + b, 0)).toBe(1);
    expect(getStoredActivity()).toHaveLength(1);

    // Account isolation across guest and user-x
    toggleBookmark('merge-sort');
    expect(getSavedAlgorithmIds()).toContain('merge-sort');

    setActiveAccountScope('user-x');
    expect(getSavedAlgorithmIds()).toEqual([]);
    toggleBookmark('dijkstra');
    expect(getSavedAlgorithmIds()).toEqual(['dijkstra']);

    setActiveAccountScope(null);
    expect(getSavedAlgorithmIds()).toEqual(['merge-sort']);

    clearAccountScopedStorage('user-x');
    setActiveAccountScope('user-x');
    expect(getSavedAlgorithmIds()).toEqual([]);
  });

  it('performs delta-only sync upserts, supports AbortSignal cancel, retries transient pulls, and debounces/flushes preferences', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', 'https://testproject.supabase.co');
    vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_test_key');

    setActiveAccountScope('user-sync-1');
    localStorage.setItem('algolens_sync_consent_v1::acct:user-sync-1', 'sync');
    updateTopicProgress('bubble-sort', 'completed');

    let progressPullCount = 0;
    const progressUpserts = [];
    const prefUpserts = [];

    const mockClient = {
      from: (table) => {
        if (table === 'user_algorithm_progress') {
          return {
            select: () => ({
              eq: async () => {
                progressPullCount += 1;
                if (progressPullCount === 1) {
                  return { data: null, error: { message: 'Failed to fetch transient' } };
                }
                if (progressPullCount === 2) {
                  return { data: [], error: null };
                }
                const savedTopic = getStoredProgress('user-sync-1').topics['bubble-sort'];
                return {
                  data: [
                    {
                      user_id: 'user-sync-1',
                      algorithm_id: 'bubble-sort',
                      status: savedTopic.status,
                      last_studied_at: savedTopic.updatedAt,
                      completed_at: savedTopic.completedAt || null,
                    },
                  ],
                  error: null,
                };
              },
            }),
            upsert: async (rows) => {
              progressUpserts.push(rows);
              return { error: null };
            },
          };
        }
        if (table === 'user_saved_algorithms') {
          return {
            select: () => ({ eq: async () => ({ data: [], error: null }) }),
            upsert: async () => ({ error: null }),
          };
        }
        if (table === 'user_preferences') {
          return {
            select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null, error: null }) }) }),
            upsert: async (row) => {
              prefUpserts.push(row);
              return { error: null };
            },
          };
        }
        if (table === 'user_learning_activity') {
          return {
            select: () => ({
              eq: () => ({
                order: () => ({
                  limit: async () => ({ data: [], error: null }),
                }),
              }),
            }),
            upsert: async () => ({ error: null }),
          };
        }
        return { select: () => ({ eq: async () => ({ data: [], error: null }) }) };
      },
    };
    setSupabaseClientForTests(mockClient);

    // 1. Retries transient fetch failure once and upserts initial delta
    const firstSync = await synchronizeAccountData('user-sync-1');
    expect(firstSync.status).toBe('up_to_date');
    expect(progressPullCount).toBe(2);
    expect(progressUpserts).toHaveLength(1);

    // 2. Second sync with identical remote state skips redundant progress upsert (delta-only)
    const secondSync = await synchronizeAccountData('user-sync-1');
    expect(secondSync.status).toBe('up_to_date');
    expect(progressUpserts).toHaveLength(1);

    // 3. Aborted sync exits cleanly without writing
    const ac = new AbortController();
    ac.abort();
    const cancelledSync = await synchronizeAccountData('user-sync-1', { signal: ac.signal });
    expect(cancelledSync).toEqual({ status: 'cancelled' });

    // 4. Debounced + deduplicated preference pushes + flush + cancel
    vi.useFakeTimers();
    prefUpserts.length = 0;
    schedulePreferencesPush('user-sync-1', { theme: 'light', motionIntensity: 'standard' }, 400);
    schedulePreferencesPush('user-sync-1', { theme: 'dark', motionIntensity: 'reduced' }, 400);
    await vi.advanceTimersByTimeAsync(450);
    expect(prefUpserts).toHaveLength(1);
    expect(prefUpserts[0].theme).toBe('dark');

    // Scheduling identical payload after signature is recorded triggers no extra upsert
    schedulePreferencesPush('user-sync-1', { theme: 'dark', motionIntensity: 'reduced' }, 400);
    await vi.advanceTimersByTimeAsync(450);
    expect(prefUpserts).toHaveLength(1);

    // Cancel suppresses queued push; flush executes immediately
    schedulePreferencesPush('user-sync-1', { theme: 'light', motionIntensity: 'standard' }, 400);
    cancelPendingPreferenceSync('user-sync-1');
    await vi.advanceTimersByTimeAsync(450);
    expect(prefUpserts).toHaveLength(1);

    schedulePreferencesPush('user-sync-1', { theme: 'light', motionIntensity: 'reduced' }, 400);
    await flushPendingPreferenceSync('user-sync-1');
    expect(prefUpserts).toHaveLength(2);
    expect(prefUpserts[1].theme).toBe('light');
  });

  it('bounds perfMonitor entries and preserves theme/reduced-motion root classes', () => {
    globalThis.__ALGOLENS_PERF_DEBUG__ = true;
    expect(isPerfInstrumentationEnabled()).toBe(true);
    clearPerfMetrics();

    for (let i = 0; i < 120; i += 1) {
      recordPerfMetric('test.step', i);
    }
    expect(getPerfSnapshot()).toHaveLength(100);

    const out = measurePerfSync('sync.op', () => 42, { tag: 'check' });
    expect(out).toBe(42);
    const snap = getPerfSnapshot();
    expect(snap[snap.length - 1].name).toBe('sync.op');

    let capturedTheme = null;
    let capturedSettings = null;
    function Probe() {
      capturedTheme = useTheme();
      capturedSettings = useSettings();
      return null;
    }

    render(
      <SettingsProvider>
        <ThemeProvider>
          <Probe />
        </ThemeProvider>
      </SettingsProvider>
    );

    expect(document.documentElement.classList.contains('dark')).toBe(true);
    act(() => {
      capturedTheme.toggleTheme();
      capturedSettings.updateSettings({ motionIntensity: 'reduced', reducedMotion: true });
    });
    expect(document.documentElement.classList.contains('light')).toBe(true);
    expect(document.documentElement.classList.contains('reduced-motion')).toBe(true);
  });

  it('defers heavy Monaco initialization behind lightweight line viewer when deferEditor is enabled', () => {
    render(
      <SettingsProvider>
        <ThemeProvider>
          <SourceCodePanel
            algorithmId="bubble-sort"
            codeMap={{ javascript: 'function sort(a) {\n  return a;\n}' }}
            activeLine={2}
            deferEditor
          />
        </ThemeProvider>
      </SettingsProvider>
    );

    expect(screen.getByTestId('lightweight-source-viewer')).toHaveTextContent('function sort(a)');
    const btn = screen.getByTestId('activate-monaco-btn');
    expect(btn).toHaveTextContent(/Interactive Monaco/i);
    fireEvent.click(btn);
    expect(screen.queryByTestId('activate-monaco-btn')).toBeNull();
  });
});
