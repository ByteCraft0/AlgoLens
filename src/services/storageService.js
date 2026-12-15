/**
 * AlgoLens Storage Service
 * Provides robust, versioned local storage management with automated corruption recovery.
 */

const STORAGE_KEYS = {
  SETTINGS: 'algolens_settings_v1',
  PROGRESS: 'algolens_progress_v1',
  ACTIVITY: 'algolens_activity_v1',
  RECENT_WORKSPACES: 'algolens_recent_workspaces_v1',
  DAILY_ACTIVITY: 'algolens_daily_activity_v1',
  SAVED_ALGORITHMS: 'algolens_saved_algorithms_v1',
  SIDEBAR_COLLAPSED: 'algolens_sidebar_collapsed_v1',
  INSPECTOR_PREFS: 'algolens_inspector_prefs_v1',
};

let activeAccountScopeId = null;

function scopedKey(baseKey, accountId = activeAccountScopeId) {
  if (!accountId) return baseKey;
  return `${baseKey}::acct:${accountId}`;
}

function emitStorageUpdated(area) {
  if (typeof window === 'undefined' || typeof window.dispatchEvent !== 'function') return;
  try {
    window.dispatchEvent(new CustomEvent('algolens:storage-updated', { detail: { area } }));
  } catch {
    // Ignore in restricted environments
  }
}

export function setActiveAccountScope(userId) {
  activeAccountScopeId = userId ? String(userId) : null;
  emitStorageUpdated('scope');
  return activeAccountScopeId;
}

export function getActiveAccountScope() {
  return activeAccountScopeId;
}

export function getAccountScopedStorageKey(baseKey) {
  return scopedKey(baseKey);
}

export function clearAccountScopedStorage(userId) {
  if (!userId || typeof window === 'undefined') return;
  const suffix = `::acct:${userId}`;
  try {
    if (!window.localStorage) return;
    const keysToRemove = [];
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const k = window.localStorage.key(i);
      if (k && (k.endsWith(suffix) || k.startsWith(`algolens_account_${userId}_`))) {
        keysToRemove.push(k);
      }
    }
    keysToRemove.forEach((k) => {
      window.localStorage.removeItem(k);
      storageReadCache.delete(k);
    });
  } catch {
    // Ignore storage enumeration errors
  }
}

const DEFAULT_SETTINGS = {
  version: 1,
  theme: 'dark', // 'dark' | 'light' | 'system'
  playbackSpeed: 1, // 0.25, 0.5, 1, 1.5, 2, 4
  reducedMotion: false,
  motionIntensity: 'standard', // 'reduced' | 'standard' | 'expressive'
  codeFontSize: 14,
  preferredLanguage: 'javascript', // 'javascript' | 'python' | 'cpp' | 'c' | 'java'
  executionMode: 'auto', // 'auto' | 'javascript' | 'wasm'
  showLabels: true,
  showIndices: true,
  // P07.12 / P07.12.1 Experience & Personalization Preferences
  routeTransitionsEnabled: true,
  routeTransitionStyle: 'fade-slide', // 'fade' | 'fade-slide' | 'soft-reveal'
  routeTransitionSpeed: 'balanced', // 'fast' | 'balanced' | 'cinematic'

  companionEnabled: false,
  companionType: 'cat', // 'dog' | 'cat' | 'elephant' | 'tiger' | 'owl' | 'panda' | 'fox' | 'rabbit'
  companionIntensity: 'normal', // 'off' | 'minimal' | 'normal' | 'expressive'
  companionPlacement: 'dashboard', // 'dashboard' | 'learning' | 'all'
  companionIdleEnabled: true,
  companionWalkingEnabled: true,
  companionSleepingEnabled: true,
  companionCursorTrackingEnabled: true,
  companionHoverReactionsEnabled: true,
  companionClickReactionsEnabled: true,
  companionNavigationReactionsEnabled: true,
  companionExecutionReactionsEnabled: true,
  companionAchievementReactionsEnabled: true,

  spidyEnabled: false,
  spidyEntranceEnabled: true,
  spidyExitEnabled: true,
  spidyClickSwingEnabled: true,
  spidyIdleEnabled: true,
  spidyExecutionWebEnabled: true,
  spidyIntensity: 'standard', // 'minimal' | 'standard' | 'expressive'
  spidySpeed: 'balanced', // 'fast' | 'balanced' | 'cinematic'

  successCelebrationEnabled: true,
  celebrationRunEnabled: true,
  celebrationTestsPassedEnabled: true,
  celebrationErrorRecoveryEnabled: true,
  celebrationCompanionReactionsEnabled: true,
  celebrationWebByteReactionsEnabled: true,
  celebrationSoundEnabled: false,
  celebrationIntensity: 'balanced', // 'minimal' | 'balanced' | 'expressive'
};

