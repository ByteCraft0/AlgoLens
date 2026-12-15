import {
  describe, it, expect, beforeEach, afterEach, vi,
} from 'vitest';

import {
  mergeProgressRecords,
  mergeBookmarkStores,
  getSyncConsentState,
  setSyncConsentState,
  isCloudSyncEnabledForUser,
  synchronizeAccountData,
  schedulePreferencesPush,
  flushPendingPreferenceSync,
  cancelPendingPreferenceSync,
  pushPreferencesToCloud,
  buildAccountExportPayload,
} from '../services/cloudSyncService.js';

import {
  setActiveAccountScope,
  updateTopicProgress,
  toggleSavedAlgorithmLocal,
  recordStoredActivity,
  getStoredProgress,
} from '../services/storageService.js';

import {
  setSupabaseClientForTests,
} from '../auth/supabaseClient.js';

import {
  enableMockAuthSession,
  cleanupMockAuthSession,
} from './helpers/mockAuthSession.js';

const UID = 'batch16-sync-account';

const OLD = '2026-01-01T00:00:00Z';
const NEW = '2026-02-01T00:00:00Z';

function mockCloud({ pullError, writeError, onWrite } = {}) {
  const writes = [];
  const reads = [];

  const client = {
    from(table) {
      const result = {
        data: table === 'user_preferences' ? null : [],
        error: pullError || null,
      };

      const chain = {
        select: () => chain,
        eq: (column, value) => {
          reads.push({ table, column, value });
          return chain;
        },
        order: () => chain,
        limit: async () => result,
        maybeSingle: async () => result,
        then: (resolve, reject) =>
          Promise.resolve(result).then(resolve, reject),

        upsert: async (payload, options) => {
          writes.push({ table, payload, options });
          onWrite?.(table, payload);

          return {
            error: table === writeError
              ? { message: 'Database write rejected', status: 403 }
              : null,
          };
        },
      };

      return chain;
    },
  };

  setSupabaseClientForTests(client);

  return { writes, reads };
}

