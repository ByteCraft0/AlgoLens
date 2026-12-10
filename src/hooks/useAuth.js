import { useContext } from 'react';
import { AuthContext } from '../auth/AuthProvider.jsx';

const GUEST_FALLBACK = {
  configured: false,
  methodConfig: { configured: false, emailEnabled: false, signupEnabled: false },
  authStatus: 'guest',
  isAuthenticated: false,
  isInitializing: false,
  session: null,
  user: null,
  profile: null,
  displayName: '',
  avatarUrl: null,
  authError: null,
  callbackOutcome: null,
  clearCallbackOutcome: () => {},
  persistenceMode: 'session',
  staySignedIn: false,
  updateStaySignedIn: () => 'session',
  ensureClientAndListener: async () => null,
  hydrateAuthenticatedUser: async () => {},
  refreshProfile: async () => null,
  setProfile: () => {},
  setAvatarUrl: () => {},
  syncStatus: 'local_only',
  syncError: null,
  lastSyncedAt: null,
  migrationPromptNeeded: false,
  resolveGuestMigration: async () => {},
  triggerSync: async () => ({ status: 'local_only' }),
  signOut: async () => ({ error: null }),
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}

/**
 * Safe variant for shared components that may render in isolated unit tests without AuthProvider.
 */
export function useOptionalAuth() {
  return useContext(AuthContext) || GUEST_FALLBACK;
}
