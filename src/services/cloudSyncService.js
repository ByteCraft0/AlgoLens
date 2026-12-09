/**
 * AlgoLens Cloud Synchronization, Consent Migration, Export & Account Deletion Service
 * - Preserves local-first Guest data separately from authenticated Account data.
 * - Requires explicit user consent before merging Guest device data into an account.
 * - Enforces deterministic conflict resolution and idempotent event deduplication.
 * - Never exports credentials, password hashes, OTPs, or session secrets.
 */

import { getSupabaseClient } from '../auth/supabaseClient.js';
import { isSupabaseConfigured } from '../auth/authConfig.js';
import { maskEmail, maskPhoneNumber } from '../auth/phoneUtils.js';
import { clearAllAuthStorage } from '../auth/sessionStorageAdapter.js';
import { clearProfileCaches } from './profileService.js';
import {
  clearAccountScopedStorage,
  getDailyActivityMap,
  getRecentWorkspaces,
  getSavedAlgorithmIds,
  getStoredActivity,
  getStoredBookmarkMap,
  getStoredProgress,
  getStoredSettings,
  hasGuestLearningData,
  safeGetItem,
  safeSetItem,
  saveDailyActivityMap,
  saveStoredActivityList,
  saveStoredBookmarkMap,
  saveStoredProgress,
  saveStoredSettings,
} from './storageService.js';

const SYNC_STATUS_CONSENT_PREFIX = 'algolens_sync_consent_v1::';

const PROGRESS_RANK = {
  planned: 0,
  available: 1,
  in_progress: 2,
  completed: 3,
};

export function getSyncConsentState(userId) {
  if (!userId) return 'disabled';
  const stored = safeGetItem(`${SYNC_STATUS_CONSENT_PREFIX}${userId}`, null);
  return stored?.decision || (hasGuestLearningData() ? 'pending' : 'enabled');
}

export function setSyncConsentState(userId, decision) {
  if (!userId) return;
  safeSetItem(`${SYNC_STATUS_CONSENT_PREFIX}${userId}`, {
    decision, // 'merged' | 'separate' | 'enabled' | 'disabled'
    updatedAt: new Date().toISOString(),
  });
}

export function isCloudSyncEnabledForUser(userId) {
  if (!userId) return false;
  const state = getSyncConsentState(userId);
  return state !== 'disabled';
}

/**
 * Deterministic progress merge:
 * - Higher progress rank wins (completed > in_progress > available > planned).
 * - Equal rank resolves by newer updatedAt timestamp.
 * - Respects explicit resetAt tombstone so reset topics are not resurrected from stale state.
 */
export function mergeProgressRecords(localProgress, remoteRows = []) {
  const localTopics = localProgress?.topics || {};
  const resetAtMs = localProgress?.resetAt ? Date.parse(localProgress.resetAt) : 0;
  const mergedTopics = { ...localTopics };

  for (const row of remoteRows) {
    if (!row?.algorithm_id) continue;
    const remoteUpdatedMs = Date.parse(row.updated_at || row.last_studied_at || 0);
    if (resetAtMs && remoteUpdatedMs && remoteUpdatedMs <= resetAtMs) {
      continue;
    }

    const existing = mergedTopics[row.algorithm_id];
    if (!existing) {
      mergedTopics[row.algorithm_id] = {
        status: row.status,
        firstStudiedAt: row.first_studied_at || row.updated_at,
        updatedAt: row.updated_at || row.last_studied_at,
        completedAt: row.completed_at || null,
      };
      continue;
    }

    const localRank = PROGRESS_RANK[existing.status] ?? 0;
    const remoteRank = PROGRESS_RANK[row.status] ?? 0;
    const localUpdatedMs = Date.parse(existing.updatedAt || 0);

    if (remoteRank > localRank || (remoteRank === localRank && remoteUpdatedMs > localUpdatedMs)) {
      mergedTopics[row.algorithm_id] = {
        status: row.status,
        firstStudiedAt: existing.firstStudiedAt || row.first_studied_at,
        updatedAt: row.updated_at || row.last_studied_at,
        completedAt: row.completed_at || existing.completedAt || null,
      };
    }
  }

  return {
    version: 1,
    lastUpdated: new Date().toISOString(),
    resetAt: localProgress?.resetAt || null,
    topics: mergedTopics,
  };
}

