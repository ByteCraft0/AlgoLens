import {
  describe,
  it,
  expect,
  beforeEach,
  afterEach,
  vi,
} from 'vitest';

import {
  render,
  screen,
  waitFor,
  act,
  cleanup,
} from '@testing-library/react';

import { StrictMode, useContext } from 'react';

import {
  AuthProvider,
  AuthContext,
} from '../auth/AuthProvider.jsx';

const mocks = vi.hoisted(() => ({
  getClient: vi.fn(),
  hasSession: vi.fn(),
  fetchProfile: vi.fn(),
  getAvatar: vi.fn(),
  clearProfiles: vi.fn(),
  synchronize: vi.fn(),
  cancelPreferences: vi.fn(),
  flushPreferences: vi.fn(),
  signOut: vi.fn(),
}));

vi.mock('../auth/authConfig.js', () => ({
  isSupabaseConfigured: () => true,
  getAuthMethodConfig: () => ({
    emailPassword: true,
    emailOtp: true,
  }),
  parseAuthCallbackFromUrl: () => ({
    hasCallback: false,
  }),
}));

vi.mock('../auth/supabaseClient.js', () => ({
  getSupabaseClient: mocks.getClient,
}));

vi.mock('../auth/sessionStorageAdapter.js', () => ({
  getPersistenceMode: () => 'local',
  hasStoredSupabaseSession: mocks.hasSession,
  setPersistenceMode: mode => mode,
}));

vi.mock('../services/profileService.js', () => ({
  fetchOrCreateProfile: mocks.fetchProfile,
  getAvatarSignedUrl: mocks.getAvatar,
  clearProfileCaches: mocks.clearProfiles,
}));

vi.mock('../services/cloudSyncService.js', () => ({
  getSyncConsentState: () => 'enabled',
  synchronizeAccountData: mocks.synchronize,
  cancelPendingPreferenceSync: mocks.cancelPreferences,
  flushPendingPreferenceSync: mocks.flushPreferences,
}));

vi.mock('../auth/authService.js', () => ({
  signOutUser: mocks.signOut,
}));

let auth;
let listener;
let client;
let unsubscribe;

function deferred() {
  let resolve;
  let reject;

  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });

  return { promise, resolve, reject };
}

function session(id, token = id) {
  return {
    access_token: `test-session-${token}`,
    user: {
      id,
      email: `${id}@example.invalid`,
      user_metadata: {
        display_name: id,
      },
    },
  };
}

function Probe() {
  auth = useContext(AuthContext);

  return (
    <div>
      <span data-testid="status">
        {auth.authStatus}
      </span>

      <span data-testid="uid">
        {auth.user?.id || 'none'}
      </span>

      <span data-testid="profile">
        {auth.profile?.display_name || 'none'}
      </span>
    </div>
  );
}

function mountProvider() {
  return render(
    <AuthProvider>
      <Probe />
    </AuthProvider>
  );
}

async function emit(event, value) {
  await act(async () => {
    listener(event, value);
  });
}

async function hydrate(value) {
  await act(async () => {
    await auth.hydrateAuthenticatedUser(value);
  });
}

async function settleImports() {
  await act(async () => {
    await vi.dynamicImportSettled();
  });
}

