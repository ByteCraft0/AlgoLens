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

export function enableMockAuthSession(overrides = {}) {
  vi.stubEnv('VITE_SUPABASE_URL', 'https://testproject.supabase.co');
  vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_test_key');

  const session = createMockAuthSession(overrides);
  localStorage.setItem('algolens-sb-testproject-auth-token', JSON.stringify(session));

  const mockClient = {
    auth: {
      getSession: async () => ({ data: { session }, error: null }),
      onAuthStateChange: () => ({
        data: { subscription: { unsubscribe: () => {} } },
      }),
      signOut: async () => ({ error: null }),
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

  setSupabaseClientForTests(mockClient);
  return { session, mockClient };
}

export function cleanupMockAuthSession() {
  setSupabaseClientForTests(null);
  vi.unstubAllEnvs();
  localStorage.clear();
  sessionStorage.clear();
}