const DEFAULT_PROGRESS = {
  version: 1,
  lastUpdated: null,
  // Initial learning progress must be strictly 0 with no fabricated completion
  topics: {},
};

const DEFAULT_INSPECTOR_PREFS = {
  width: 380,
  collapsed: true,
};

// In-memory StrictMode double-effect guard (bounded to prevent unbounded growth)
const MAX_ACTIVITY_EVENT_KEYS = 64;
const recentActivityEventKeys = new Map();

// In-memory parsed JSON read cache keyed by localStorage key (validated against raw string)
const MAX_STORAGE_CACHE_ENTRIES = 32;
const storageReadCache = new Map();

function setReadCache(key, raw, parsed) {
  if (storageReadCache.has(key)) {
    storageReadCache.delete(key);
  } else if (storageReadCache.size >= MAX_STORAGE_CACHE_ENTRIES) {
    const oldest = storageReadCache.keys().next().value;
    storageReadCache.delete(oldest);
  }
  storageReadCache.set(key, { raw, parsed });
}

function copyCachedJson(raw, parsed) {
  // Never expose the cache's mutable object graph to callers.
  return typeof globalThis.structuredClone === 'function'
    ? globalThis.structuredClone(parsed)
    : JSON.parse(raw);
}

function resolveAreaFromStorageKey(key) {
  if (!key) return null;
  if (key.startsWith(STORAGE_KEYS.PROGRESS)) return 'progress';
  if (key.startsWith(STORAGE_KEYS.SAVED_ALGORITHMS)) return 'bookmarks';
  if (key.startsWith(STORAGE_KEYS.ACTIVITY) || key.startsWith(STORAGE_KEYS.DAILY_ACTIVITY)) {
    return 'activity';
  }
  if (key.startsWith(STORAGE_KEYS.SETTINGS)) return 'settings';
  return null;
}

if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
  window.addEventListener('storage', (e) => {
    if (!e || (window.localStorage && e.storageArea && e.storageArea !== window.localStorage)) {
      return;
    }
    if (!e.key) {
      storageReadCache.clear();
      emitStorageUpdated('scope');
      return;
    }
    storageReadCache.delete(e.key);
    const area = resolveAreaFromStorageKey(e.key);
    if (area) {
      emitStorageUpdated(area);
    }
  });
}

/**
 * Safely parse JSON from localStorage with fallback on corruption
 * @template T
 * @param {string} key
 * @param {T} fallback
 * @returns {T}
 */
export function safeGetItem(key, fallback) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return fallback;
    }
    const item = window.localStorage.getItem(key);
    if (!item) {
      storageReadCache.delete(key);
      return fallback;
    }

    const cached = storageReadCache.get(key);
    if (cached && cached.raw === item) {
      return copyCachedJson(cached.raw, cached.parsed);
    }

    const parsed = JSON.parse(item);
    if (!parsed || typeof parsed !== 'object') {
      console.warn(`[AlgoLens Storage] Corrupted data for key: ${key}. Reverting to fallback.`);
      storageReadCache.delete(key);
      return fallback;
    }
    setReadCache(key, item, parsed);
    return copyCachedJson(item, parsed);
  } catch (err) {
    console.warn(`[AlgoLens Storage] Parse error for key: ${key}. Recovered using fallback.`, err);
    storageReadCache.delete(key);
    return fallback;
  }
}

