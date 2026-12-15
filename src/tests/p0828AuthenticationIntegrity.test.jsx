import {
  describe, it, expect, beforeEach, afterEach, vi,
} from 'vitest';

import {
  render, screen, act, cleanup, waitFor,
} from '@testing-library/react';

import { useContext } from 'react';

import {
  AuthProvider,
  AuthContext,
} from '../auth/AuthProvider.jsx';

import {
  normalizeAuthError,
} from '../auth/authService.js';

import {
  setActiveAccountScope,
} from '../services/storageService.js';

import {
  enableMockAuthSession,
  cleanupMockAuthSession,
} from './helpers/mockAuthSession.js';

const mocks = vi.hoisted(() => ({
  fetchProfile: vi.fn(),
  getAvatar: vi.fn(),
  clearProfiles: vi.fn(),
  synchronize: vi.fn(),
  getConsent: vi.fn(),
  cancelPreferences: vi.fn(),
  flushPreferences: vi.fn(),
}));

vi.mock('../services/profileService.js', () => ({
  fetchOrCreateProfile: mocks.fetchProfile,
  getAvatarSignedUrl: mocks.getAvatar,
  clearProfileCaches: mocks.clearProfiles,
}));

vi.mock('../services/cloudSyncService.js', () => ({
  getSyncConsentState: mocks.getConsent,
  synchronizeAccountData: mocks.synchronize,
  cancelPendingPreferenceSync: mocks.cancelPreferences,
  flushPendingPreferenceSync: mocks.flushPreferences,
}));

vi.mock('../auth/sessionStorageAdapter.js', async importOriginal => {
  const actual = await importOriginal();

  return {
    ...actual,
    hasStoredSupabaseSession: () => false,
  };
});

let auth;

function Probe() {
  auth = useContext(AuthContext);

  return (
    <div>
      <span data-testid="uid">{auth.user?.id || 'none'}</span>
      <span data-testid="profile">
        {auth.profile?.display_name || 'none'}
      </span>
      <span data-testid="avatar">{auth.avatarUrl || 'none'}</span>
      <span data-testid="synced">{auth.lastSyncedAt || 'none'}</span>
      <span data-testid="sync">{auth.syncStatus}</span>
    </div>
  );
}

function deferred() {
  let resolve;
  let reject;

  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });

  return { promise, resolve, reject };
}

function session(id, suffix = 'initial') {
  return {
    user: {
      id,
      email: `${id}@example.invalid`,
      user_metadata: { display_name: id },
    },
    access_token: `synthetic-token-${id}-${suffix}`,
  };
}

const accountA = session('account-a');
const accountB = session('account-b');

function mount() {
  return render(
    <AuthProvider>
      <Probe />
    </AuthProvider>
  );
}

async function hydrate(nextSession) {
  await act(async () => {
    await auth.hydrateAuthenticatedUser(nextSession);
  });
}

