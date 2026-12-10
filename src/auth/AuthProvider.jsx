import { createContext, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  getAuthMethodConfig,
  isSupabaseConfigured,
  parseAuthCallbackFromUrl,
} from './authConfig.js';
import { getSupabaseClient } from './supabaseClient.js';
import {
  getPersistenceMode,
  hasStoredSupabaseSession,
  setPersistenceMode,
} from './sessionStorageAdapter.js';
import {
  clearAccountScopedStorage,
  hasGuestLearningData,
  setActiveAccountScope,
} from '../services/storageService.js';
import { sanitizeDisplayName } from './authValidation.js';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const configured = isSupabaseConfigured();
  const methodConfig = useMemo(() => getAuthMethodConfig(), []);

  // Start in 'initializing' only when configured and a stored session or callback exists;
  // when not configured, fail closed to 'unavailable' (never silent guest fallback).
  const [authStatus, setAuthStatus] = useState(() => {
    if (!configured) return 'unavailable';
    const hasCallback = parseAuthCallbackFromUrl().hasCallback;
    const hasSession = hasStoredSupabaseSession();
    return hasCallback || hasSession ? 'initializing' : 'unauthenticated';
  });

  const [session, setSession] = useState(null);
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [avatarUrl, setAvatarUrl] = useState(null);
  const [authError, setAuthError] = useState(() =>
    configured ? null : 'Authentication service is not configured for this build.'
  );
  const [initRetrySeq, setInitRetrySeq] = useState(0);
  const [callbackOutcome, setCallbackOutcome] = useState(null);
  const [persistenceMode, setPersistenceModeState] = useState(getPersistenceMode);

  const [syncStatus, setSyncStatus] = useState('local_only');
  const [syncError, setSyncError] = useState(null);
  const [lastSyncedAt, setLastSyncedAt] = useState(null);
  const [migrationPromptNeeded, setMigrationPromptNeeded] = useState(false);

  const activeRequestAbortRef = useRef(null);
  const activeUserIdRef = useRef(null);
  const hydratedSessionKeyRef = useRef(null);
  const listenerBoundRef = useRef(false);
  const authSubscriptionRef = useRef(null);

  const cancelPendingAccountWork = useCallback(() => {
    if (activeRequestAbortRef.current) {
      activeRequestAbortRef.current.abort();
      activeRequestAbortRef.current = null;
    }
  }, []);

  const clearAccountRuntimeState = useCallback(
    async ({ clearCacheForUserId = null } = {}) => {
      cancelPendingAccountWork();
      if (clearCacheForUserId) {
        clearAccountScopedStorage(clearCacheForUserId);
      }
      activeUserIdRef.current = null;
      hydratedSessionKeyRef.current = null;
      setActiveAccountScope(null);
      setSession(null);
      setUser(null);
      setProfile(null);
      setAvatarUrl(null);
      setMigrationPromptNeeded(false);
      setSyncStatus('local_only');
      setSyncError(null);
      import('../services/profileService.js')
        .then((m) => m.clearProfileCaches())
        .catch(() => {});
      import('../services/cloudSyncService.js')
        .then((m) => m.cancelPendingPreferenceSync(clearCacheForUserId || undefined))
        .catch(() => {});
    },
    [cancelPendingAccountWork]
  );

  const hydrateAuthenticatedUser = useCallback(
    async (nextSession) => {
      const nextUser = nextSession?.user || null;
      if (!nextUser) {
        const prevId = activeUserIdRef.current;
        await clearAccountRuntimeState({ clearCacheForUserId: prevId });
        setAuthStatus('guest');
        return;
      }

      const sessionKey = `${nextUser.id}:${nextSession?.access_token ? nextSession.access_token.slice(-16) : 'session'}`;
      if (hydratedSessionKeyRef.current === sessionKey && activeUserIdRef.current === nextUser.id) {
        return;
      }
      hydratedSessionKeyRef.current = sessionKey;

      cancelPendingAccountWork();
      const controller = new AbortController();
      activeRequestAbortRef.current = controller;

      const prevUserId = activeUserIdRef.current;
      if (prevUserId && prevUserId !== nextUser.id) {
        clearAccountScopedStorage(prevUserId);
      }

      activeUserIdRef.current = nextUser.id;
      setActiveAccountScope(nextUser.id);
      setSession(nextSession);
      setUser(nextUser);
      setAuthStatus('authenticated');
      setAuthError(null);

      try {
        const [profileMod, syncMod] = await Promise.all([
          import('../services/profileService.js'),
          import('../services/cloudSyncService.js'),
        ]);
        if (controller.signal.aborted || activeUserIdRef.current !== nextUser.id) return;

        if (prevUserId && prevUserId !== nextUser.id) {
          profileMod.clearProfileCaches();
        }

        const consent = syncMod.getSyncConsentState(nextUser.id);
        const guestHasData = hasGuestLearningData();
        setMigrationPromptNeeded(consent === 'pending' && guestHasData);

        const loadedProfile = await profileMod.fetchOrCreateProfile(nextUser, {
          signal: controller.signal,
        });
        if (controller.signal.aborted || activeUserIdRef.current !== nextUser.id) return;

        setProfile(loadedProfile);

        if (loadedProfile?.avatar_path) {
          const url = await profileMod.getAvatarSignedUrl(loadedProfile.avatar_path, nextUser.id);
          if (!controller.signal.aborted && activeUserIdRef.current === nextUser.id) {
            setAvatarUrl(url);
          }
        } else {
          setAvatarUrl(null);
        }

        if (consent !== 'disabled' && !(consent === 'pending' && guestHasData)) {
          setSyncStatus('syncing');
          const syncRes = await syncMod.synchronizeAccountData(nextUser.id, {
            signal: controller.signal,
          });
          if (controller.signal.aborted || activeUserIdRef.current !== nextUser.id) return;
          if (syncRes.status !== 'cancelled') {
            setSyncStatus(syncRes.status);
            setSyncError(syncRes.error || null);
            if (syncRes.lastSyncedAt) setLastSyncedAt(syncRes.lastSyncedAt);
          }
        } else if (consent === 'disabled') {
          setSyncStatus('local_only');
        }
      } catch (err) {
        if (controller.signal.aborted) return;
        setSyncStatus('error');
        setSyncError(err?.message || 'Unable to load account details.');
      }
    },
    [cancelPendingAccountWork, clearAccountRuntimeState]
  );

  const ensureClientAndListener = useCallback(async () => {
    if (!configured) return null;
    const client = await getSupabaseClient();
    if (!client) return null;

    if (!listenerBoundRef.current) {
      listenerBoundRef.current = true;
      const { data } = client.auth.onAuthStateChange((event, nextSession) => {
        if (event === 'SIGNED_OUT') {
          const prevId = activeUserIdRef.current;
          clearAccountRuntimeState({ clearCacheForUserId: prevId });
          setAuthStatus('unauthenticated');
          return;
        }
        if (event === 'PASSWORD_RECOVERY') {
          setCallbackOutcome({ type: 'recovery', nextRoute: '/reset-password' });
        }
        if (event === 'TOKEN_REFRESHED' && !nextSession) {
          const prevId = activeUserIdRef.current;
          clearAccountRuntimeState({ clearCacheForUserId: prevId });
          setAuthStatus('session_expired');
          return;
        }
        if (nextSession?.user) {
          hydrateAuthenticatedUser(nextSession);
        } else if (event === 'INITIAL_SESSION' && !nextSession) {
          setAuthStatus('unauthenticated');
        }
      });
      authSubscriptionRef.current = data?.subscription || null;
    }

    return client;
  }, [configured, clearAccountRuntimeState, hydrateAuthenticatedUser]);

  // Bootstrap existing session or URL callback on mount
  useEffect(() => {
    if (!configured) {
      setAuthStatus('unavailable');
      setAuthError('Authentication service is not configured for this build.');
      return undefined;
    }

    const hasCallback = parseAuthCallbackFromUrl().hasCallback;
    const hasSession = hasStoredSupabaseSession();
    if (!hasCallback && !hasSession && initRetrySeq === 0) {
      return undefined;
    }

    let cancelled = false;
    (async () => {
      try {
        const client = await ensureClientAndListener();
        if (cancelled || !client) {
          if (!cancelled) setAuthStatus('unavailable');
          return;
        }

        if (hasCallback) {
          const { processAuthCallback } = await import('./authService.js');
          const res = await processAuthCallback();
          if (cancelled) return;
          if (res.error) {
            setAuthError(res.error);
            setAuthStatus('unauthenticated');
            return;
          }
          if (res.handled) {
            setCallbackOutcome({ type: res.type, nextRoute: res.nextRoute });
            if (res.session) {
              await hydrateAuthenticatedUser(res.session);
              return;
            }
          }
        }

        const { data, error } = await client.auth.getSession();
        if (cancelled) return;
        if (error) {
          setAuthError('Your previous session could not be restored.');
          setAuthStatus('session_expired');
          return;
        }
        if (data?.session) {
          await hydrateAuthenticatedUser(data.session);
        } else {
          setAuthStatus('unauthenticated');
        }
      } catch {
        if (!cancelled) {
          setAuthError('Unable to reach the authentication service.');
          setAuthStatus('unavailable');
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [configured, ensureClientAndListener, hydrateAuthenticatedUser, initRetrySeq]);

  useEffect(() => {
    return () => {
      cancelPendingAccountWork();
      if (authSubscriptionRef.current?.unsubscribe) {
        authSubscriptionRef.current.unsubscribe();
      }
      authSubscriptionRef.current = null;
      listenerBoundRef.current = false;
    };
  }, [cancelPendingAccountWork]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const handleOffline = () => {
      if (activeUserIdRef.current) {
        setSyncStatus('offline');
      }
    };
    const handleOnline = async () => {
      const uid = activeUserIdRef.current;
      if (!uid) return;
      const syncMod = await import('../services/cloudSyncService.js');
      if (syncMod.getSyncConsentState(uid) === 'disabled') return;
      setSyncStatus('syncing');
      const res = await syncMod.synchronizeAccountData(uid);
      if (activeUserIdRef.current === uid && res.status !== 'cancelled') {
        setSyncStatus(res.status);
        setSyncError(res.error || null);
        if (res.lastSyncedAt) setLastSyncedAt(res.lastSyncedAt);
      }
    };
    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);
    return () => {
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const handleStorageChange = async (e) => {
      if (e.storageArea !== window.localStorage) return;
      if (e.key === 'algolens_auth_persistence_v1') {
        setPersistenceModeState(getPersistenceMode());
        return;
      }
      if (e.key && e.key.startsWith('algolens-sb-') && e.key.endsWith('-auth-token')) {
        if (!e.newValue && activeUserIdRef.current && getPersistenceMode() === 'local') {
          const prevId = activeUserIdRef.current;
          await clearAccountRuntimeState({ clearCacheForUserId: prevId });
          setAuthStatus('guest');
          return;
        }
        if (e.newValue && configured) {
          try {
            const client = await ensureClientAndListener();
            const { data } = (await client?.auth?.getSession?.()) || {};
            if (data?.session?.user && data.session.user.id !== activeUserIdRef.current) {
              await hydrateAuthenticatedUser(data.session);
            }
          } catch {
            // Ignore cross-tab refresh failures
          }
        }
      }
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [clearAccountRuntimeState, configured, ensureClientAndListener, hydrateAuthenticatedUser]);

  const updateStaySignedIn = useCallback((stay) => {
    const mode = setPersistenceMode(stay ? 'local' : 'session', {
      migrateExisting: Boolean(activeUserIdRef.current),
    });
    setPersistenceModeState(mode);
    return mode;
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!user?.id) return null;
    const profileMod = await import('../services/profileService.js');
    const loaded = await profileMod.fetchOrCreateProfile(user);
    setProfile(loaded);
    if (loaded?.avatar_path) {
      const url = await profileMod.getAvatarSignedUrl(loaded.avatar_path, user.id);
      setAvatarUrl(url);
    } else {
      setAvatarUrl(null);
    }
    return loaded;
  }, [user]);

  const triggerSync = useCallback(async () => {
    const uid = activeUserIdRef.current;
    if (!uid) return { status: 'local_only' };
    setSyncStatus('syncing');
    const syncMod = await import('../services/cloudSyncService.js');
    const res = await syncMod.synchronizeAccountData(uid);
    if (activeUserIdRef.current === uid && res.status !== 'cancelled') {
      setSyncStatus(res.status);
      setSyncError(res.error || null);
      if (res.lastSyncedAt) setLastSyncedAt(res.lastSyncedAt);
    }
    return res;
  }, []);

  const resolveGuestMigration = useCallback(
    async (choice) => {
      const uid = activeUserIdRef.current;
      if (!uid) return;
      const syncMod = await import('../services/cloudSyncService.js');
      if (choice === 'merge') {
        syncMod.mergeGuestDataIntoAccount(uid);
      } else {
        syncMod.setSyncConsentState(uid, 'separate');
      }
      setMigrationPromptNeeded(false);
      await triggerSync();
    },
    [triggerSync]
  );

  const signOut = useCallback(
    async ({ scope = 'local' } = {}) => {
      const prevId = activeUserIdRef.current;
      if (scope !== 'others' && prevId) {
        try {
          const syncMod = await import('../services/cloudSyncService.js');
          await syncMod.flushPendingPreferenceSync(prevId);
        } catch {
          // Non-fatal: still proceed with sign-out
        }
      }
      const { signOutUser } = await import('./authService.js');
      const result = await signOutUser({ scope });
      if (scope !== 'others') {
        await clearAccountRuntimeState({ clearCacheForUserId: prevId });
        setAuthStatus('unauthenticated');
      }
      return result;
    },
    [clearAccountRuntimeState]
  );

  const displayName = useMemo(() => {
    const fromProfile = sanitizeDisplayName(profile?.display_name || '');
    if (fromProfile) return fromProfile;
    return sanitizeDisplayName(user?.user_metadata?.display_name || '');
  }, [profile?.display_name, user?.user_metadata?.display_name]);

  const retrySessionInit = useCallback(() => {
    setAuthError(configured ? null : 'Authentication service is not configured for this build.');
    if (!configured) {
      setAuthStatus('unavailable');
      return;
    }
    setAuthStatus('initializing');
    setInitRetrySeq((prev) => prev + 1);
  }, [configured]);

  const value = useMemo(
    () => ({
      configured,
      methodConfig,
      authStatus,
      isAuthenticated: Boolean(user && authStatus === 'authenticated'),
      isInitializing: authStatus === 'initializing',
      session,
      user,
      profile,
      displayName,
      avatarUrl,
      authError,
      retrySessionInit,
      callbackOutcome,
      clearCallbackOutcome: () => setCallbackOutcome(null),
      persistenceMode,
      staySignedIn: persistenceMode === 'local',
      updateStaySignedIn,
      ensureClientAndListener,
      hydrateAuthenticatedUser,
      refreshProfile,
      setProfile,
      setAvatarUrl,
      syncStatus,
      syncError,
      lastSyncedAt,
      migrationPromptNeeded,
      resolveGuestMigration,
      triggerSync,
      signOut,
    }),
    [
      configured,
      methodConfig,
      authStatus,
      session,
      user,
      profile,
      displayName,
      avatarUrl,
      authError,
      retrySessionInit,
      callbackOutcome,
      persistenceMode,
      updateStaySignedIn,
      ensureClientAndListener,
      hydrateAuthenticatedUser,
      refreshProfile,
      syncStatus,
      syncError,
      lastSyncedAt,
      migrationPromptNeeded,
      resolveGuestMigration,
      triggerSync,
      signOut,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