describe('Batch 16.1A - Cloud synchronization integrity', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    enableMockAuthSession();
    setActiveAccountScope(UID);
    setSyncConsentState(UID, 'enabled');
  });

  afterEach(() => {
    cancelPendingPreferenceSync();
    setActiveAccountScope(null);
    cleanupMockAuthSession();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('preserves explicit synchronization consent', () => {
    expect(getSyncConsentState(null)).toBe('disabled');
    expect(isCloudSyncEnabledForUser(null)).toBe(false);

    setSyncConsentState(null, 'enabled');

    for (const decision of ['enabled', 'separate', 'merged']) {
      setSyncConsentState(UID, decision);
      expect(getSyncConsentState(UID)).toBe(decision);
      expect(isCloudSyncEnabledForUser(UID)).toBe(true);
    }

    setSyncConsentState(UID, 'disabled');
    expect(isCloudSyncEnabledForUser(UID)).toBe(false);
  });

  it('keeps disabled synchronization entirely local', async () => {
    const cloud = mockCloud();

    setSyncConsentState(UID, 'disabled');

    expect(await synchronizeAccountData(UID))
      .toEqual({ status: 'local_only' });

    expect(cloud.reads).toHaveLength(0);
    expect(cloud.writes).toHaveLength(0);
  });

  it('prevents stale progress from resurrecting reset records', () => {
    const merged = mergeProgressRecords({
      resetAt: NEW,
      topics: {},
    }, [
      null,
      {},
      {
        algorithm_id: 'bubble-sort',
        status: 'completed',
        updated_at: OLD,
      },
      {
        algorithm_id: 'merge-sort',
        status: 'completed',
        updated_at: NEW,
      },
    ]);

    expect(merged.topics).toEqual({});
    expect(merged.resetAt).toBe(NEW);
  });

  it('preserves higher-ranked local progress', () => {
    const original = {
      topics: {
        'bubble-sort': {
          status: 'completed',
          firstStudiedAt: OLD,
          updatedAt: OLD,
          completedAt: OLD,
        },
      },
    };

    const merged = mergeProgressRecords(original, [{
      algorithm_id: 'bubble-sort',
      status: 'available',
      updated_at: NEW,
    }]);

    expect(merged.topics['bubble-sort'])
      .toEqual(original.topics['bubble-sort']);
  });

  it('uses timestamps to resolve equal-ranked progress', () => {
    const merged = mergeProgressRecords({
      topics: {
        'bubble-sort': {
          status: 'in_progress',
          firstStudiedAt: OLD,
          updatedAt: OLD,
        },
      },
    }, [{
      algorithm_id: 'bubble-sort',
      status: 'in_progress',
      updated_at: NEW,
    }]);

    expect(merged.topics['bubble-sort']).toMatchObject({
      status: 'in_progress',
      firstStudiedAt: OLD,
      updatedAt: NEW,
    });
  });

  it('preserves bookmark tombstones against stale remote records', () => {
    const local = {
      items: {
        'bubble-sort': {
          algorithmId: 'bubble-sort',
          createdAt: OLD,
          deletedAt: NEW,
        },
      },
    };

    const merged = mergeBookmarkStores(local, [{
      algorithm_id: 'bubble-sort',
      created_at: OLD,
      updated_at: OLD,
      deleted_at: null,
    }]);

    expect(merged.items['bubble-sort'].deletedAt).toBe(NEW);
  });

  it('accepts newer remote bookmark deletion records', () => {
    const merged = mergeBookmarkStores({
      items: {
        'bubble-sort': {
          algorithmId: 'bubble-sort',
          createdAt: OLD,
          deletedAt: null,
        },
      },
    }, [
      null,
      {},
      {
        algorithm_id: 'bubble-sort',
        created_at: OLD,
        updated_at: NEW,
        deleted_at: NEW,
      },
    ]);

    expect(merged.items['bubble-sort'].deletedAt).toBe(NEW);
  });

  it('does not retry permanent pull errors', async () => {
    const cloud = mockCloud({
      pullError: { status: 403, message: 'Forbidden' },
    });

    const result = await synchronizeAccountData(UID);

    expect(result.status).toBe('error');
    expect(cloud.reads).toHaveLength(4);
    expect(cloud.writes).toHaveLength(0);
  });

  it('reports offline state without attempting database operations', async () => {
    vi.spyOn(navigator, 'onLine', 'get')
      .mockReturnValue(false);

    const cloud = mockCloud();

    expect(await synchronizeAccountData(UID))
      .toEqual({ status: 'offline' });

    expect(cloud.reads).toHaveLength(0);
    expect(cloud.writes).toHaveLength(0);
  });

  it.each([
    'user_algorithm_progress',
    'user_saved_algorithms',
    'user_learning_activity',
    'user_preferences',
  ])('does not report success after a rejected %s write', async table => {
    updateTopicProgress('bubble-sort', 'completed');
    toggleSavedAlgorithmLocal('bubble-sort', UID);

    recordStoredActivity({
      id: 'bubble-sort',
      title: 'Bubble Sort',
      category: 'sorting',
    });

    const cloud = mockCloud({ writeError: table });

    const result = await synchronizeAccountData(UID);

    expect(result.status).toBe('error');

    expect(cloud.writes.some(write => write.table === table))
      .toBe(true);

    expect(cloud.writes.at(-1).table).toBe(table);

    expect(getStoredProgress(UID).topics['bubble-sort'].status)
      .toBe('completed');

    // A subsequent successful retry must remain possible.
    mockCloud();

    expect((await synchronizeAccountData(UID)).status)
      .toBe('up_to_date');
  });

  it('stops before preference writes when cancelled during activity sync', async () => {
    const controller = new AbortController();

    recordStoredActivity({
      id: 'bubble-sort',
      title: 'Bubble Sort',
      category: 'sorting',
    });

    const cloud = mockCloud({
      onWrite(table) {
        if (table === 'user_learning_activity') {
          controller.abort();
        }
      },
    });

    const result = await synchronizeAccountData(UID, {
      signal: controller.signal,
    });

    expect(result.status).toBe('cancelled');

    expect(cloud.writes.some(
      write => write.table === 'user_learning_activity'
    )).toBe(true);

    expect(cloud.writes.some(
      write => write.table === 'user_preferences'
    )).toBe(false);
  });

  it('scopes remote reads and writes to the requested account', async () => {
    updateTopicProgress('bubble-sort', 'completed');

    const cloud = mockCloud();

    expect((await synchronizeAccountData(UID)).status)
      .toBe('up_to_date');

    for (const read of cloud.reads) {
      expect(read.column).toBe('user_id');
      expect(read.value).toBe(UID);
    }

    for (const write of cloud.writes) {
      const rows = Array.isArray(write.payload)
        ? write.payload
        : [write.payload];

      for (const row of rows) {
        expect(row.user_id).toBe(UID);
      }
    }
  });

  it('flushes only the newest scheduled preference payload', async () => {
    const cloud = mockCloud();

    schedulePreferencesPush(UID, { theme: 'dark' }, 1000);
    schedulePreferencesPush(UID, { theme: 'light' }, 1000);

    await flushPendingPreferenceSync(UID);

    expect(cloud.writes).toHaveLength(1);
    expect(cloud.writes[0].payload.theme).toBe('light');

    await flushPendingPreferenceSync(UID);

    expect(cloud.writes).toHaveLength(1);
  });

  it('isolates preference cancellation between accounts', async () => {
    const cloud = mockCloud();
    const second = 'batch16-second-account';

    setSyncConsentState(second, 'enabled');

    schedulePreferencesPush(UID, { theme: 'dark' }, 1000);
    schedulePreferencesPush(second, { theme: 'light' }, 1000);

    cancelPendingPreferenceSync(UID);

    await flushPendingPreferenceSync();

    expect(cloud.writes).toHaveLength(1);
    expect(cloud.writes[0].payload.user_id).toBe(second);
  });

  it('retries failed preference writes instead of caching failure', async () => {
    const settings = { theme: 'light' };

    const rejected = mockCloud({
      writeError: 'user_preferences',
    });

    await pushPreferencesToCloud(UID, settings);

    expect(rejected.writes).toHaveLength(1);

    const successful = mockCloud();

    await pushPreferencesToCloud(UID, settings);
    await pushPreferencesToCloud(UID, settings);

    expect(successful.writes).toHaveLength(1);
  });

  it('excludes supplied credentials from account exports', () => {
    const payload = buildAccountExportPayload({
      user: {
        id: UID,
        email: 'learner@example.invalid',
        password: 'synthetic-password-secret',
        access_token: 'synthetic-access-secret',
        refresh_token: 'synthetic-refresh-secret',
      },
      profile: {
        display_name: 'Test Learner',
        password_hash: 'synthetic-hash-secret',
        otp: 'synthetic-otp-secret',
      },
    });

    expect(payload.account.id).toBe(UID);

    const serialized = JSON.stringify(payload);

    expect(serialized).not.toContain('synthetic-password-secret');
    expect(serialized).not.toContain('synthetic-access-secret');
    expect(serialized).not.toContain('synthetic-refresh-secret');
    expect(serialized).not.toContain('synthetic-hash-secret');
    expect(serialized).not.toContain('synthetic-otp-secret');
  });
});