describe('Batch 16.2 - Account state isolation', () => {
  beforeEach(() => {
    auth = undefined;
    localStorage.clear();
    sessionStorage.clear();
    enableMockAuthSession();
    setActiveAccountScope(null);

    mocks.fetchProfile.mockReset();
    mocks.getAvatar.mockReset();
    mocks.synchronize.mockReset();
    mocks.getConsent.mockReset();

    mocks.fetchProfile.mockImplementation(async user => ({
      id: user.id,
      display_name: user.id,
      avatar_path: `${user.id}/avatar.png`,
    }));

    mocks.getAvatar.mockImplementation(async path =>
      `https://example.invalid/${path}`
    );

    mocks.getConsent.mockReturnValue('enabled');

    mocks.synchronize.mockResolvedValue({
      status: 'up_to_date',
      lastSyncedAt: '2026-12-14T00:00:00Z',
    });
  });

  afterEach(() => {
    cleanup();
    auth = undefined;
    setActiveAccountScope(null);
    cleanupMockAuthSession();
    vi.restoreAllMocks();
  });

  it('clears previous account information while the next profile loads', async () => {
    mount();
    await hydrate(accountA);

    expect(screen.getByTestId('profile').textContent)
      .toBe('account-a');

    expect(screen.getByTestId('avatar').textContent)
      .toContain('account-a');

    const gate = deferred();

    mocks.fetchProfile.mockImplementationOnce(() => gate.promise);

    let pending;

    await act(async () => {
      pending = auth.hydrateAuthenticatedUser(accountB);
    });

    await waitFor(() => {
      expect(mocks.fetchProfile).toHaveBeenCalledTimes(2);
    });

    expect(screen.getByTestId('uid').textContent)
      .toBe('account-b');

    expect(screen.getByTestId('profile').textContent).toBe('none');
    expect(screen.getByTestId('avatar').textContent).toBe('none');
    expect(screen.getByTestId('synced').textContent).toBe('none');

    await act(async () => {
      gate.resolve({
        id: 'account-b',
        display_name: 'Account B',
      });

      await pending;
    });

    expect(screen.getByTestId('profile').textContent)
      .toBe('Account B');
  });

  it('ignores delayed profile refreshes from a previous account', async () => {
    mount();
    await hydrate(accountA);

    const gate = deferred();

    mocks.fetchProfile.mockImplementationOnce(() => gate.promise);

    let pending;

    await act(async () => {
      pending = auth.refreshProfile();
    });

    await hydrate(accountB);

    let staleResult;

    await act(async () => {
      gate.resolve({
        id: 'account-a',
        display_name: 'Stale Account A',
        avatar_path: 'account-a/stale.png',
      });

      staleResult = await pending;
    });

    expect(staleResult).toBeNull();

    expect(screen.getByTestId('profile').textContent)
      .toBe('account-b');

    expect(screen.getByTestId('avatar').textContent)
      .toContain('account-b');
  });

  it('ignores delayed avatar refreshes after switching accounts', async () => {
    mount();
    await hydrate(accountA);

    const gate = deferred();

    mocks.getAvatar.mockImplementationOnce(() => gate.promise);

    let pending;

    await act(async () => {
      pending = auth.refreshProfile();
    });

    await hydrate(accountB);

    await act(async () => {
      gate.resolve('https://example.invalid/stale-avatar.png');
      await pending;
    });

    expect(screen.getByTestId('avatar').textContent)
      .toContain('account-b');

    expect(screen.getByTestId('avatar').textContent)
      .not.toContain('stale-avatar');
  });

  it('ignores a stale initial profile hydration', async () => {
    mount();

    const gate = deferred();

    mocks.fetchProfile.mockImplementationOnce(() => gate.promise);

    let pending;

    await act(async () => {
      pending = auth.hydrateAuthenticatedUser(accountA);
    });

    await waitFor(() => {
      expect(mocks.fetchProfile).toHaveBeenCalledTimes(1);
    });

    await hydrate(accountB);

    await act(async () => {
      gate.resolve({
        id: 'account-a',
        display_name: 'Delayed Account A',
      });

      await pending;
    });

    expect(screen.getByTestId('uid').textContent)
      .toBe('account-b');

    expect(screen.getByTestId('profile').textContent)
      .toBe('account-b');
  });

  it('clears private profile and synchronization state when the session ends', async () => {
    mount();
    await hydrate(accountA);

    expect(screen.getByTestId('synced').textContent)
      .not.toBe('none');

    await hydrate(null);

    expect(screen.getByTestId('uid').textContent).toBe('none');
    expect(screen.getByTestId('profile').textContent).toBe('none');
    expect(screen.getByTestId('avatar').textContent).toBe('none');
    expect(screen.getByTestId('synced').textContent).toBe('none');
    expect(screen.getByTestId('sync').textContent).toBe('local_only');
  });

  it('returns no profile or cloud work for an unauthenticated account', async () => {
    mount();

    expect(await auth.refreshProfile()).toBeNull();

    expect(await auth.triggerSync())
      .toEqual({ status: 'local_only' });

    expect(mocks.fetchProfile).not.toHaveBeenCalled();
    expect(mocks.synchronize).not.toHaveBeenCalled();
  });

  it('avoids synchronizing accounts with disabled consent', async () => {
    mocks.getConsent.mockReturnValue('disabled');

    mount();
    await hydrate(accountA);

    expect(mocks.synchronize).not.toHaveBeenCalled();

    expect(screen.getByTestId('sync').textContent)
      .toBe('local_only');
  });

  it('aborts manual synchronization when switching accounts', async () => {
    mount();
    await hydrate(accountA);

    const gate = deferred();
    let signal;
    let pending;

    mocks.synchronize.mockImplementationOnce((uid, options) => {
      expect(uid).toBe('account-a');
      signal = options.signal;
      return gate.promise;
    });

    await act(async () => {
      pending = auth.triggerSync();
    });

    await waitFor(() => {
      expect(signal).toBeInstanceOf(AbortSignal);
    });

    expect(signal.aborted).toBe(false);

    await hydrate(accountB);

    expect(signal.aborted).toBe(true);

    let result;

    await act(async () => {
      gate.resolve({
        status: 'error',
        error: 'Stale account A error',
      });
      result = await pending;
    });

    expect(result.status).toBe('cancelled');
    expect(screen.getByTestId('uid').textContent).toBe('account-b');
    expect(screen.getByTestId('sync').textContent).toBe('up_to_date');
  });

  it('deduplicates overlapping manual and reconnect synchronization', async () => {
    mount();
    await hydrate(accountA);

    mocks.synchronize.mockClear();

    const gate = deferred();
    mocks.synchronize.mockImplementationOnce(() => gate.promise);

    let first;
    let second;

    await act(async () => {
      first = auth.triggerSync();
      second = auth.triggerSync();
      window.dispatchEvent(new Event('online'));
    });

    await waitFor(() => {
      expect(mocks.synchronize).toHaveBeenCalledTimes(1);
    });

    const expected = {
      status: 'up_to_date',
      lastSyncedAt: '2026-12-14T02:00:00Z',
    };

    let results;

    await act(async () => {
      gate.resolve(expected);
      results = await Promise.all([first, second]);
    });

    expect(results).toEqual([expected, expected]);
    expect(mocks.synchronize).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('synced').textContent)
      .toBe(expected.lastSyncedAt);
  });

  it('aborts reconnect synchronization when the session ends', async () => {
    mount();
    await hydrate(accountA);

    const gate = deferred();
    let signal;

    mocks.synchronize.mockImplementationOnce((uid, options) => {
      expect(uid).toBe('account-a');
      signal = options.signal;
      return gate.promise;
    });

    await act(async () => {
      window.dispatchEvent(new Event('online'));
    });

    await waitFor(() => {
      expect(signal).toBeInstanceOf(AbortSignal);
    });

    await hydrate(null);

    expect(signal.aborted).toBe(true);

    await act(async () => {
      gate.resolve({
        status: 'up_to_date',
        lastSyncedAt: '2099-01-01T00:00:00Z',
      });
    });

    expect(screen.getByTestId('uid').textContent).toBe('none');
    expect(screen.getByTestId('sync').textContent).toBe('local_only');
    expect(screen.getByTestId('synced').textContent).toBe('none');
  });

  it('rejects stale sync results after same-account session renewal', async () => {
    mount();
    await hydrate(accountA);

    const gate = deferred();
    let signal;
    let pending;

    mocks.synchronize.mockImplementationOnce((uid, options) => {
      expect(uid).toBe('account-a');
      signal = options.signal;
      return gate.promise;
    });

    await act(async () => {
      pending = auth.triggerSync();
    });

    await waitFor(() => {
      expect(signal).toBeInstanceOf(AbortSignal);
    });

    await hydrate(session('account-a', 'renewed-session'));

    expect(signal.aborted).toBe(true);

    let result;

    await act(async () => {
      gate.resolve({
        status: 'up_to_date',
        lastSyncedAt: '2099-01-01T00:00:00Z',
      });
      result = await pending;
    });

    expect(result.status).toBe('cancelled');
    expect(screen.getByTestId('uid').textContent).toBe('account-a');
    expect(screen.getByTestId('synced').textContent)
      .toBe('2026-12-14T00:00:00Z');
  });

  it('allows a new synchronization after a rejected request', async () => {
    mount();
    await hydrate(accountA);

    mocks.synchronize.mockClear();

    mocks.synchronize.mockRejectedValueOnce(
      new Error('Synthetic backend failure')
    );

    let failed;

    await act(async () => {
      failed = await auth.triggerSync();
    });

    expect(failed.status).toBe('error');
    expect(screen.getByTestId('sync').textContent).toBe('error');

    let retried;

    await act(async () => {
      retried = await auth.triggerSync();
    });

    expect(retried.status).toBe('up_to_date');
    expect(screen.getByTestId('sync').textContent).toBe('up_to_date');
    expect(mocks.synchronize).toHaveBeenCalledTimes(2);
  });

  it('does not initiate manual or reconnect sync with disabled consent', async () => {
    mount();
    await hydrate(accountA);

    mocks.synchronize.mockClear();
    mocks.getConsent.mockReturnValue('disabled');

    let result;

    await act(async () => {
      result = await auth.triggerSync();
      window.dispatchEvent(new Event('online'));
    });

    expect(result.status).toBe('local_only');
    expect(mocks.synchronize).not.toHaveBeenCalled();
    expect(screen.getByTestId('sync').textContent).toBe('local_only');
  });

  it('aborts outstanding synchronization on provider unmount', async () => {
    const view = mount();
    await hydrate(accountA);

    const gate = deferred();
    let signal;
    let pending;

    mocks.synchronize.mockImplementationOnce((uid, options) => {
      expect(uid).toBe('account-a');
      signal = options.signal;
      return gate.promise;
    });

    await act(async () => {
      pending = auth.triggerSync();
    });

    await waitFor(() => {
      expect(signal).toBeInstanceOf(AbortSignal);
    });

    expect(signal.aborted).toBe(false);

    view.unmount();

    expect(signal.aborted).toBe(true);

    gate.resolve({
      status: 'up_to_date',
      lastSyncedAt: '2099-01-01T00:00:00Z',
    });

    expect(await pending).toEqual({ status: 'cancelled' });
  });

  it('aborts active synchronization when explicitly signing out', async () => {
    mount();
    await hydrate(accountA);

    const gate = deferred();
    let signal;
    let pending;

    mocks.synchronize.mockImplementationOnce((uid, options) => {
      expect(uid).toBe('account-a');
      signal = options.signal;
      return gate.promise;
    });

    await act(async () => {
      pending = auth.triggerSync();
    });

    await waitFor(() => {
      expect(signal).toBeInstanceOf(AbortSignal);
    });

    const flushGate = deferred();

    mocks.flushPreferences.mockClear();
    mocks.flushPreferences.mockImplementationOnce(
      () => flushGate.promise
    );

    let signingOut;

    await act(async () => {
      signingOut = auth.signOut({ scope: 'local' });
    });

    await waitFor(() => {
      expect(mocks.flushPreferences)
        .toHaveBeenCalledWith('account-a');
    });

    expect(signal.aborted).toBe(true);

    await act(async () => {
      gate.resolve({
        status: 'up_to_date',
        lastSyncedAt: '2099-01-01T00:00:00Z',
      });

      expect(await pending).toEqual({ status: 'cancelled' });

      flushGate.resolve();
      await signingOut;
    });

    expect(screen.getByTestId('uid').textContent)
      .toBe('none');

    expect(screen.getByTestId('sync').textContent)
      .toBe('local_only');

    expect(screen.getByTestId('synced').textContent)
      .toBe('none');
  });

  it('removes reconnection listeners on provider unmount', async () => {
    const view = mount();
    await hydrate(accountA);

    mocks.synchronize.mockClear();

    view.unmount();

    await act(async () => {
      window.dispatchEvent(new Event('online'));
    });

    expect(mocks.synchronize).not.toHaveBeenCalled();
  });

  it('deduplicates hydration of the same session', async () => {
    mount();

    await hydrate(accountA);
    await hydrate(accountA);

    expect(mocks.fetchProfile).toHaveBeenCalledTimes(1);
    expect(mocks.synchronize).toHaveBeenCalledTimes(1);
  });
});

