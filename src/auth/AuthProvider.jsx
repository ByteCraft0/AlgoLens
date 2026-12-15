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
  const activeSyncRef = useRef(null);
  const activeUserIdRef = useRef(null);
  const hydratedSessionKeyRef = useRef(null);
  const listenerBoundRef = useRef(false);
  const authSubscriptionRef = useRef(null);
  const mountedRef = useRef(true);
  const lifecycleRef = useRef(0);
  const authGenerationRef = useRef(0);
  const profileRequestRef = useRef(0);

  const cancelPendingAccountWork = useCallback(() => {
    authGenerationRef.current += 1;
    profileRequestRef.current += 1;
    if (activeRequestAbortRef.current) {
      activeRequestAbortRef.current.abort();
      activeRequestAbortRef.current = null;
    }
    activeSyncRef.current = null;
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
      setLastSyncedAt(null);
      import('../services/profileService.js')
        .then((m) => m.clearProfileCaches())
        .catch(() => {});
      import('../services/cloudSyncService.js')
        .then((m) => m.cancelPendingPreferenceSync(clearCacheForUserId || undefined))
        .catch(() => {});
    },
    [cancelPendingAccountWork]
  );

  const triggerSync = useCallback(async () => {
    const uid = activeUserIdRef.current;
    const controller = activeRequestAbortRef.current;

    if (!uid) return { status: 'local_only' };
    if (!controller || controller.signal.aborted) {
      return { status: 'cancelled' };
    }

    const isCurrent = () =>
      activeUserIdRef.current === uid &&
      activeRequestAbortRef.current === controller &&
      !controller.signal.aborted;

    const existing = activeSyncRef.current;
    if (existing?.controller === controller) {
      return existing.promise;
    }

    const operation = { controller, promise: null };

    operation.promise = Promise.resolve().then(async () => {
      try {
        if (!isCurrent()) return { status: 'cancelled' };

        const syncMod = await import('../services/cloudSyncService.js');

        if (!isCurrent()) return { status: 'cancelled' };

        const consent = syncMod.getSyncConsentState(uid);

        if (
          consent === 'disabled' ||
          (consent === 'pending' && hasGuestLearningData())
        ) {
          setSyncStatus('local_only');
          setSyncError(null);
          return { status: 'local_only' };
        }

        setSyncStatus('syncing');
        setSyncError(null);

        const result = await syncMod.synchronizeAccountData(uid, {
          signal: controller.signal,
        });

        if (!isCurrent()) return { status: 'cancelled' };

        if (result.status !== 'cancelled') {
          setSyncStatus(result.status);
          setSyncError(result.error || null);

          if (result.lastSyncedAt) {
            setLastSyncedAt(result.lastSyncedAt);
          }
        }

        return result;
      } catch {
        if (!isCurrent()) return { status: 'cancelled' };

        const result = {
          status: 'error',
          error: 'Cloud synchronization could not be completed.',
        };

        setSyncStatus(result.status);
        setSyncError(result.error);

        return result;
      } finally {
        if (activeSyncRef.current === operation) {
          activeSyncRef.current = null;
        }
      }
    });

    activeSyncRef.current = operation;
    return operation.promise;
  }, []);

  const hydrateAuthenticatedUser = useCallback(
    async (nextSession) => {
      if (!mountedRef.current) return;

      const nextUser = nextSession?.user || null;
      if (!nextUser) {
        const prevId = activeUserIdRef.current;
        const lifetime = lifecycleRef.current;

        await clearAccountRuntimeState({
          clearCacheForUserId: prevId,
        });

        if (
          mountedRef.current &&
          lifecycleRef.current === lifetime &&
          activeUserIdRef.current === null
        ) {
          setAuthStatus('unauthenticated');
        }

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
        setProfile(null);
        setAvatarUrl(null);
        setMigrationPromptNeeded(false);
        setSyncStatus('local_only');
        setSyncError(null);
        setLastSyncedAt(null);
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

        if (
          controller.signal.aborted ||
          activeRequestAbortRef.current !== controller ||
          activeUserIdRef.current !== nextUser.id
        ) return;

        await triggerSync();
      } catch (err) {
        if (controller.signal.aborted) return;
        setSyncStatus('error');
        setSyncError(err?.message || 'Unable to load account details.');
      }
    },
    [cancelPendingAccountWork, clearAccountRuntimeState, triggerSync]
  );

  const ensureClientAndListener = useCallback(async () => {
    if (!configured || !mountedRef.current) return null;

    const lifetime = lifecycleRef.current;
    const client = await getSupabaseClient();

    if (
      !client ||
      !mountedRef.current ||
      lifecycleRef.current !== lifetime
    ) {
      return null;
    }

    if (!listenerBoundRef.current) {
      listenerBoundRef.current = true;
      const { data } = client.auth.onAuthStateChange((event, nextSession) => {
        if (
          !mountedRef.current ||
          lifecycleRef.current !== lifetime
        ) {
          return;
        }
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

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
      lifecycleRef.current += 1;

      cancelPendingAccountWork();

      authSubscriptionRef.current?.unsubscribe?.();

      authSubscriptionRef.current = null;
      listenerBoundRef.current = false;
      hydratedSessionKeyRef.current = null;
    };
  }, [cancelPendingAccountWork]);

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

    const lifetime = lifecycleRef.current;
    const generation = authGenerationRef.current;

    const ownsBootstrap = () =>
      !cancelled &&
      mountedRef.current &&
      lifecycleRef.current === lifetime &&
      authGenerationRef.current === generation;

    (async () => {
      try {
        const client = await ensureClientAndListener();
        if (!ownsBootstrap() || !client) {
          if (ownsBootstrap()) setAuthStatus('unavailable');
          return;
        }

        if (hasCallback) {
          const { processAuthCallback } = await import('./authService.js');

          if (!ownsBootstrap()) return;

          const res = await processAuthCallback();

          if (!ownsBootstrap()) return;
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

        if (!ownsBootstrap()) return;

        const { data, error } = await client.auth.getSession();

        if (!ownsBootstrap()) return;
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
        if (ownsBootstrap()) {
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
    if (typeof window === 'undefined') return undefined;
    const handleOffline = () => {
      if (activeUserIdRef.current) {
        setSyncStatus('offline');
      }
    };
    const handleOnline = () => {
      void triggerSync();
    };
    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);
    return () => {
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
    };
  }, [triggerSync]);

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
          const lifetime = lifecycleRef.current;

          await clearAccountRuntimeState({
            clearCacheForUserId: prevId,
          });

          if (
            mountedRef.current &&
            lifecycleRef.current === lifetime &&
            activeUserIdRef.current === null
          ) {
            setAuthStatus('unauthenticated');
          }

          return;
        }
        if (e.newValue && configured) {
          const lifetime = lifecycleRef.current;
          const generation = authGenerationRef.current;

          const isCurrent = () =>
            mountedRef.current &&
            lifecycleRef.current === lifetime &&
            authGenerationRef.current === generation;

          try {
            const client = await ensureClientAndListener();

            if (!isCurrent() || !client) return;

            const { data } =
              (await client.auth?.getSession?.()) || {};

            if (!isCurrent()) return;

            if (
              data?.session?.user &&
              data.session.user.id !== activeUserIdRef.current
            ) {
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
    const uid = user?.id;
    const controller = activeRequestAbortRef.current;

    if (
      !mountedRef.current ||
      !uid ||
      activeUserIdRef.current !== uid ||
      !controller ||
      controller.signal.aborted
    ) {
      return null;
    }

    const sessionKey = hydratedSessionKeyRef.current;
    const request = ++profileRequestRef.current;
    const lifetime = lifecycleRef.current;

    const isCurrent = () =>
      mountedRef.current &&
      lifecycleRef.current === lifetime &&
      profileRequestRef.current === request &&
      activeRequestAbortRef.current === controller &&
      !controller.signal.aborted &&
      activeUserIdRef.current === uid &&
      hydratedSessionKeyRef.current === sessionKey;

    const profileMod = await import('../services/profileService.js');
    if (!isCurrent()) return null;

    const loaded = await profileMod.fetchOrCreateProfile(user, {
      signal: controller.signal,
    });
    if (!isCurrent()) return null;

    setProfile(loaded);
    if (loaded?.avatar_path) {
      const url = await profileMod.getAvatarSignedUrl(loaded.avatar_path, uid);
      if (!isCurrent()) return null;
      setAvatarUrl(url);
    } else {
      setAvatarUrl(null);
    }
    return loaded;
  }, [user]);


  const resolveGuestMigration = useCallback(
    async (choice) => {
      const uid = activeUserIdRef.current;
      const controller = activeRequestAbortRef.current;

      if (!uid || !controller || controller.signal.aborted) return;

      const syncMod = await import('../services/cloudSyncService.js');

      if (
        controller.signal.aborted ||
        activeRequestAbortRef.current !== controller ||
        activeUserIdRef.current !== uid
      ) return;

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
      const previousSessionKey = hydratedSessionKeyRef.current;

      const stillSigningOutCurrentSession = () =>
        activeUserIdRef.current === prevId &&
        hydratedSessionKeyRef.current === previousSessionKey &&
        activeRequestAbortRef.current === null;

      if (scope !== 'others') {
        cancelPendingAccountWork();
      }

      if (scope !== 'others' && prevId) {
        try {
          const syncMod = await import('../services/cloudSyncService.js');
          if (stillSigningOutCurrentSession()) {
            await syncMod.flushPendingPreferenceSync(prevId);
          }
        } catch {
          // Non-fatal: still proceed with sign-out
        }
      }
      const { signOutUser } = await import('./authService.js');

      if (scope !== 'others' && !stillSigningOutCurrentSession()) {
        return { cancelled: true };
      }

      const result = await signOutUser({ scope });

      if (scope !== 'others' && stillSigningOutCurrentSession()) {
        await clearAccountRuntimeState({ clearCacheForUserId: prevId });
        setAuthStatus('unauthenticated');
      }
      return result;
    },
    [clearAccountRuntimeState, cancelPendingAccountWork]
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
