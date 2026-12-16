import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, waitFor, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../auth/AuthProvider.jsx';
import { useAuth } from '../hooks/useAuth.js';
import {
  setSyncConsentState,
  mergeGuestDataIntoAccount,
  synchronizeAccountData,
  pushPreferencesToCloud,
  schedulePreferencesPush,
  flushPendingPreferenceSync,
  cancelPendingPreferenceSync,
  buildAccountExportPayload,
  deleteUserAccount,
} from '../services/cloudSyncService.js';
import {
  signUpWithEmailPassword,
  signUpWithEmailOtp,
  signInWithEmailPassword,
  verifyOtpCode,
  resendVerificationCode,
  requestPasswordResetEmail,
  signOutUser,
  processAuthCallback,
} from '../auth/authService.js';
import {
  updateTopicProgress,
  toggleSavedAlgorithmLocal,
  recordStoredActivity,
  recordDailyActivity,
  setActiveAccountScope,
} from '../services/storageService.js';
import { enableMockAuthSession, cleanupMockAuthSession } from './helpers/mockAuthSession.js';
import { setSupabaseClientForTests } from '../auth/supabaseClient.js';

function AuthProbe() {
  const auth = useAuth();
  return (
    <div>
      <span data-testid="status">{auth.authStatus}</span>
      <span data-testid="uid">{auth.user?.id || 'none'}</span>
      <span data-testid="mig">{String(auth.migrationPromptNeeded)}</span>
      <span data-testid="cb">{auth.callbackOutcome?.nextRoute || 'none'}</span>
      <span data-testid="sync">{auth.syncStatus}</span>
    </div>
  );
}