describe('Batch 16.2D - Cloud transport cancellation', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    enableMockAuthSession();
    setActiveAccountScope(UID);
    setSyncConsentState(UID, 'enabled');
  });

  afterEach(() => {
    cancelPendingPreferenceSync();
    setActiveAccountScope(null);
    cleanupMockAuthSession();
    vi.restoreAllMocks();
  });

  function abortableCloud() {
    const signals = [];
    const writes = [];
    const from = vi.fn(table => {
      let result = {
        data: table === 'user_preferences' ? null : [],
        error: null,
      };

      const chain = {
        select: () => chain,
        eq: () => chain,
        order: () => chain,
        limit: () => chain,
        maybeSingle: () => chain,

        abortSignal(signal) {
          signals.push({ table, signal });
          return chain;
        },

        upsert(payload) {
          writes.push({ table, payload });
          result = { data: null, error: null };
          return chain;
        },

        then(resolve, reject) {
          return Promise.resolve(result).then(resolve, reject);
        },
      };

      return chain;
    });

    setSupabaseClientForTests({ from });

    return { from, signals, writes };
  }

  it('forwards the account signal to every pull and write request', async () => {
    updateTopicProgress('bubble-sort', 'completed');
    toggleSavedAlgorithmLocal('bubble-sort', UID);

    recordStoredActivity({
      id: 'bubble-sort',
      title: 'Bubble Sort',
      category: 'sorting',
    });

    const cloud = abortableCloud();
    const controller = new AbortController();

    const result = await synchronizeAccountData(UID, {
      signal: controller.signal,
    });

    expect(result.status).toBe('up_to_date');
    expect(cloud.writes).toHaveLength(4);
    expect(cloud.signals).toHaveLength(8);

    for (const entry of cloud.signals) {
      expect(entry.signal).toBe(controller.signal);
      expect(entry.signal.aborted).toBe(false);
    }
  });

  it('does not construct database requests for pre-aborted work', async () => {
    const cloud = abortableCloud();
    const controller = new AbortController();

    controller.abort();

    const result = await synchronizeAccountData(UID, {
      signal: controller.signal,
    });

    expect(result).toEqual({ status: 'cancelled' });
    expect(cloud.from).not.toHaveBeenCalled();
    expect(cloud.writes).toHaveLength(0);
  });

  it('does not merge delayed remote records after cancellation', async () => {
    let release;
    let started;

    const ready = new Promise(resolve => {
      started = resolve;
    });

    const gate = new Promise(resolve => {
      release = resolve;
    });

    const controller = new AbortController();
    const writes = vi.fn();

    setSupabaseClientForTests({
      from(table) {
        const result = {
          data: table === 'user_algorithm_progress'
            ? [{
                algorithm_id: 'merge-sort',
                status: 'completed',
                updated_at: NEW,
              }]
            : table === 'user_preferences' ? null : [],
          error: null,
        };

        const chain = {
          select: () => chain,
          eq: () => chain,
          order: () => chain,
          limit: () => chain,
          maybeSingle: () => chain,
          abortSignal: () => chain,
          upsert: writes,

          then(resolve, reject) {
            started();
            return gate.then(() => result).then(resolve, reject);
          },
        };

        return chain;
      },
    });

    const before = getStoredProgress(UID);

    const pending = synchronizeAccountData(UID, {
      signal: controller.signal,
    });

    await ready;

    controller.abort();
    release();

    expect(await pending).toEqual({ status: 'cancelled' });
    expect(getStoredProgress(UID)).toEqual(before);
    expect(writes).not.toHaveBeenCalled();
  });
});
