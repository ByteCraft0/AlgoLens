/**
 * AlgoLens Session Persistence Adapter
 * Implements the "Stay signed in" contract:
 * - Default ('session'): sessionStorage (favors shared-device privacy; cleared on browser exit).
 * - Enabled ('local'): localStorage (persisted across browser restarts until expiry or sign-out).
 *
 * Only stores Supabase session preference metadata ('session' | 'local') and delegates
 * token storage to the chosen browser storage scope. Never stores plaintext passwords or OTPs.
 */

const PERSISTENCE_PREF_KEY = 'algolens_auth_persistence_v1';

function getStorageSafe(kind) {
  try {
    if (typeof window === 'undefined') return null;
    const store = kind === 'local' ? window.localStorage : window.sessionStorage;
    // Probe access in case privacy mode throws on access
    const probeKey = '__algolens_probe__';
    store.setItem(probeKey, '1');
    store.removeItem(probeKey);
    return store;
  } catch {
    return null;
  }
}

export function getPersistenceMode() {
  const local = getStorageSafe('local');
  const session = getStorageSafe('session');
  // Session preference takes priority if user unchecked Stay Signed In for this browser session
  const sessionPref = session?.getItem(PERSISTENCE_PREF_KEY);
  if (sessionPref === 'session' || sessionPref === 'local') {
    return sessionPref;
  }
  const localPref = local?.getItem(PERSISTENCE_PREF_KEY);
  if (localPref === 'local') {
    return 'local';
  }
  return 'session';
}

export function setPersistenceMode(mode, { migrateExisting = false } = {}) {
  const normalized = mode === 'local' ? 'local' : 'session';
  const local = getStorageSafe('local');
  const session = getStorageSafe('session');

  if (normalized === 'local') {
    if (migrateExisting) {
      moveSupabaseKeysBetweenStorages(session, local);
    }
    local?.setItem(PERSISTENCE_PREF_KEY, 'local');
    session?.setItem(PERSISTENCE_PREF_KEY, 'local');
    // Remove any obsolete session-scoped Supabase auth entries when promoting to persistent
    clearSupabaseKeysFromStorage(session);
  } else {
    if (migrateExisting) {
      moveSupabaseKeysBetweenStorages(local, session);
    }
    session?.setItem(PERSISTENCE_PREF_KEY, 'session');
    local?.removeItem(PERSISTENCE_PREF_KEY);
    // Remove any obsolete persistent Supabase auth entries when switching to session-only
    clearSupabaseKeysFromStorage(local);
  }

  return normalized;
}

function moveSupabaseKeysBetweenStorages(fromStore, toStore) {
  if (!fromStore || !toStore || fromStore === toStore) return;
  try {
    for (let i = 0; i < fromStore.length; i += 1) {
      const k = fromStore.key(i);
      if (k && (k.startsWith('sb-') || k.startsWith('algolens-sb-'))) {
        const val = fromStore.getItem(k);
        if (val !== null) {
          toStore.setItem(k, val);
        }
      }
    }
  } catch {
    // Ignore storage enumeration errors
  }
}

function clearSupabaseKeysFromStorage(store) {
  if (!store) return;
  try {
    const keysToRemove = [];
    for (let i = 0; i < store.length; i += 1) {
      const k = store.key(i);
      if (k && (k.startsWith('sb-') || k.startsWith('algolens-sb-'))) {
        keysToRemove.push(k);
      }
    }
    keysToRemove.forEach((k) => store.removeItem(k));
  } catch {
    // Ignore storage enumeration errors
  }
}

export function clearAllAuthStorage() {
  clearSupabaseKeysFromStorage(getStorageSafe('local'));
  clearSupabaseKeysFromStorage(getStorageSafe('session'));
}

export function hasStoredSupabaseSession() {
  const stores = [getStorageSafe('session'), getStorageSafe('local')].filter(Boolean);
  for (const store of stores) {
    try {
      for (let i = 0; i < store.length; i += 1) {
        const key = store.key(i);
        if (key && key.startsWith('algolens-sb-') && key.endsWith('-auth-token')) {
          const val = store.getItem(key);
          if (val && val.length > 2) return true;
        }
      }
    } catch {
      // Ignore
    }
  }
  return false;
}

/**
 * Custom storage adapter passed to Supabase createClient({ auth: { storage } }).
 */
export const supabaseSessionStorageAdapter = {
  getItem(key) {
    const mode = getPersistenceMode();
    const primary = getStorageSafe(mode);
    const val = primary?.getItem(key);
    if (val !== null && val !== undefined) return val;

    // Fallback read if an existing session was stored in the alternate scope
    // (e.g. callback return before persistence choice was re-applied)
    const fallbackKind = mode === 'local' ? 'session' : 'local';
    const fallback = getStorageSafe(fallbackKind);
    return fallback?.getItem(key) ?? null;
  },

  setItem(key, value) {
    const mode = getPersistenceMode();
    const target = getStorageSafe(mode);
    const other = getStorageSafe(mode === 'local' ? 'session' : 'local');
    target?.setItem(key, value);
    // Prevent duplicate token copies across storage scopes
    other?.removeItem(key);
  },

  removeItem(key) {
    getStorageSafe('local')?.removeItem(key);
    getStorageSafe('session')?.removeItem(key);
  },
};
