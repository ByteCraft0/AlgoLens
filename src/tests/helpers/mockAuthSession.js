import { vi } from 'vitest';
import { setSupabaseClientForTests } from '../../auth/supabaseClient.js';

export function createMockAuthSession(overrides = {}) {
  const userId = overrides.userId || 'test-user-1';
  const email = overrides.email || 'learner@example.com';
  const displayName = overrides.displayName || 'Test Learner';

  return {
    access_token: 'mock-access-token-1234567890abcdef',
    refresh_token: 'mock-refresh-token',
    expires_at: Math.floor(Date.now() / 1000) + 3600,
    user: {
      id: userId,
      email,
      email_confirmed_at: '2026-12-09T00:00:00Z',
      user_metadata: { display_name: displayName },
    },
  };
}

function createBaseMockClient({ getSession, signInWithPassword, signInWithOtp, verifyOtp, signOut } = {}) {
  return {
    auth: {
      getSession: getSession || (async () => ({ data: { session: null }, error: null })),
      onAuthStateChange: () => ({
        data: { subscription: { unsubscribe: () => {} } },
      }),
      signInWithPassword:
        signInWithPassword || (async () => ({ data: { user: null, session: null }, error: null })),
      signInWithOtp: signInWithOtp || (async () => ({ data: {}, error: null })),
      verifyOtp: verifyOtp || (async () => ({ data: { user: null, session: null }, error: null })),
      signOut: signOut || (async () => ({ error: null })),
    },
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({ data: null, error: null }),
          order: () => ({ limit: async () => ({ data: [], error: null }) }),
        }),
      }),
      upsert: async () => ({ error: null }),
    }),
    storage: {
      from: () => ({
        createSignedUrl: async () => ({ data: null, error: null }),
      }),
    },
  };
}

export function enableMockAuthSession(overrides = {}) {
  vi.stubEnv('VITE_SUPABASE_URL', 'https://testproject.supabase.co');
  vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_test_key');
  vi.stubEnv('VITE_AUTH_EMAIL_ENABLED', 'true');
  vi.stubEnv('VITE_PRIVACY_CONTACT', 'contact@fixture.test');
    vi.stubEnv('VITE_AUTH_SIGNUP_ENABLED', overrides.signupEnabled ? 'true' : 'false');

  const session = createMockAuthSession(overrides);
  localStorage.setItem('algolens-sb-testproject-auth-token', JSON.stringify(session));

  const mockClient = createBaseMockClient({
    getSession: async () => ({ data: { session }, error: null }),
  });

  setSupabaseClientForTests(mockClient);
  return { session, mockClient };
}

export function enableMockUnauthenticatedAuth(options = {}) {
  localStorage.clear();
  sessionStorage.clear();
  vi.stubEnv('VITE_SUPABASE_URL', 'https://testproject.supabase.co');
  vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_test_key');
  vi.stubEnv('VITE_AUTH_EMAIL_ENABLED', options.emailEnabled === false ? 'false' : 'true');
  vi.stubEnv('VITE_PRIVACY_CONTACT', 'contact@fixture.test');
    vi.stubEnv('VITE_AUTH_SIGNUP_ENABLED', options.signupEnabled ? 'true' : 'false');

  const mockClient = createBaseMockClient(options.authOverrides);
  setSupabaseClientForTests(mockClient);
  return { mockClient };
}

export function enableMockUnconfiguredAuth() {
  setSupabaseClientForTests(null);
  localStorage.clear();
  sessionStorage.clear();
  vi.stubEnv('VITE_SUPABASE_URL', '');
  vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', '');
}

export function cleanupMockAuthSession() {
  setSupabaseClientForTests(null);
  vi.unstubAllEnvs();
  localStorage.clear();
  sessionStorage.clear();
}