/**
 * Safely set JSON in localStorage
 * @param {string} key
 * @param {any} value
 * @returns {boolean}
 */
export function safeSetItem(key, value) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return false;
    }
    const serialized = JSON.stringify(value);
    if (typeof serialized !== 'string') return false;
    const parsed = JSON.parse(serialized);
    window.localStorage.setItem(key, serialized);
    if (parsed && typeof parsed === 'object') {
      setReadCache(key, serialized, parsed);
    } else {
      storageReadCache.delete(key);
    }
    return true;
  } catch (err) {
    console.error(`[AlgoLens Storage] Failed to write key: ${key}`, err);
    return false;
  }
}

/**
 * Retrieve user settings with schema validation
 * @returns {typeof DEFAULT_SETTINGS}
 */
export function getStoredSettings() {
  const data = safeGetItem(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS);
  const merged = {
    ...DEFAULT_SETTINGS,
    ...(typeof data === 'object' && data !== null ? data : {}),
  };
  // Backward-compatible synchronization between reducedMotion and motionIntensity
  if (merged.reducedMotion) {
    merged.motionIntensity = 'reduced';
  } else if (!['reduced', 'standard', 'expressive'].includes(merged.motionIntensity)) {
    merged.motionIntensity = 'standard';
  }
  return merged;
}

/**
 * Persist user settings
 * @param {Partial<typeof DEFAULT_SETTINGS>} settings
 * @returns {typeof DEFAULT_SETTINGS}
 */
export function saveStoredSettings(settings) {
  const current = getStoredSettings();
  const next = { ...current, ...settings, version: 1 };

  if (Object.prototype.hasOwnProperty.call(settings, 'motionIntensity') && !Object.prototype.hasOwnProperty.call(settings, 'reducedMotion')) {
    next.reducedMotion = settings.motionIntensity === 'reduced';
  } else if (Object.prototype.hasOwnProperty.call(settings, 'reducedMotion') && !Object.prototype.hasOwnProperty.call(settings, 'motionIntensity')) {
    next.motionIntensity = settings.reducedMotion
      ? 'reduced'
      : current.motionIntensity === 'reduced'
        ? 'standard'
        : current.motionIntensity || 'standard';
  }

  safeSetItem(STORAGE_KEYS.SETTINGS, next);
  return next;
}

/**
 * Reset settings to default
 * @returns {typeof DEFAULT_SETTINGS}
 */
export function resetStoredSettings() {
  safeSetItem(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS);
  return { ...DEFAULT_SETTINGS };
}

/**
 * Retrieve learning progress with version validation
 * @returns {typeof DEFAULT_PROGRESS}
 */
export function getStoredProgress(accountId = activeAccountScopeId) {
  const data = safeGetItem(scopedKey(STORAGE_KEYS.PROGRESS, accountId), { ...DEFAULT_PROGRESS, topics: {} });
  if (
    !data || data.version !== 1 || !data.topics ||
    typeof data.topics !== 'object' || Array.isArray(data.topics)
  ) {
    return { ...DEFAULT_PROGRESS, topics: {} };
  }
  return data;
}

/**
 * Save learning progress
 * @param {typeof DEFAULT_PROGRESS} progress
 */
export function saveStoredProgress(progress, accountId = activeAccountScopeId) {
  const sanitized = {
    version: 1,
    lastUpdated: new Date().toISOString(),
    resetAt: progress?.resetAt || null,
    topics: progress?.topics && typeof progress.topics === 'object' && !Array.isArray(progress.topics)
      ? progress.topics
      : {},
  };
  safeSetItem(scopedKey(STORAGE_KEYS.PROGRESS, accountId), sanitized);
  emitStorageUpdated('progress');
  return sanitized;
}

/**
 * Update topic status ('planned' | 'available' | 'in_progress' | 'completed')
 * @param {string} topicId
 * @param {'planned' | 'available' | 'in_progress' | 'completed'} status
 */
