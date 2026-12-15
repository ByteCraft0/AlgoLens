import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { buildSizeSchedule, runStressTest, STRESS_SUPPORTED_ALGORITHMS } from '../experiment/stressTestEngine.js';
import { simulateHardwareStateAtStep } from '../hardware/memoryFrameAdapter.js';
import {
  getSyncConsentState,
  setSyncConsentState,
  isCloudSyncEnabledForUser,
  mergeProgressRecords,
  mergeBookmarkStores,
  mergeGuestDataIntoAccount,
  synchronizeAccountData,
  pushPreferencesToCloud,
  schedulePreferencesPush,
  flushPendingPreferenceSync,
  cancelPendingPreferenceSync,
  buildAccountExportPayload,
  deleteUserAccount,
} from '../services/cloudSyncService.js';
import { enableMockAuthSession, cleanupMockAuthSession } from './helpers/mockAuthSession.js';
import { setSupabaseClientForTests } from '../auth/supabaseClient.js';

describe('P08.25 StressTest, MemoryFrameAdapter & CloudSync Coverage', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  afterEach(() => {
    cleanupMockAuthSession();
    cancelPendingPreferenceSync();
    vi.restoreAllMocks();
  });

  it('exercises stressTestEngine buildSizeSchedule and runStressTest across sorting & searching', () => {
    expect(buildSizeSchedule({ minSize: 50, maxSize: 50 })).toEqual([50]);
    expect(buildSizeSchedule({ minSize: 10, maxSize: 100, stepStrategy: 'linear', points: 4 })).toEqual([10, 40, 70, 100]);
    expect(buildSizeSchedule({ minSize: 10, maxSize: 160, stepStrategy: 'geometric', points: 5 }).length).toBeGreaterThanOrEqual(4);
    expect(STRESS_SUPPORTED_ALGORITHMS.length).toBeGreaterThan(5);

    const progressEvents = [];
    for (const algorithmId of ['bubble-sort', 'selection-sort', 'insertion-sort', 'merge-sort', 'quick-sort-lomuto', 'linear-search', 'binary-search-iterative']) {
      const res = runStressTest({
        algorithmId,
        minSize: 10,
        maxSize: 30,
        points: 3,
        repetitions: 2,
        onProgress: (p) => progressEvents.push(p),
      });
      expect(res.rows.length).toBeGreaterThanOrEqual(2);
    }
    expect(progressEvents.length).toBeGreaterThan(0);

    const aborted = runStressTest({
      algorithmId: 'bubble-sort',
      minSize: 10,
      maxSize: 20,
      signal: { aborted: true },
    });
    expect(aborted.abortedReason).toMatch(/Cancelled/i);
  });

  it('exercises memoryFrameAdapter simulateHardwareStateAtStep across frame shapes and auxiliary payloads', () => {
    const frames = [
      { operationType: 'init', state: [5, 3, 1, 4], activeIds: [0] },
      { operationType: 'compare', state: [5, 3, 1, 4], comparing: [0, 1], comparisonIds: [0, 1], activeIndices: [0], mid: 1, low: 0, high: 3, currentIndex: 0, probeIndex: 1, probing: [1] },
      { operationType: 'swap', array: [3, 5, 1, 4], swapping: [0, 1], modifiedIds: [0, 1], written: [0], writeIndex: 1, auxiliary: [3, 5] },
      { operationType: 'dp', dp: [[1, 2], [3, 4]], metadata: { auxiliary: { left: [1], right: [2] } } },
      { operationType: 'hash', table: [[1, 2], [], [3]] },
      { operationType: 'board', board: [[0, 1], [1, 0]], metadata: { recursion: { depth: 1, callStack: [{ fn: 'solve', args: '0' }] } } },
    ];
    for (let i = 0; i < frames.length; i++) {
      const snap = simulateHardwareStateAtStep({ algorithmId: 'merge-sort', frames, stepIndex: i });
      expect(snap).toBeTruthy();
      expect(snap.cache).toBeTruthy();
      expect(snap.profiler).toBeTruthy();
    }
  });

  it('exercises cloudSyncService consent, merging, preferences sync, export, and account deletion guards', async () => {
    const userId = 'sync-user-1';
    expect(getSyncConsentState(null)).toBe('disabled');
    expect(getSyncConsentState(userId)).toBe('enabled');
    setSyncConsentState(userId, 'merged');
    expect(isCloudSyncEnabledForUser(userId)).toBe(true);

    const mergedProg = mergeProgressRecords(
      { topics: { 'bubble-sort': { status: 'in_progress', updatedAt: '2026-12-01T00:00:00Z' } } },
      [
        { algorithm_id: 'bubble-sort', status: 'completed', updated_at: '2026-12-02T00:00:00Z' },
        { algorithm_id: 'merge-sort', status: 'completed', updated_at: '2026-12-02T00:00:00Z' },
      ]
    );
    expect(mergedProg.topics['bubble-sort'].status).toBe('completed');
    expect(mergedProg.topics['merge-sort'].status).toBe('completed');

    const mergedBm = mergeBookmarkStores(
      { items: { 'bubble-sort': { savedAt: '2026-12-01T00:00:00Z' } } },
      [{ algorithm_id: 'quick-sort', saved_at: '2026-12-02T00:00:00Z' }]
    );
    expect(Object.keys(mergedBm.items)).toContain('quick-sort');

    enableMockAuthSession();
    const rowBuilder = {
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      maybeSingle: vi.fn(async () => ({ data: null, error: null })),
      upsert: vi.fn(async () => ({ error: null })),
      then: (resolve) => resolve({ data: [], error: null }),
    };
    setSupabaseClientForTests({
      auth: {
        getSession: async () => ({ data: { session: { access_token: 'tok' } } }),
        signOut: vi.fn(async () => ({ error: null })),
      },
      from: vi.fn(() => rowBuilder),
      functions: { invoke: vi.fn(async () => ({ data: { challengeToken: 'tok-123', deleted: true }, error: null })) },
    });

    const syncRes = await synchronizeAccountData(userId, { applyRemoteSettings: () => {} });
    expect(syncRes).toBeTruthy();

    await pushPreferencesToCloud(userId, { theme: 'dark' });
    schedulePreferencesPush(userId, { theme: 'light' }, 10);
    await flushPendingPreferenceSync(userId);
    mergeGuestDataIntoAccount(userId);

    const exp = buildAccountExportPayload({ user: { id: userId, email: 'a@b.com' }, profile: { display_name: 'A' } });
    expect(exp.exportedAt).toBeTruthy();

    await expect(deleteUserAccount({ userId, confirmPhrase: 'WRONG' })).rejects.toThrow();
    const delRes = await deleteUserAccount({ userId, confirmPhrase: 'DELETE_MY_ACCOUNT' });
    expect(delRes).toBeTruthy();
  });
});