describe('Batch 16.2 - Authentication error sanitization', () => {
  it.each([
    ['invalid login credentials', /Incorrect email address or password/],
    ['email not confirmed', /email address is not verified/],
    ['phone not confirmed', /authentication method is not supported/],
    ['token has expired', /expired/],
    ['invalid OTP', /verification code is incorrect/],
    ['signup is disabled', /registration is currently closed/],
    ['user not found', /Sign-in failed/],
    ['already registered', /email address already exists/],
    ['weak password', /stronger password/],
    ['same password', /must be different/],
    ['reauthentication required', /confirm your identity/],
    ['network error', /Unable to reach/],
    ['SMS provider unavailable', /use email authentication/],
  ])('returns a safe recognized message for %s', (input, expected) => {
    expect(normalizeAuthError(input)).toMatch(expected);
  });

  it('handles rate-limit status without exposing backend details', () => {
    expect(normalizeAuthError({
      status: 429,
      message: 'Synthetic internal diagnostic',
    })).toMatch(/Too many verification attempts/);
  });

  it('does not expose unknown backend error contents', () => {
    const message = normalizeAuthError({
      message: 'Internal SQL failure: synthetic-secret-value',
    });

    expect(message)
      .toBe('Authentication request failed. Please try again.');

    expect(message).not.toContain('synthetic-secret-value');
    expect(message).not.toContain('SQL');
  });

  it('handles absent and empty error details', () => {
    expect(normalizeAuthError(null))
      .toMatch(/authentication error occurred/i);

    expect(normalizeAuthError({}))
      .toBe('Authentication request failed. Please try again.');
  });
});