/**
 * Deterministic bookmark merge respecting deletedAt tombstones.
 * Prevents silently resurrecting deleted bookmarks.
 */
export function mergeBookmarkStores(localStore, remoteRows = []) {
  const merged = { ...(localStore?.items || {}) };

  for (const row of remoteRows) {
    if (!row?.algorithm_id) continue;
    const localEntry = merged[row.algorithm_id];
    const remoteActionMs = Math.max(
      Date.parse(row.deleted_at || 0),
      Date.parse(row.updated_at || row.created_at || 0)
    );

    if (!localEntry) {
      merged[row.algorithm_id] = {
        algorithmId: row.algorithm_id,
        createdAt: row.created_at,
        deletedAt: row.deleted_at || null,
      };
      continue;
    }

    const localActionMs = Math.max(
      Date.parse(localEntry.deletedAt || 0),
      Date.parse(localEntry.createdAt || 0)
    );

    if (remoteActionMs > localActionMs) {
      merged[row.algorithm_id] = {
        algorithmId: row.algorithm_id,
        createdAt: row.created_at,
        deletedAt: row.deleted_at || null,
      };
    }
  }

  return { version: 1, items: merged };
}

/**
 * Merge guest device learning data into the authenticated user's account-scoped store
 * ONLY after explicit user consent.
 */
export function mergeGuestDataIntoAccount(userId) {
  if (!userId) return;

  // 1. Merge progress
  const guestProgress = getStoredProgress(null);
  const acctProgress = getStoredProgress(userId);
  const guestRows = Object.entries(guestProgress.topics || {}).map(([algorithmId, val]) => ({
    algorithm_id: algorithmId,
    status: val.status,
    first_studied_at: val.firstStudiedAt || val.updatedAt,
    last_studied_at: val.updatedAt,
    completed_at: val.completedAt || null,
    updated_at: val.updatedAt,
  }));
  const mergedProgress = mergeProgressRecords(acctProgress, guestRows);
  saveStoredProgress(mergedProgress, userId);

  // 2. Merge bookmarks
  const guestBookmarks = getStoredBookmarkMap(null);
  const acctBookmarks = getStoredBookmarkMap(userId);
  const guestBookmarkRows = Object.values(guestBookmarks.items || {}).map((item) => ({
    algorithm_id: item.algorithmId,
    created_at: item.createdAt,
    deleted_at: item.deletedAt || null,
    updated_at: item.deletedAt || item.createdAt,
  }));
  const mergedBookmarks = mergeBookmarkStores(acctBookmarks, guestBookmarkRows);
  saveStoredBookmarkMap(mergedBookmarks, userId);

  // 3. Merge recent activity & daily counts without duplicating identical eventIds
  const guestAct = getStoredActivity(null);
  const acctAct = getStoredActivity(userId);
  const seenIds = new Set(acctAct.map((a) => a.eventId || a.id));
  const combinedMap = new Map(acctAct.map((a) => [a.id, a]));
  for (const act of guestAct) {
    const key = act.eventId || act.id;
    if (!seenIds.has(key) && !combinedMap.has(act.id)) {
      combinedMap.set(act.id, act);
    }
  }
  const mergedActivity = Array.from(combinedMap.values())
    .sort((a, b) => Date.parse(b.timestamp || 0) - Date.parse(a.timestamp || 0))
    .slice(0, 10);
  saveStoredActivityList(mergedActivity, userId);

  const guestDaily = getDailyActivityMap(null);
  const acctDaily = getDailyActivityMap(userId);
  const mergedDaily = { ...acctDaily };
  for (const [day, count] of Object.entries(guestDaily)) {
    mergedDaily[day] = Math.max(Number(mergedDaily[day]) || 0, Number(count) || 0);
  }
  saveDailyActivityMap(mergedDaily, userId);

  setSyncConsentState(userId, 'merged');
}

