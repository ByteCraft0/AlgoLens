# AlgoLens — Cloud Synchronization Architecture (P01.1)

---

## 1. Local-First + Account-Scoped Storage Model

AlgoLens maintains strict separation between Guest device storage and authenticated Account storage in `src/services/storageService.js`:

| Scope | Key Pattern | Purpose |
|---|---|---|
| **Guest (default)** | `algolens_progress_v1`, `algolens_activity_v1`, `algolens_daily_activity_v1`, `algolens_saved_algorithms_v1`, `algolens_recent_workspaces_v1` | Preserved for unauthenticated study and never auto-uploaded |
| **Authenticated User** | `<baseKey>::acct:<userId>` | Isolated per account ID; cleared on explicit sign-out or account deletion |
| **Preferences** | `algolens_settings_v1` | Device preferences synchronized to `public.user_preferences` when opted in |

---

## 2. Explicit Migration Consent

When a user signs in on a browser that already contains Guest learning data (`hasGuestLearningData()`):

1. `AuthProvider` detects `getSyncConsentState(userId) === 'pending'` and shows a non-intrusive consent banner in `PersonalizedGreeting.jsx`.
2. **Merge and synchronize:** `mergeGuestDataIntoAccount(userId)` deterministically merges Guest progress, bookmarks, and deduplicated activity into the account scope and uploads them to Supabase.
3. **Keep guest data separate:** Leaves Guest records untouched on the device and starts the cloud account clean without uploading prior shared-device guest activity.

---

## 3. Deterministic Conflict Resolution

Implemented in `src/services/cloudSyncService.js`:

- **Algorithm Progress (`user_algorithm_progress`):**
  - Status precedence: `completed` (3) > `in_progress` (2) > `available` (1) > `planned` (0).
  - Equal status resolves by newer `updatedAt` timestamp.
  - Explicit progress resets record a `resetAt` timestamp so older remote rows are not resurrected.
- **Saved Algorithms (`user_saved_algorithms`):**
  - Stores a `deleted_at` tombstone timestamp when unbookmarking.
  - Merge compares `max(createdAt, deletedAt)` per `algorithm_id` so deleted bookmarks stay deleted across devices.
- **Learning Activity (`user_learning_activity`):**
  - Uses unique `(user_id, event_id)` constraints and `ignoreDuplicates: true` upserts so identical visits are never duplicated.
- **Preferences (`user_preferences`):**
  - Syncs `theme`, `motion_preference`, and `preferences_payload` (`preferredLanguage`, `playbackSpeed`, `codeFontSize`, `showLabels`, `showIndices`).
  - When remote preferences already exist and `applyRemoteSettings` is omitted during initial sync, existing cloud preferences are preserved rather than overwritten by local defaults.

---

## 4. Offline Resilience & Account Switching

- **Offline:** `navigator.onLine === false` or network failures transition sync state to `'offline'` without blocking algorithm execution or showing repeated login prompts. Local changes persist safely in the user's `::acct:<userId>` storage scope.
- **Account switching:** `AuthProvider` aborts any in-flight sync/profile `AbortController`, clears `signedAvatarUrlCache`, switches `setActiveAccountScope(nextUserId)`, and clears the previous user's local cache so User A's records never appear under User B.