export function updateTopicProgress(topicId, status) {
  const current = getStoredProgress();
  const now = new Date().toISOString();
  const existing = current.topics?.[topicId];
  const updated = {
    ...current,
    lastUpdated: now,
    topics: {
      ...current.topics,
      [topicId]: {
        status,
        firstStudiedAt: existing?.firstStudiedAt || now,
        updatedAt: now,
        completedAt: status === 'completed' ? existing?.completedAt || now : null,
      },
    },
  };
  saveStoredProgress(updated);
  return updated;
}

/**
 * Reset learning progress completely
 */
export function resetStoredProgress(accountId = activeAccountScopeId) {
  const resetPayload = {
    ...DEFAULT_PROGRESS,
    topics: {},
    resetAt: new Date().toISOString(),
    lastUpdated: new Date().toISOString(),
  };
  safeSetItem(scopedKey(STORAGE_KEYS.PROGRESS, accountId), resetPayload);
  emitStorageUpdated('progress');
  return resetPayload;
}

/**
 * Retrieve recent activity log (real local activities only; deduplicated by algorithm id, max 10)
 * @returns {Array<{ id: string, title: string, category: string, timestamp: string, visitCount?: number, eventId?: string }>}
 */
export function getStoredActivity(accountId = activeAccountScopeId) {
  const data = safeGetItem(scopedKey(STORAGE_KEYS.ACTIVITY, accountId), []);
  return Array.isArray(data) ? data : [];
}

/**
 * Record a genuine user learning activity.
 * Deduplicates StrictMode double-invocations via synchronous tick/event key while
 * allowing genuine repeated visits across sessions and incrementing daily session counts.
 * @param {{ id: string, title: string, category: string, eventToken?: string }} item
 */
export function recordStoredActivity(item) {
  if (!item?.id) return getStoredActivity();

  const now = Date.now();
  const scopePrefix = activeAccountScopeId || 'guest';
  const dedupeKey = item.eventToken
    ? `${scopePrefix}:${item.id}:${item.eventToken}`
    : `${scopePrefix}:${item.id}`;
  const lastRecordedAt = recentActivityEventKeys.get(dedupeKey) || 0;
  // Guard StrictMode double-effect within the same micro-cycle (<250ms) without suppressing genuine revisits
  const isStrictModeBurst = now - lastRecordedAt < 250;
  if (recentActivityEventKeys.has(dedupeKey)) {
    recentActivityEventKeys.delete(dedupeKey);
  } else if (recentActivityEventKeys.size >= MAX_ACTIVITY_EVENT_KEYS) {
    const oldestKey = recentActivityEventKeys.keys().next().value;
    recentActivityEventKeys.delete(oldestKey);
  }
  recentActivityEventKeys.set(dedupeKey, now);

  const current = getStoredActivity();
  const existing = current.find((act) => act.id === item.id);
  const filtered = current.filter((act) => act.id !== item.id);
  const nextCount = isStrictModeBurst
    ? existing?.visitCount || 1
    : (existing?.visitCount || 0) + 1;
  const isoNow = new Date(now).toISOString();
  const eventId =
    existing && isStrictModeBurst && existing.eventId
      ? existing.eventId
      : `${item.id}:${isoNow}:${nextCount}`;

  const updated = [
    {
      id: item.id,
      title: item.title,
      category: item.category,
      visitCount: nextCount,
      timestamp: isoNow,
      eventId,
    },
    ...filtered,
  ].slice(0, 10);

  safeSetItem(scopedKey(STORAGE_KEYS.ACTIVITY), updated);
  if (!isStrictModeBurst) {
    recordDailyActivity(getLocalDateKey(), activeAccountScopeId, { emitEvent: false });
  }
  emitStorageUpdated('activity');
  return updated;
}

/**
 * Clear activity history
 */
export function clearStoredActivity(accountId = activeAccountScopeId) {
  recentActivityEventKeys.clear();
  safeSetItem(scopedKey(STORAGE_KEYS.ACTIVITY, accountId), []);
  safeSetItem(scopedKey(STORAGE_KEYS.DAILY_ACTIVITY, accountId), {});
  emitStorageUpdated('activity');
  return [];
}

/**
 * Get today's local YYYY-MM-DD key.
 */