/**
 * Full bidirectional synchronization for an authenticated user.
 * Supports AbortSignal so switching accounts cancels in-flight sync work safely.
 */
export async function synchronizeAccountData(userId, { signal, applyRemoteSettings } = {}) {
  if (!userId) return { status: 'local_only' };
  if (!isCloudSyncEnabledForUser(userId)) {
    return { status: 'local_only' };
  }
  if (!isSupabaseConfigured()) {
    return { status: 'local_only' };
  }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return { status: 'offline' };
  }

  const client = await getSupabaseClient();
  if (!client) return { status: 'local_only' };
  if (signal?.aborted) return { status: 'cancelled' };

  try {
    // 1. Pull remote tables in parallel
    const [
      { data: remoteProgress, error: progErr },
      { data: remoteBookmarks, error: bmErr },
      { data: remotePrefs, error: prefErr },
      { data: remoteActivity, error: actErr },
    ] = await Promise.all([
      client.from('user_algorithm_progress').select('*').eq('user_id', userId),
      client.from('user_saved_algorithms').select('*').eq('user_id', userId),
      client.from('user_preferences').select('*').eq('user_id', userId).maybeSingle(),
      client
        .from('user_learning_activity')
        .select('*')
        .eq('user_id', userId)
        .order('occurred_at', { ascending: false })
        .limit(50),
    ]);

    if (signal?.aborted) return { status: 'cancelled' };
    if (progErr || bmErr || prefErr || actErr) {
      return { status: 'error', error: 'Unable to fetch cloud learning records.' };
    }

    // 2. Merge progress & push local delta
    const localProgress = getStoredProgress(userId);
    const mergedProgress = mergeProgressRecords(localProgress, remoteProgress || []);
    saveStoredProgress(mergedProgress, userId);

    const progressUpserts = Object.entries(mergedProgress.topics || {}).map(([algorithmId, val]) => ({
      user_id: userId,
      algorithm_id: algorithmId,
      status: val.status,
      first_studied_at: val.firstStudiedAt || val.updatedAt || new Date().toISOString(),
      last_studied_at: val.updatedAt || new Date().toISOString(),
      completed_at: val.completedAt || null,
      schema_version: 1,
    }));

    if (progressUpserts.length > 0) {
      await client
        .from('user_algorithm_progress')
        .upsert(progressUpserts, { onConflict: 'user_id,algorithm_id' });
    }

    if (signal?.aborted) return { status: 'cancelled' };

    // 3. Merge bookmarks & push delta
    const localBookmarks = getStoredBookmarkMap(userId);
    const mergedBookmarks = mergeBookmarkStores(localBookmarks, remoteBookmarks || []);
    saveStoredBookmarkMap(mergedBookmarks, userId);

    const bookmarkUpserts = Object.values(mergedBookmarks.items || {}).map((item) => ({
      user_id: userId,
      algorithm_id: item.algorithmId,
      created_at: item.createdAt || new Date().toISOString(),
      deleted_at: item.deletedAt || null,
    }));

    if (bookmarkUpserts.length > 0) {
      await client
        .from('user_saved_algorithms')
        .upsert(bookmarkUpserts, { onConflict: 'user_id,algorithm_id' });
    }

    if (signal?.aborted) return { status: 'cancelled' };

    // 4. Sync activity log idempotently using unique event_id
    const localActivity = getStoredActivity(userId);
    const remoteEventIds = new Set((remoteActivity || []).map((r) => r.event_id));
    const activityInserts = localActivity
      .filter((act) => {
        const eid = act.eventId || `${act.id}:${act.timestamp}`;
        return !remoteEventIds.has(eid);
      })
      .map((act) => ({
        user_id: userId,
        event_id: act.eventId || `${act.id}:${act.timestamp}`,
        algorithm_id: act.id,
        activity_type: 'workspace_visit',
        occurred_at: act.timestamp || new Date().toISOString(),
        metadata: { title: act.title, category: act.category, visitCount: act.visitCount || 1 },
      }));

    if (activityInserts.length > 0) {
      await client
        .from('user_learning_activity')
        .upsert(activityInserts, { onConflict: 'user_id,event_id', ignoreDuplicates: true });
    }

    // 5. Sync selected preferences (never overwrite newer cloud preferences when applyRemoteSettings is omitted)
    const localSettings = getStoredSettings();
    if (remotePrefs && remotePrefs.updated_at) {
      if (applyRemoteSettings) {
        const remotePayload = remotePrefs.preferences_payload || {};
        applyRemoteSettings({
          theme: remotePrefs.theme || localSettings.theme,
          motionIntensity: remotePrefs.motion_preference || localSettings.motionIntensity,
          reducedMotion: (remotePrefs.motion_preference || localSettings.motionIntensity) === 'reduced',
          preferredLanguage: remotePayload.preferredLanguage || localSettings.preferredLanguage,
          playbackSpeed: remotePayload.playbackSpeed || localSettings.playbackSpeed,
          codeFontSize: remotePayload.codeFontSize || localSettings.codeFontSize,
          showLabels:
            typeof remotePayload.showLabels === 'boolean'
              ? remotePayload.showLabels
              : localSettings.showLabels,
          showIndices:
            typeof remotePayload.showIndices === 'boolean'
              ? remotePayload.showIndices
              : localSettings.showIndices,
        });
      }
    } else {
      await client.from('user_preferences').upsert(
        {
          user_id: userId,
          theme: localSettings.theme || 'dark',
          motion_preference: localSettings.reducedMotion
            ? 'reduced'
            : localSettings.motionIntensity || 'standard',
          preferences_payload: {
            preferredLanguage: localSettings.preferredLanguage,
            playbackSpeed: localSettings.playbackSpeed,
            codeFontSize: localSettings.codeFontSize,
            showLabels: localSettings.showLabels,
            showIndices: localSettings.showIndices,
          },
          schema_version: 1,
        },
        { onConflict: 'user_id' }
      );
    }

    if (signal?.aborted) return { status: 'cancelled' };

    return {
      status: 'up_to_date',
      lastSyncedAt: new Date().toISOString(),
    };
  } catch (err) {
    if (signal?.aborted) return { status: 'cancelled' };
    const isOffline =
      (typeof navigator !== 'undefined' && navigator.onLine === false) ||
      String(err?.message || '').toLowerCase().includes('fetch');
    return {
      status: isOffline ? 'offline' : 'error',
      error: isOffline
        ? 'Offline — changes remain saved locally on this device.'
        : 'Cloud sync paused due to a temporary error.',
    };
  }
}

