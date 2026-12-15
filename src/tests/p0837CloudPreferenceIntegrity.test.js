import {
  describe,
  it,
  expect,
  beforeEach,
  afterEach,
  vi,
} from 'vitest';

import {
  setSyncConsentState,
  pushPreferencesToCloud,
  schedulePreferencesPush,
  flushPendingPreferenceSync,
  cancelPendingPreferenceSync,
} from '../services/cloudSyncService.js';

const mocks = vi.hoisted(() => ({
  getClient: vi.fn(),
}));

vi.mock('../auth/authConfig.js', () => ({
  isSupabaseConfigured: () => true,
}));

vi.mock('../auth/supabaseClient.js', () => ({
  getSupabaseClient: mocks.getClient,
}));

let writes;
let client;

function deferred() {
  let resolve;
  let reject;

  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });

  return { promise, resolve, reject };
}

function settings(theme = 'dark') {
  return {
    theme,
    motionIntensity: 'standard',
    reducedMotion: false,
    preferredLanguage: 'c',
    playbackSpeed: 1,
    codeFontSize: 14,
    showLabels: true,
    showIndices: true,
  };
}

async function tick() {
  await Promise.resolve();
  await Promise.resolve();
  await Promise.resolve();
  await Promise.resolve();
}

describe('Batch 4 - Cloud preference lifecycle integrity', () => {
  beforeEach(() => {
    vi.resetAllMocks();

    cancelPendingPreferenceSync();

    localStorage.clear();
    sessionStorage.clear();

    setSyncConsentState('user-a', 'enabled');
    setSyncConsentState('user-b', 'enabled');

    writes = vi.fn(async () => ({
      error: null,
    }));

    client = {
      from: vi.fn(() => ({
        upsert: writes,
      })),
    };

    mocks.getClient.mockResolvedValue(client);
  });

  afterEach(async () => {
    cancelPendingPreferenceSync();
    await flushPendingPreferenceSync();
    vi.useRealTimers();
    localStorage.clear();
    sessionStorage.clear();
  });

  it('writes preferences to the requested account', async () => {
    await pushPreferencesToCloud(
      'user-a',
      settings()
    );

    expect(writes).toHaveBeenCalledTimes(1);

    expect(writes.mock.calls[0][0])
      .toMatchObject({
        user_id: 'user-a',
        theme: 'dark',
      });
  });

  it('deduplicates identical sequential writes', async () => {
    await pushPreferencesToCloud('user-a', settings());
    await pushPreferencesToCloud('user-a', settings());

    expect(writes).toHaveBeenCalledTimes(1);
  });

  it('deduplicates concurrent identical writes', async () => {
    await Promise.all([
      pushPreferencesToCloud('user-a', settings()),
      pushPreferencesToCloud('user-a', settings()),
      pushPreferencesToCloud('user-a', settings()),
    ]);

    expect(writes).toHaveBeenCalledTimes(1);
  });

  it('serializes different preferences for one account', async () => {
    const gate = deferred();

    writes.mockReturnValueOnce(gate.promise);

    const first = pushPreferencesToCloud(
      'user-a',
      settings('dark')
    );

    const second = pushPreferencesToCloud(
      'user-a',
      settings('light')
    );

    await tick();

    const callsBeforeSettlement = writes.mock.calls.length;

    gate.resolve({ error: null });

    await Promise.all([first, second]);

    expect(callsBeforeSettlement).toBe(1);

    expect(
      writes.mock.calls.map(([record]) => record.theme)
    ).toEqual(['dark', 'light']);
  });

  it('allows independent writes for separate accounts', async () => {
    const gate = deferred();

    writes.mockImplementation(record =>
      record.user_id === 'user-a'
        ? gate.promise
        : Promise.resolve({ error: null })
    );

    const first = pushPreferencesToCloud(
      'user-a',
      settings()
    );

    await pushPreferencesToCloud(
      'user-b',
      settings('light')
    );

    const accountsBeforeSettlement =
      writes.mock.calls.map(([record]) => record.user_id);

    gate.resolve({ error: null });

    await first;

    expect(accountsBeforeSettlement)
      .toContain('user-b');
  });

  it('cancels writes waiting for client initialization', async () => {
    const gate = deferred();

    mocks.getClient.mockReturnValueOnce(gate.promise);

    const operation = pushPreferencesToCloud(
      'user-a',
      settings()
    );

    await tick();

    expect(mocks.getClient).toHaveBeenCalled();

    cancelPendingPreferenceSync('user-a');

    gate.resolve(client);

    await operation;

    expect(writes).not.toHaveBeenCalled();
  });

  it('rechecks consent after client initialization', async () => {
    const gate = deferred();

    mocks.getClient.mockReturnValueOnce(gate.promise);

    const operation = pushPreferencesToCloud(
      'user-a',
      settings()
    );

    await tick();

    setSyncConsentState('user-a', 'disabled');

    gate.resolve(client);

    await operation;

    expect(writes).not.toHaveBeenCalled();
  });

  it('does not deduplicate a failed preference write', async () => {
    writes.mockResolvedValueOnce({
      error: new Error('Mock network failure'),
    });

    await pushPreferencesToCloud('user-a', settings());
    await pushPreferencesToCloud('user-a', settings());

    expect(writes).toHaveBeenCalledTimes(2);
  });

  it('retries after a rejected preference request', async () => {
    writes.mockRejectedValueOnce(
      new Error('Mock transport rejection')
    );

    await pushPreferencesToCloud('user-a', settings());
    await pushPreferencesToCloud('user-a', settings());

    expect(writes).toHaveBeenCalledTimes(2);
  });

  it('cancels scheduled preference writes', async () => {
    vi.useFakeTimers();

    schedulePreferencesPush(
      'user-a',
      settings(),
      400
    );

    cancelPendingPreferenceSync('user-a');

    await vi.advanceTimersByTimeAsync(500);

    expect(writes).not.toHaveBeenCalled();
  });

  it('snapshots scheduled preference payloads', async () => {
    vi.useFakeTimers();

    const source = settings('dark');

    schedulePreferencesPush(
      'user-a',
      source,
      400
    );

    source.theme = 'light';

    await vi.advanceTimersByTimeAsync(500);
    await flushPendingPreferenceSync('user-a');

    expect(writes).toHaveBeenCalledTimes(1);

    expect(writes.mock.calls[0][0].theme)
      .toBe('dark');
  });

  it('uses only the latest debounced payload', async () => {
    vi.useFakeTimers();

    schedulePreferencesPush(
      'user-a',
      settings('dark'),
      400
    );

    schedulePreferencesPush(
      'user-a',
      settings('light'),
      400
    );

    await vi.advanceTimersByTimeAsync(500);
    await flushPendingPreferenceSync('user-a');

    expect(writes).toHaveBeenCalledTimes(1);

    expect(writes.mock.calls[0][0].theme)
      .toBe('light');
  });

  it('flushes only the requested account', async () => {
    vi.useFakeTimers();

    schedulePreferencesPush(
      'user-a',
      settings(),
      400
    );

    schedulePreferencesPush(
      'user-b',
      settings(),
      400
    );

    await flushPendingPreferenceSync('user-a');

    expect(writes).toHaveBeenCalledTimes(1);

    expect(writes.mock.calls[0][0].user_id)
      .toBe('user-a');

    await flushPendingPreferenceSync('user-b');

    expect(writes).toHaveBeenCalledTimes(2);
  });

  it('cancels all scheduled account preferences', async () => {
    vi.useFakeTimers();

    schedulePreferencesPush(
      'user-a',
      settings(),
      400
    );

    schedulePreferencesPush(
      'user-b',
      settings(),
      400
    );

    cancelPendingPreferenceSync();

    await vi.advanceTimersByTimeAsync(500);

    expect(writes).not.toHaveBeenCalled();
  });

  it('does not cache cancelled request success', async () => {
    const gate = deferred();

    writes.mockReturnValueOnce(gate.promise);

    const first = pushPreferencesToCloud(
      'user-a',
      settings()
    );

    await tick();

    expect(writes).toHaveBeenCalledTimes(1);

    cancelPendingPreferenceSync('user-a');

    gate.resolve({ error: null });

    await first;

    await pushPreferencesToCloud(
      'user-a',
      settings()
    );

    expect(writes).toHaveBeenCalledTimes(2);
  });

  it('preserves a new write following cancellation', async () => {
    const gate = deferred();

    writes.mockReturnValueOnce(gate.promise);

    const oldWrite = pushPreferencesToCloud(
      'user-a',
      settings('dark')
    );

    await tick();

    cancelPendingPreferenceSync('user-a');

    const newWrite = pushPreferencesToCloud(
      'user-a',
      settings('light')
    );

    gate.resolve({ error: null });

    await Promise.all([oldWrite, newWrite]);

    expect(
      writes.mock.calls.map(([record]) => record.theme)
    ).toEqual(['dark', 'light']);
  });

  it('does not revive a queued preference write after disabling and re-enabling consent', async () => {
    const gate = deferred();
    mocks.getClient.mockReturnValueOnce(gate.promise);
    const obsolete = pushPreferencesToCloud('user-a', settings('dark'));
    await tick();
    expect(mocks.getClient).toHaveBeenCalled();
    setSyncConsentState('user-a', 'disabled');
    setSyncConsentState('user-a', 'enabled');
    gate.resolve(client);
    await obsolete;
    expect(writes).not.toHaveBeenCalled();
    await pushPreferencesToCloud('user-a', settings('light'));
    expect(writes).toHaveBeenCalledTimes(1);
    expect(writes.mock.calls[0][0]).toMatchObject({ user_id: 'user-a', theme: 'light' });
  });

  it('cancels scheduled writes on consent revocation without affecting other accounts', async () => {
    vi.useFakeTimers();
    schedulePreferencesPush('user-a', settings('dark'), 400);
    schedulePreferencesPush('user-b', settings('light'), 400);
    setSyncConsentState('user-a', 'disabled');
    setSyncConsentState('user-a', 'enabled');
    await vi.advanceTimersByTimeAsync(500);
    await flushPendingPreferenceSync();
    expect(writes).toHaveBeenCalledTimes(1);
    expect(writes.mock.calls[0][0]).toMatchObject({ user_id: 'user-b', theme: 'light' });
  });

  it('permits a fresh write of the same settings following consent revocation', async () => {
    await pushPreferencesToCloud('user-a', settings('dark'));
    setSyncConsentState('user-a', 'disabled');
    setSyncConsentState('user-a', 'enabled');
    await pushPreferencesToCloud('user-a', settings('dark'));
    expect(writes).toHaveBeenCalledTimes(2);
  });

});
