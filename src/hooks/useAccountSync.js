import { useCallback, useEffect, useState } from 'react';
import { useOptionalAuth } from './useAuth.js';
import {
  getSyncConsentState,
  setSyncConsentState,
} from '../services/cloudSyncService.js';

export function useAccountSync() {
  const {
    user,
    isAuthenticated,
    syncStatus,
    syncError,
    lastSyncedAt,
    migrationPromptNeeded,
    resolveGuestMigration,
    triggerSync,
  } = useOptionalAuth();

  const [syncEnabled, setSyncEnabled] = useState(() =>
    user?.id ? getSyncConsentState(user.id) !== 'disabled' : false
  );

  useEffect(() => {
    if (!user?.id) {
      setSyncEnabled(false);
      return;
    }
    setSyncEnabled(getSyncConsentState(user.id) !== 'disabled');
  }, [user?.id, syncStatus]);

  const toggleCloudSync = useCallback(
    async (enabled) => {
      if (!user?.id) return;
      setSyncConsentState(user.id, enabled ? 'enabled' : 'disabled');
      setSyncEnabled(enabled);
      if (enabled) {
        await triggerSync();
      }
    },
    [user?.id, triggerSync]
  );

  return {
    isAuthenticated,
    syncEnabled,
    syncStatus,
    syncError,
    lastSyncedAt,
    migrationPromptNeeded,
    resolveGuestMigration,
    triggerSync,
    toggleCloudSync,
  };
}