export async function pushPreferencesToCloud(userId, settings) {
  if (!userId || !isCloudSyncEnabledForUser(userId) || !isSupabaseConfigured()) return;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
  const client = await getSupabaseClient().catch(() => null);
  if (!client) return;

  const updated = settings || saveStoredSettings({});
  await client
    .from('user_preferences')
    .upsert(
      {
        user_id: userId,
        theme: updated.theme || 'dark',
        motion_preference: updated.reducedMotion
          ? 'reduced'
          : updated.motionIntensity || 'standard',
        preferences_payload: {
          preferredLanguage: updated.preferredLanguage,
          playbackSpeed: updated.playbackSpeed,
          codeFontSize: updated.codeFontSize,
          showLabels: updated.showLabels,
          showIndices: updated.showIndices,
        },
        schema_version: 1,
      },
      { onConflict: 'user_id' }
    )
    .catch(() => {});
}

/**
 * Export authenticated user's application records as sanitized JSON.
 * Never exports credentials, password hashes, OTPs, or session secrets.
 */
export function buildAccountExportPayload({ user, profile }) {
  const userId = user?.id || null;
  const progress = getStoredProgress(userId);
  const savedAlgorithmIds = getSavedAlgorithmIds(userId);
  const activity = getStoredActivity(userId);
  const dailyActivity = getDailyActivityMap(userId);
  const recentWorkspaces = getRecentWorkspaces(userId);
  const settings = getStoredSettings();

  return {
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    product: 'AlgoLens — The Instrument Bench',
    account: user
      ? {
          id: user.id,
          maskedEmail: user.email ? maskEmail(user.email) : null,
          maskedPhone: user.phone ? maskPhoneNumber(user.phone) : null,
          createdAt: user.created_at || null,
        }
      : null,
    profile: profile
      ? {
          displayName: profile.display_name || '',
          hasAvatar: Boolean(profile.avatar_path),
          updatedAt: profile.updated_at || null,
        }
      : null,
    learningProgress: progress,
    savedAlgorithmIds,
    recentActivity: activity,
    dailyActivity,
    recentWorkspaces,
    preferences: settings,
  };
}