describe('Batch 4 - Authentication lifecycle integrity', () => {
  beforeEach(() => {
    vi.resetAllMocks();

    localStorage.clear();
    sessionStorage.clear();

    auth = null;
    listener = null;

    mocks.hasSession.mockReturnValue(false);

    unsubscribe = vi.fn();

    client = {
      auth: {
        getSession: vi.fn(async () => ({
          data: { session: null },
          error: null,
        })),
        onAuthStateChange: vi.fn(callback => {
          listener = callback;

          return {
            data: {
              subscription: { unsubscribe },
            },
          };
        }),
      },
    };

    mocks.getClient.mockResolvedValue(client);

    mocks.fetchProfile.mockImplementation(async user => ({
      id: user.id,
      display_name: user.id,
    }));

    mocks.getAvatar.mockResolvedValue(null);

    mocks.synchronize.mockResolvedValue({
      status: 'up_to_date',
    });

    mocks.flushPreferences.mockResolvedValue(undefined);
    mocks.signOut.mockResolvedValue({ error: null });
  });

  afterEach(async () => {
    cleanup();
    await settleImports();
    localStorage.clear();
    sessionStorage.clear();
  });

  it('does not register a delayed listener after unmount', async () => {
    const gate = deferred();

    mocks.getClient.mockReturnValue(gate.promise);
    mocks.hasSession.mockReturnValue(true);

    const view = mountProvider();

    await waitFor(() => {
      expect(mocks.getClient).toHaveBeenCalled();
    });

    view.unmount();

    await act(async () => {
      gate.resolve(client);
      await gate.promise;
    });

    expect(client.auth.onAuthStateChange)
      .not.toHaveBeenCalled();
  });

  it('unsubscribes an established listener on unmount', async () => {
    const view = mountProvider();

    await act(async () => {
      await auth.ensureClientAndListener();
    });

    expect(client.auth.onAuthStateChange)
      .toHaveBeenCalledTimes(1);

    view.unmount();

    expect(unsubscribe)
      .toHaveBeenCalledTimes(1);
  });

  it('ignores obsolete authentication callbacks after unmount', async () => {
    const view = mountProvider();

    await act(async () => {
      await auth.ensureClientAndListener();
    });

    const obsoleteListener = listener;

    view.unmount();

    await act(async () => {
      obsoleteListener(
        'SIGNED_IN',
        session('obsolete-user')
      );
    });

    await settleImports();

    expect(mocks.fetchProfile)
      .not.toHaveBeenCalled();

    expect(mocks.synchronize)
      .not.toHaveBeenCalled();
  });

  it('does not restore an old bootstrap session after sign-out', async () => {
    const gate = deferred();

    mocks.hasSession.mockReturnValue(true);
    client.auth.getSession.mockReturnValue(gate.promise);

    mountProvider();

    await waitFor(() => {
      expect(client.auth.getSession)
        .toHaveBeenCalled();
    });

    await emit('SIGNED_OUT', null);

    await act(async () => {
      gate.resolve({
        data: { session: session('old-user') },
        error: null,
      });

      await gate.promise;
    });

    expect(
      screen.getByTestId('status')
    ).toHaveTextContent('unauthenticated');

    expect(
      screen.getByTestId('uid')
    ).toHaveTextContent('none');

    expect(mocks.fetchProfile)
      .not.toHaveBeenCalled();
  });

  it('preserves a newer authenticated session over delayed bootstrap', async () => {
    const gate = deferred();

    mocks.hasSession.mockReturnValue(true);
    client.auth.getSession.mockReturnValue(gate.promise);

    mountProvider();

    await waitFor(() => {
      expect(client.auth.getSession)
        .toHaveBeenCalled();
    });

    await emit(
      'SIGNED_IN',
      session('new-user')
    );

    await waitFor(() => {
      expect(
        screen.getByTestId('profile')
      ).toHaveTextContent('new-user');
    });

    await act(async () => {
      gate.resolve({
        data: { session: session('old-user') },
        error: null,
      });

      await gate.promise;
    });

    expect(
      screen.getByTestId('uid')
    ).toHaveTextContent('new-user');

    expect(
      screen.getByTestId('profile')
    ).toHaveTextContent('new-user');
  });

  it('does not publish an old bootstrap error over a newer session', async () => {
    const gate = deferred();

    mocks.hasSession.mockReturnValue(true);
    client.auth.getSession.mockReturnValue(gate.promise);

    mountProvider();

    await waitFor(() => {
      expect(client.auth.getSession)
        .toHaveBeenCalled();
    });

    await emit(
      'SIGNED_IN',
      session('active-user')
    );

    await act(async () => {
      gate.resolve({
        data: null,
        error: new Error('Obsolete session error'),
      });

      await gate.promise;
    });

    expect(
      screen.getByTestId('status')
    ).toHaveTextContent('authenticated');

    expect(
      screen.getByTestId('uid')
    ).toHaveTextContent('active-user');
  });

  it('returns to mandatory login after explicit session loss', async () => {
    mountProvider();

    await hydrate(session('active-user'));

    expect(
      screen.getByTestId('status')
    ).toHaveTextContent('authenticated');

    await hydrate(null);

    expect(
      screen.getByTestId('status')
    ).toHaveTextContent('unauthenticated');

    expect(
      screen.getByTestId('uid')
    ).toHaveTextContent('none');
  });

  it('ignores an obsolete profile response after account switching', async () => {
    mountProvider();

    await hydrate(session('first-user'));

    const gate = deferred();

    mocks.fetchProfile.mockReturnValueOnce(gate.promise);

    let refresh;

    await act(async () => {
      refresh = auth.refreshProfile();
      await vi.dynamicImportSettled();
    });

    await hydrate(session('second-user'));

    await act(async () => {
      gate.resolve({
        id: 'first-user',
        display_name: 'Obsolete Profile',
      });

      await refresh;
    });

    expect(
      screen.getByTestId('uid')
    ).toHaveTextContent('second-user');

    expect(
      screen.getByTestId('profile')
    ).toHaveTextContent('second-user');
  });

  it('uses the latest overlapping profile refresh', async () => {
    mountProvider();

    await hydrate(session('active-user'));

    const older = deferred();
    const newer = deferred();

    mocks.fetchProfile
      .mockReturnValueOnce(older.promise)
      .mockReturnValueOnce(newer.promise);

    let first;
    let second;

    await act(async () => {
      first = auth.refreshProfile();
      await vi.dynamicImportSettled();

      second = auth.refreshProfile();
      await vi.dynamicImportSettled();
    });

    await act(async () => {
      newer.resolve({
        id: 'active-user',
        display_name: 'Newest Profile',
      });

      await second;
    });

    await act(async () => {
      older.resolve({
        id: 'active-user',
        display_name: 'Older Profile',
      });

      await first;
    });

    expect(
      screen.getByTestId('profile')
    ).toHaveTextContent('Newest Profile');
  });

  it('does not restore a delayed profile after logout', async () => {
    mountProvider();

    await hydrate(session('active-user'));

    const gate = deferred();

    mocks.fetchProfile.mockReturnValueOnce(gate.promise);

    let refresh;

    await act(async () => {
      refresh = auth.refreshProfile();
      await vi.dynamicImportSettled();
    });

    await hydrate(null);

    await act(async () => {
      gate.resolve({
        id: 'active-user',
        display_name: 'Obsolete Profile',
      });

      await refresh;
    });

    expect(
      screen.getByTestId('profile')
    ).toHaveTextContent('none');

    expect(
      screen.getByTestId('status')
    ).toHaveTextContent('unauthenticated');
  });

  it.each([false, true])(
    'restores a stored session in StrictMode (delayed client: %s)',
    async delayed => {
      const gate = deferred();

      mocks.hasSession.mockReturnValue(true);

      client.auth.getSession.mockResolvedValue({
        data: {
          session: session('strict-mode-user'),
        },
        error: null,
      });

      if (delayed) {
        mocks.getClient.mockReturnValue(gate.promise);
      }

      const view = render(
        <StrictMode>
          <AuthProvider>
            <Probe />
          </AuthProvider>
        </StrictMode>
      );

      if (delayed) {
        await act(async () => {
          gate.resolve(client);
          await gate.promise;
        });
      }

      await waitFor(() => {
        expect(
          screen.getByTestId('status')
        ).toHaveTextContent('authenticated');

        expect(
          screen.getByTestId('profile')
        ).toHaveTextContent('strict-mode-user');
      }, { timeout: 5000 });

      expect(
        screen.getByTestId('uid')
      ).toHaveTextContent('strict-mode-user');

      expect(mocks.getClient)
        .toHaveBeenCalledTimes(2);

      expect(client.auth.onAuthStateChange)
        .toHaveBeenCalledTimes(1);

      view.unmount();

      expect(unsubscribe)
        .toHaveBeenCalledTimes(1);
    }
  );
});