export function getLocalDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Retrieve persisted daily session counts keyed by YYYY-MM-DD.
 * @returns {Record<string, number>}
 */
export function getDailyActivityMap(accountId = activeAccountScopeId) {
  const data = safeGetItem(scopedKey(STORAGE_KEYS.DAILY_ACTIVITY, accountId), {});
  if (!data || typeof data !== 'object' || Array.isArray(data)) return {};
  return data;
}

/**
 * Increment genuine learning interaction count for a given date (defaults to today).
 * @param {string} [dateKey]
 */
export function recordDailyActivity(
  dateKey = getLocalDateKey(),
  accountId = activeAccountScopeId,
  options = {}
) {
  const map = getDailyActivityMap(accountId);
  const next = {
    ...map,
    [dateKey]: (Number(map[dateKey]) || 0) + 1,
  };
  safeSetItem(scopedKey(STORAGE_KEYS.DAILY_ACTIVITY, accountId), next);
  if (options?.emitEvent !== false) {
    emitStorageUpdated('activity');
  }
  return next;
}

export function saveDailyActivityMap(map, accountId = activeAccountScopeId) {
  const sanitized = map && typeof map === 'object' && !Array.isArray(map) ? map : {};
  safeSetItem(scopedKey(STORAGE_KEYS.DAILY_ACTIVITY, accountId), sanitized);
  emitStorageUpdated('activity');
  return sanitized;
}

export function saveStoredActivityList(list, accountId = activeAccountScopeId) {
  const sanitized = Array.isArray(list) ? list.slice(0, 10) : [];
  safeSetItem(scopedKey(STORAGE_KEYS.ACTIVITY, accountId), sanitized);
  emitStorageUpdated('activity');
  return sanitized;
}

/**
 * Retrieve recently visited workspace routes.
 * @returns {Array<{ path: string, title: string, category: string, kind?: 'algorithm' | 'tool', visitedAt: string }>}
 */
export function getRecentWorkspaces(accountId = activeAccountScopeId) {
  const data = safeGetItem(scopedKey(STORAGE_KEYS.RECENT_WORKSPACES, accountId), []);
  return Array.isArray(data) ? data : [];
}

/**
 * Record a visited workspace route in localStorage (deduplicated, max 8).
 * Distinguishes individual algorithm workspaces from explorers/laboratories/tools.
 * @param {{ path: string, title: string, category: string, kind?: 'algorithm' | 'tool' }} entry
 */
export function recordRecentWorkspace(entry) {
  if (!entry?.path) return getRecentWorkspaces();
  const current = getRecentWorkspaces();
  const head = current[0];
  if (
    head &&
    head.path === entry.path &&
    head.title === (entry.title || entry.path) &&
    head.category === (entry.category || 'Workspace') &&
    head.kind === (entry.kind || 'algorithm') &&
    Date.now() - Date.parse(head.visitedAt || 0) < 2000
  ) {
    return current;
  }
  const filtered = current.filter((item) => item.path !== entry.path);
  const updated = [
    {
      path: entry.path,
      title: entry.title || entry.path,
      category: entry.category || 'Workspace',
      kind: entry.kind || 'algorithm',
      visitedAt: new Date().toISOString(),
    },
    ...filtered,
  ].slice(0, 8);
  safeSetItem(scopedKey(STORAGE_KEYS.RECENT_WORKSPACES), updated);
  return updated;
}

/**
 * Saved algorithms (bookmarks) with tombstone timestamps for deterministic cloud sync.
 * Shape: { version: 1, items: Record<string, { algorithmId: string, createdAt: string, deletedAt: string | null }> }
 */
export function getStoredBookmarkMap(accountId = activeAccountScopeId) {
  const data = safeGetItem(scopedKey(STORAGE_KEYS.SAVED_ALGORITHMS, accountId), {
    version: 1,
    items: {},
  });
  if (!data || typeof data !== 'object' || !data.items || typeof data.items !== 'object' || Array.isArray(data.items)) {
    return { version: 1, items: {} };
  }
  return { version: 1, items: data.items };
}

