/**
 * Account-scoped project recovery snapshots.
 * Preserves unsaved project data without truncation or silent eviction.
 */

import { getAccountScopedStorageKey } from '../services/storageService.js';

const RECOVERY_KEY = 'algolens_p07_recovery_snapshots_v1';

export const MAX_RECOVERY_SNAPSHOTS = 10;

function isRecord(value) {
  return Boolean(
    value &&
    typeof value === 'object' &&
    !Array.isArray(value)
  );
}

function validId(value) {
  return (
    typeof value === 'string' &&
    value.length > 0
  );
}

function validTimestamp(value) {
  return (
    typeof value === 'string' &&
    Number.isFinite(Date.parse(value))
  );
}

function validFiles(files) {
  if (!Array.isArray(files) || files.length === 0) {
    return false;
  }

  const ids = new Set();

  for (const file of files) {
    if (
      !isRecord(file) ||
      !validId(file.id) ||
      typeof file.name !== 'string' ||
      typeof file.content !== 'string' ||
      ids.has(file.id)
    ) {
      return false;
    }

    ids.add(file.id);
  }

  return true;
}

function validSnapshot(snapshot, projectId) {
  return (
    isRecord(snapshot) &&
    snapshot.projectId === projectId &&
    validTimestamp(snapshot.snapshotAt) &&
    validFiles(snapshot.files)
  );
}

function readSnapshots() {
  const store = Object.create(null);

  if (
    typeof window === 'undefined' ||
    !window.localStorage
  ) return store;

  try {
    const raw = window.localStorage.getItem(
      getAccountScopedStorageKey(RECOVERY_KEY)
    );

    if (!raw) return store;

    const parsed = JSON.parse(raw);

    if (!isRecord(parsed)) return store;

    for (const [id, snapshot] of Object.entries(parsed)) {
      if (validId(id) && validSnapshot(snapshot, id)) {
        store[id] = snapshot;
      }
    }
  } catch {
    // Malformed or unavailable storage.
  }

  return store;
}

function writeSnapshots(store) {
  if (
    typeof window === 'undefined' ||
    !window.localStorage
  ) {
    return {
      ok: false,
      error: 'Recovery storage is unavailable.',
    };
  }

  try {
    window.localStorage.setItem(
      getAccountScopedStorageKey(RECOVERY_KEY),
      JSON.stringify(store)
    );

    return {
      ok: true,
      error: null,
    };
  } catch {
    return {
      ok: false,
      error: 'Unable to save recovery snapshot. Browser storage may be full.',
    };
  }
}

export function saveRecoverySnapshotWithStatus(project) {
  if (
    !isRecord(project) ||
    !validId(project.id) ||
    !validFiles(project.files)
  ) {
    return {
      ok: false,
      error: 'Invalid project recovery data.',
    };
  }

  const store = readSnapshots();

  if (
    !Object.hasOwn(store, project.id) &&
    Object.keys(store).length >= MAX_RECOVERY_SNAPSHOTS
  ) {
    return {
      ok: false,
      error: 'Recovery snapshot capacity reached. Save or export existing unsaved projects before continuing.',
    };
  }

  const snapshot = {
    snapshotVersion: 2,
    projectId: project.id,
    name: project.name,
    version: project.version,
    updatedAt: validTimestamp(project.updatedAt)
      ? project.updatedAt
      : new Date().toISOString(),
    snapshotAt: new Date().toISOString(),
    rawInput: project.rawInput ?? '',
    activeFileId: project.activeFileId,
    entryFileId: project.entryFileId ?? null,
    openFileIds: Array.isArray(project.openFileIds)
      ? [...project.openFileIds]
      : [],
    migratedFromDraft: Boolean(project.migratedFromDraft),
    localOnly: true,
    files: project.files.map(file => ({
      id: file.id,
      name: file.name,
      language: file.language,
      content: file.content,
      updatedAt: file.updatedAt,
      reference: isRecord(file.reference)
        ? {
          algorithmId: file.reference.algorithmId,
          language: file.reference.language,
          title: file.reference.title,
          originalSource: file.reference.originalSource,
          kind: file.reference.kind,
        }
        : null,
    })),
    testCases: Array.isArray(project.testCases)
      ? project.testCases
        .filter(isRecord)
        .map(tc => ({
          id: tc.id,
          name: tc.name,
          stdin: tc.stdin,
          expectedOutput: tc.expectedOutput,
          comparisonMode: tc.comparisonMode,
          tolerance: tc.tolerance,
          selected: tc.selected,
        }))
      : [],
  };

  store[project.id] = snapshot;

  return writeSnapshots(store);
}

// Backwards-compatible API.
export function saveRecoverySnapshot(project) {
  return saveRecoverySnapshotWithStatus(project).ok;
}

export function getNewerRecoverySnapshot(project) {
  if (!validId(project?.id)) return null;

  const store = readSnapshots();

  const snapshot = store[project.id];

  if (!snapshot) return null;

  const savedTimestamp = validTimestamp(project.updatedAt)
    ? Date.parse(project.updatedAt)
    : 0;

  const snapshotTimestamp = Date.parse(
    snapshot.snapshotAt
  );

  if (snapshotTimestamp <= savedTimestamp) {
    return null;
  }

  return snapshot;
}

export function listRecoverySnapshots() {
  return Object.values(readSnapshots()).sort(
    (a, b) =>
      Date.parse(b.snapshotAt) -
      Date.parse(a.snapshotAt)
  );
}

export function clearRecoverySnapshot(projectId) {
  if (!validId(projectId)) return false;

  const store = readSnapshots();

  if (!Object.hasOwn(store, projectId)) {
    return true;
  }

  delete store[projectId];

  return writeSnapshots(store).ok;
}

export function clearAllRecoverySnapshots() {
  if (
    typeof window === 'undefined' ||
    !window.localStorage
  ) return false;

  try {
    window.localStorage.removeItem(
      getAccountScopedStorageKey(RECOVERY_KEY)
    );

    return true;
  } catch {
    return false;
  }
}