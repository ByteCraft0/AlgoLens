/**
 * AlgoLens Storage Service
 * Provides robust, versioned local storage management with automated corruption recovery.
 */

const STORAGE_KEYS = {
  SETTINGS: 'algolens_settings_v1',
  PROGRESS: 'algolens_progress_v1',
  ACTIVITY: 'algolens_activity_v1',
};

const DEFAULT_SETTINGS = {
  version: 1,
  theme: 'dark', // 'dark' | 'light' | 'system'
  playbackSpeed: 1, // 0.25, 0.5, 1, 1.5, 2, 4
  reducedMotion: false,
  codeFontSize: 14,
  preferredLanguage: 'javascript', // 'javascript' | 'python' | 'cpp' | 'c' | 'java'
  executionMode: 'auto', // 'auto' | 'javascript' | 'wasm'
  showLabels: true,
  showIndices: true,
};

const DEFAULT_PROGRESS = {
  version: 1,
  lastUpdated: null,
  // Initial learning progress must be strictly 0 with no fabricated completion
  topics: {},
};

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
    if (!item) return fallback;

    const parsed = JSON.parse(item);
    if (!parsed || typeof parsed !== 'object') {
      console.warn(`[AlgoLens Storage] Corrupted data for key: ${key}. Reverting to fallback.`);
      return fallback;
    }
    return parsed;
  } catch (err) {
    console.warn(`[AlgoLens Storage] Parse error for key: ${key}. Recovered using fallback.`, err);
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
    window.localStorage.setItem(key, JSON.stringify(value));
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
  return {
    ...DEFAULT_SETTINGS,
    ...(typeof data === 'object' && data !== null ? data : {}),
  };
}

/**
 * Persist user settings
 * @param {Partial<typeof DEFAULT_SETTINGS>} settings
 * @returns {typeof DEFAULT_SETTINGS}
 */
export function saveStoredSettings(settings) {
  const current = getStoredSettings();
  const updated = { ...current, ...settings, version: 1 };
  safeSetItem(STORAGE_KEYS.SETTINGS, updated);
  return updated;
}

/**
 * Reset settings to default
 * @returns {typeof DEFAULT_SETTINGS}
 */
export function resetStoredSettings() {
  safeSetItem(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS);
  return DEFAULT_SETTINGS;
}

/**
 * Retrieve learning progress with version validation
 * @returns {typeof DEFAULT_PROGRESS}
 */
export function getStoredProgress() {
  const data = safeGetItem(STORAGE_KEYS.PROGRESS, DEFAULT_PROGRESS);
  if (!data || data.version !== 1 || typeof data.topics !== 'object') {
    return DEFAULT_PROGRESS;
  }
  return data;
}

/**
 * Save learning progress
 * @param {typeof DEFAULT_PROGRESS} progress
 */
export function saveStoredProgress(progress) {
  const sanitized = {
    version: 1,
    lastUpdated: new Date().toISOString(),
    topics: progress?.topics || {},
  };
  safeSetItem(STORAGE_KEYS.PROGRESS, sanitized);
  return sanitized;
}

/**
 * Update topic status ('planned' | 'available' | 'in_progress' | 'completed')
 * @param {string} topicId
 * @param {'planned' | 'available' | 'in_progress' | 'completed'} status
 */
export function updateTopicProgress(topicId, status) {
  const current = getStoredProgress();
  const updated = {
    ...current,
    lastUpdated: new Date().toISOString(),
    topics: {
      ...current.topics,
      [topicId]: {
        status,
        updatedAt: new Date().toISOString(),
      },
    },
  };
  saveStoredProgress(updated);
  return updated;
}

/**
 * Reset learning progress completely
 */
export function resetStoredProgress() {
  safeSetItem(STORAGE_KEYS.PROGRESS, DEFAULT_PROGRESS);
  return DEFAULT_PROGRESS;
}

/**
 * Retrieve recent activity log (real local activities only)
 * @returns {Array<{ id: string, title: string, category: string, timestamp: string }>}
 */
export function getStoredActivity() {
  const data = safeGetItem(STORAGE_KEYS.ACTIVITY, []);
  return Array.isArray(data) ? data : [];
}

/**
 * Record a genuine user learning activity
 * @param {{ id: string, title: string, category: string }} item
 */
export function recordStoredActivity(item) {
  const current = getStoredActivity();
  const filtered = current.filter((act) => act.id !== item.id);
  const updated = [
    {
      ...item,
      timestamp: new Date().toISOString(),
    },
    ...filtered,
  ].slice(0, 10); // Keep max 10 recent items
  safeSetItem(STORAGE_KEYS.ACTIVITY, updated);
  return updated;
}

/**
 * Clear activity history
 */
export function clearStoredActivity() {
  safeSetItem(STORAGE_KEYS.ACTIVITY, []);
  return [];
}