export function saveStoredBookmarkMap(bookmarkStore, accountId = activeAccountScopeId) {
  const sanitized = {
    version: 1,
    items: bookmarkStore?.items && typeof bookmarkStore.items === 'object' && !Array.isArray(bookmarkStore.items)
      ? bookmarkStore.items
      : {},
  };
  safeSetItem(scopedKey(STORAGE_KEYS.SAVED_ALGORITHMS, accountId), sanitized);
  emitStorageUpdated('bookmarks');
  return sanitized;
}

export function getSavedAlgorithmIds(accountId = activeAccountScopeId) {
  const store = getStoredBookmarkMap(accountId);
  return Object.values(store.items)
    .filter((entry) => entry && !entry.deletedAt)
    .sort((a, b) => Date.parse(b.createdAt || 0) - Date.parse(a.createdAt || 0))
    .map((entry) => entry.algorithmId);
}

export function toggleSavedAlgorithmLocal(algorithmId, accountId = activeAccountScopeId) {
  if (!algorithmId) return { saved: false, ids: getSavedAlgorithmIds(accountId) };
  const store = getStoredBookmarkMap(accountId);
  const existing = store.items[algorithmId];
  const now = new Date().toISOString();
  const isCurrentlySaved = Boolean(existing && !existing.deletedAt);

  const nextItems = {
    ...store.items,
    [algorithmId]: isCurrentlySaved
      ? {
          algorithmId,
          createdAt: existing?.createdAt || now,
          deletedAt: now,
        }
      : {
          algorithmId,
          createdAt: now,
          deletedAt: null,
        },
  };

  saveStoredBookmarkMap({ version: 1, items: nextItems }, accountId);
  return {
    saved: !isCurrentlySaved,
    ids: getSavedAlgorithmIds(accountId),
  };
}

/**
 * Inspect whether guest storage contains genuine learning data worth migrating on sign-in.
 */
export function hasGuestLearningData() {
  const guestProgress = getStoredProgress(null);
  const guestActivity = getStoredActivity(null);
  const guestDaily = getDailyActivityMap(null);
  const guestBookmarks = getSavedAlgorithmIds(null);
  const guestRecent = getRecentWorkspaces(null);

  const hasTopics = Object.keys(guestProgress.topics || {}).length > 0;
  const hasActivity = guestActivity.length > 0 || Object.keys(guestDaily).length > 0;
  const hasBookmarks = guestBookmarks.length > 0;
  const hasRecent = guestRecent.some((r) => r.kind !== 'tool');

  return hasTopics || hasActivity || hasBookmarks || hasRecent;
}

/**
 * Persist desktop sidebar collapsed state.
 */
export function getSidebarCollapsed() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    return window.localStorage.getItem(STORAGE_KEYS.SIDEBAR_COLLAPSED) === 'true';
  } catch {
    return false;
  }
}

export function saveSidebarCollapsed(collapsed) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(STORAGE_KEYS.SIDEBAR_COLLAPSED, collapsed ? 'true' : 'false');
  } catch {
    // Ignore storage errors
  }
}

/**
 * Persist contextual workspace inspector width & collapse preferences.
 */
export function getInspectorPrefs() {
  const data = safeGetItem(STORAGE_KEYS.INSPECTOR_PREFS, DEFAULT_INSPECTOR_PREFS);
  const width = Number(data?.width);
  return {
    width: Number.isFinite(width) && width >= 280 && width <= 640 ? width : DEFAULT_INSPECTOR_PREFS.width,
    collapsed: Boolean(data?.collapsed),
  };
}

export function saveInspectorPrefs(prefs) {
  const current = getInspectorPrefs();
  const next = {
    width:
      Number.isFinite(Number(prefs?.width)) && Number(prefs.width) >= 280 && Number(prefs.width) <= 640
        ? Math.round(Number(prefs.width))
        : current.width,
    collapsed: typeof prefs?.collapsed === 'boolean' ? prefs.collapsed : current.collapsed,
  };
  safeSetItem(STORAGE_KEYS.INSPECTOR_PREFS, next);
  return next;
}