describe('P08.26 Batch 10: cloudSyncService & AuthProvider/authService Closure', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  afterEach(() => {
    cleanupMockAuthSession();
    cancelPendingPreferenceSync();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('covers cloudSyncService TDZ sync-error, concurrent deduplication, transient retry, abort, and merge flows', async () => {
    enableMockAuthSession();
    const userId = 'sync-tdz-user';
    setSyncConsentState(userId, 'enabled');

    // Populate guest learning data & merge into account
    setActiveAccountScope(null);
    updateTopicProgress('bubble-sort', 'completed');
    toggleSavedAlgorithmLocal('bubble-sort', null);
    recordStoredActivity({ id: 'bubble-sort', title: 'Bubble Sort', category: 'sorting' });
    recordDailyActivity();
    mergeGuestDataIntoAccount(userId);

    // 1. Synchronous throw inside client.from (before first await) -> verifies TDZ fix & cleanup
    setSupabaseClientForTests({
      from: () => {
        throw new Error('sync boom before await');
      },
    });
    const syncThrowRes = await synchronizeAccountData(userId);
    expect(syncThrowRes.status).toBe('error');

    // 2. Concurrent deduplication + async completion + remote merge + applyRemoteSettings
    let fromCalls = 0;
    let resolvePull;
    const gate = new Promise((r) => { resolvePull = r; });
    const appliedSettings = [];
    setSupabaseClientForTests({
      from: (table) => {
        fromCalls += 1;
        const chain = {
          select: () => chain,
          eq: () => chain,
          order: () => chain,
          limit: async () => ({ data: [], error: null }),
          maybeSingle: async () => ({
            data: {
              updated_at: '2026-12-14T00:00:00Z',
              theme: 'light',
              motion_preference: 'reduced',
              preferences_payload: { preferredLanguage: 'python', playbackSpeed: 1.5, codeFontSize: 15, showLabels: false, showIndices: true },
            },
            error: null,
          }),
          upsert: async () => ({ error: null }),
          then: (resolve, reject) => gate.then(() => {
            if (table === 'user_algorithm_progress') {
              return resolve({ data: [{ algorithm_id: 'merge-sort', status: 'completed', updated_at: '2026-12-14T00:00:00Z' }], error: null });
            }
            if (table === 'user_saved_algorithms') {
              return resolve({ data: [{ algorithm_id: 'merge-sort', created_at: '2026-12-14T00:00:00Z' }], error: null });
            }
            return resolve({ data: [], error: null });
          }, reject),
        };
        return chain;
      },
    });

    const p1 = synchronizeAccountData(userId);
    await Promise.resolve(); // allow getSupabaseClient() microtask to register inflightSyncByUser
    const p2 = synchronizeAccountData(userId); // deduplicated via inflightSyncByUser
    resolvePull();
    const [r1, r2] = await Promise.all([p1, p2]);
    expect({ fromCalls, err: r1.error, status: r1.status }).toEqual({ fromCalls: 7, err: undefined, status: 'up_to_date' });
    expect(r2).toMatchObject({ status: 'up_to_date' });

    // Run with applyRemoteSettings
    const r3 = await synchronizeAccountData(userId, {
      applyRemoteSettings: (s) => appliedSettings.push(s),
    });
    expect(r3.status).toBe('up_to_date');
    expect(appliedSettings[0]).toMatchObject({ theme: 'light', reducedMotion: true, preferredLanguage: 'python' });

    // 3. Transient retry (attempt 0 fails with 503, attempt 1 succeeds)
    let attempt = 0;
    setSupabaseClientForTests({
      from: () => {
        attempt += 1;
        const curAttempt = attempt;
        const chain = {
          select: () => chain,
          eq: () => chain,
          order: () => chain,
          limit: async () => ({ data: [], error: null }),
          maybeSingle: async () => ({ data: null, error: null }),
          upsert: async () => ({ error: null }),
          then: (resolve) => resolve(curAttempt <= 4 ? { data: null, error: { status: 503, message: 'timeout' } } : { data: [], error: null }),
        };
        return chain;
      },
    });
    const retryRes = await synchronizeAccountData(userId);
    expect(retryRes.status).toBe('up_to_date');

    // 4. AbortController cancellation before/during sync
    const ac = new AbortController();
    ac.abort();
    const abortedRes = await synchronizeAccountData(userId, { signal: ac.signal });
    expect(abortedRes.status).toBe('cancelled');

    // 5. Preferences push deduplication & export with phone/avatar
    await pushPreferencesToCloud(userId, { theme: 'dark', motionIntensity: 'normal' });
    await pushPreferencesToCloud(userId, { theme: 'dark', motionIntensity: 'normal' }); // dedup hit
    schedulePreferencesPush(userId, { theme: 'light' }, 50);
    await flushPendingPreferenceSync();
    const exp = buildAccountExportPayload({
      user: { id: userId, email: 'learner@algolens.app', phone: '+15551234567', created_at: '2026-01-01' },
      profile: { display_name: 'Ada', avatar_path: `${userId}/a.png`, updated_at: '2026-01-02' },
    });
    expect(exp.account.maskedEmail).toBeTruthy();
    expect(exp.profile.hasAvatar).toBe(true);

    // 6. deleteUserAccount error branches
    setSupabaseClientForTests({
      auth: { signOut: vi.fn(async () => ({ error: null })) },
      functions: {
        invoke: vi.fn(async () => ({
          data: null,
          error: {
            message: 'edge fail',
            context: { json: async () => ({ error: 'Reauth expired', code: 'REAUTH_REQUIRED' }) },
          },
        })),
      },
    });
    await expect(deleteUserAccount({ userId, confirmPhrase: 'DELETE_MY_ACCOUNT' })).rejects.toMatchObject({
      message: 'Reauth expired',
      code: 'REAUTH_REQUIRED',
    });
  });

  it('covers AuthProvider account switching, avatar signed URL, PASSWORD_RECOVERY, TOKEN_REFRESHED, and callback', async () => {
    enableMockAuthSession();
    localStorage.setItem('algolens_guest_progress_v1', JSON.stringify({ topics: { 'bubble-sort': { status: 'completed' } } }));

    let authCb = null;
    const u1 = { id: 'user-one', email: 'one@algolens.app', user_metadata: { display_name: 'One' } };
    const u2 = { id: 'user-two', email: 'two@algolens.app', user_metadata: { display_name: 'Two' } };

    setSupabaseClientForTests({
      auth: {
        getSession: async () => ({ data: { session: { user: u1, access_token: 'tok-1111111111111111' } }, error: null }),
        onAuthStateChange: (cb) => {
          authCb = cb;
          return { data: { subscription: { unsubscribe: () => {} } } };
        },
        signOut: vi.fn(async () => ({ error: null })),
      },
      from: (table) => ({
        select: () => ({
          eq: () => ({
            maybeSingle: async () =>
              table === 'profiles'
                ? { data: { id: u1.id, display_name: 'One', avatar_path: `${u1.id}/pic.png` }, error: null }
                : { data: null, error: null },
            order: () => ({ limit: async () => ({ data: [], error: null }) }),
            then: (r) => r({ data: [], error: null }),
          }),
        }),
        upsert: async () => ({ error: null }),
      }),
      storage: {
        from: () => ({
          createSignedUrl: async () => ({ data: { signedUrl: 'https://cdn.invalid/pic.png' }, error: null }),
        }),
      },
    });

    // Seed stored session key so AuthProvider bootstraps on mount
    localStorage.setItem('sb-test-auth-token', JSON.stringify({ access_token: 'tok' }));

    render(
      <MemoryRouter>
        <AuthProvider>
          <AuthProbe />
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByTestId('uid').textContent).toBe('user-one');
    });

    await act(async () => {
      authCb('PASSWORD_RECOVERY', { user: u2, access_token: 'tok-2222222222222222' });
    });
    await waitFor(() => {
      expect(screen.getByTestId('uid').textContent).toBe('user-two');
      expect(screen.getByTestId('cb').textContent).toBe('/reset-password');
    });

    await act(async () => {
      authCb('TOKEN_REFRESHED', null);
    });
    await waitFor(() => {
      expect(screen.getByTestId('status').textContent).toBe('session_expired');
    });
  });

  it('covers authService signup, OTP, password reset, signOut, and callback URL handling', async () => {
    enableMockAuthSession();
    vi.stubEnv('VITE_AUTH_SIGNUP_ENABLED', 'true');
    vi.stubEnv('VITE_PRIVACY_CONTACT', 'privacy@algolens.app');

    const authApi = {
      signUp: vi.fn(async () => ({ data: { user: { id: 'u1' } }, error: null })),
      signInWithOtp: vi.fn(async () => ({ data: {}, error: null })),
      signInWithPassword: vi.fn(async () => ({ data: { session: { user: { id: 'u1' } } }, error: null })),
      verifyOtp: vi.fn(async () => ({ data: { session: { user: { id: 'u1' } } }, error: null })),
      resend: vi.fn(async () => ({ data: {}, error: null })),
      resetPasswordForEmail: vi.fn(async () => ({ data: {}, error: null })),
      signOut: vi.fn(async () => ({ error: null })),
      exchangeCodeForSession: vi.fn(async () => ({ data: { session: { user: { id: 'u1' } } }, error: null })),
      setSession: vi.fn(async () => ({ data: { session: { user: { id: 'u1' } } }, error: null })),
    };
    setSupabaseClientForTests({ auth: authApi });

    await signUpWithEmailPassword({
      email: 'new@algolens.app',
      password: 'Password123!',
      displayName: 'New',
      eligibilityConfirmed: true,
      termsAccepted: true,
      privacyAcknowledged: true,
    });
    await signUpWithEmailOtp({
      email: 'new@algolens.app',
      displayName: 'New',
      eligibilityConfirmed: true,
      termsAccepted: true,
      privacyAcknowledged: true,
    });
    await signInWithEmailPassword({ email: 'new@algolens.app', password: 'Password123!', staySignedIn: true });
    await verifyOtpCode({ contact: 'new@algolens.app', token: '123456', type: 'signup' });
    await resendVerificationCode({ contact: 'new@algolens.app', type: 'signup' });
    await requestPasswordResetEmail({ email: 'new@algolens.app' });
    await signOutUser({ scope: 'global' });

    window.history.replaceState({}, '', '/?error=access_denied&error_description=Link+expired#/auth/callback');
    const errCb = await processAuthCallback();
    expect(errCb.error).toMatch(/expired/i);

    window.history.replaceState({}, '', '/#access_token=at&refresh_token=rt&type=recovery');
    const hashCb = await processAuthCallback();
    expect(hashCb.handled).toBe(true);
    expect(hashCb.nextRoute).toBe('/reset-password');
    window.history.replaceState({}, '', '/');
  });
});