async function extractEdgeFunctionError(error, fallbackMessage) {
  let serverMsg = '';
  let serverCode = '';
  try {
    if (error?.context && typeof error.context.json === 'function') {
      const errBody = await error.context.json();
      serverMsg = errBody?.error || '';
      serverCode = errBody?.code || '';
    }
  } catch {
    // Ignore response body parsing failures
  }
  const err = new Error(serverMsg || error?.message || fallbackMessage);
  if (serverCode) err.code = serverCode;
  return err;
}

/**
 * Execute privileged server-side account deletion via the `delete-account` Edge Function.
 * Flow:
 * 1. Request a short-lived, single-use, session-bound deletion challenge (enforces recent session `amr`).
 * 2. Confirm deletion using that challenge token so avatars and account cascade atomically.
 */
export async function deleteUserAccount({ userId, confirmPhrase }) {
  if (!userId) throw new Error('You must be signed in to delete your account.');
  if (confirmPhrase !== 'DELETE_MY_ACCOUNT') {
    throw new Error('Type DELETE_MY_ACCOUNT to confirm permanent account deletion.');
  }
  if (!isSupabaseConfigured()) {
    throw new Error('Account deletion requires a configured Supabase backend.');
  }

  const client = await getSupabaseClient();
  if (!client) throw new Error('Authentication client unavailable.');

  const { data: challengeData, error: challengeError } = await client.functions.invoke(
    'delete-account',
    {
      body: { action: 'issue_challenge', confirm: confirmPhrase },
    }
  );

  if (challengeError) {
    throw await extractEdgeFunctionError(
      challengeError,
      'Recent authentication is required before deleting your account.'
    );
  }

  if (!challengeData?.challengeToken) {
    const err = new Error(
      challengeData?.error || 'Unable to authorize account deletion. Please re-verify your identity.'
    );
    if (challengeData?.code) err.code = challengeData.code;
    throw err;
  }

  const { data, error } = await client.functions.invoke('delete-account', {
    body: {
      action: 'confirm_delete',
      confirm: confirmPhrase,
      challengeToken: challengeData.challengeToken,
    },
  });

  if (error) {
    throw await extractEdgeFunctionError(
      error,
      'Account deletion failed. Please reauthenticate and try again.'
    );
  }

  if (!data?.deleted) {
    const err = new Error(data?.error || 'Account deletion did not complete.');
    if (data?.code) err.code = data.code;
    throw err;
  }

  // Clear all private account caches and session tokens on success
  clearProfileCaches();
  clearAccountScopedStorage(userId);
  clearAllAuthStorage();
  await client.auth.signOut({ scope: 'local' }).catch(() => {});

  return { deleted: true };
}
