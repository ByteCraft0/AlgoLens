/**
 * Account-scoped, bounded local version history.
 * Preserves checkpoint content without silent truncation.
 */

import { getAccountScopedStorageKey } from '../services/storageService.js';

const HISTORY_BASE_KEY = 'algolens_p07_version_history_v1';

export const VERSION_HISTORY_LIMITS = Object.freeze({
  MAX_REVISIONS_PER_PROJECT: 30,
  MAX_CONTENT_CHARS: 24000,
});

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
    value.trim().length > 0
  );
}

function failure(error) {
  return {
    ok: false,
    revision: null,
    error,
  };
}

function validRevision(revision, projectId) {
  return (
    isRecord(revision) &&
    validId(revision.id) &&
    revision.projectId === projectId &&
    validId(revision.fileId) &&
    typeof revision.filename === 'string' &&
    typeof revision.language === 'string' &&
    typeof revision.content === 'string' &&
    typeof revision.createdAt === 'string' &&
    Number.isFinite(Date.parse(revision.createdAt))
  );
}

function readStore() {
  const store = Object.create(null);

  try {
    if (
      typeof window === 'undefined' ||
      !window.localStorage
    ) return store;

    const raw = window.localStorage.getItem(
      getAccountScopedStorageKey(HISTORY_BASE_KEY)
    );

    if (!raw) return store;

    const parsed = JSON.parse(raw);

    if (!isRecord(parsed)) return store;

    for (const [projectId, revisions] of Object.entries(parsed)) {
      if (!validId(projectId) || !Array.isArray(revisions)) {
        continue;
      }

      const seen = new Set();

      store[projectId] = revisions.filter(revision => {
        if (
          !validRevision(revision, projectId) ||
          seen.has(revision.id)
        ) return false;

        seen.add(revision.id);

        return true;
      }).slice(
        0,
        VERSION_HISTORY_LIMITS.MAX_REVISIONS_PER_PROJECT
      );
    }
  } catch {
    // Malformed or unavailable browser storage.
  }

  return store;
}

function writeStore(store) {
  try {
    if (
      typeof window === 'undefined' ||
      !window.localStorage
    ) {
      return {
        ok: false,
        error: 'Storage unavailable.',
      };
    }

    window.localStorage.setItem(
      getAccountScopedStorageKey(HISTORY_BASE_KEY),
      JSON.stringify(store)
    );

    return {
      ok: true,
      error: null,
    };
  } catch {
    return {
      ok: false,
      error: 'Unable to save version history. Browser storage may be full.',
    };
  }
}

export function listRevisions(projectId, fileId = null) {
  if (!validId(projectId)) return [];

  const store = readStore();

  const list = store[projectId] || [];

  if (fileId === null) return list;

  return list.filter(
    revision => revision.fileId === fileId
  );
}

export function createRevision(options = {}) {
  if (!isRecord(options)) {
    return failure('Invalid checkpoint data.');
  }

  const {
    projectId,
    fileId,
    filename,
    language,
    content,
    label = '',
    kind = 'auto',
  } = options;

  if (!validId(projectId) || !validId(fileId)) {
    return failure('Missing project or file id.');
  }

  if (typeof content !== 'string') {
    return failure('Checkpoint content must be a string.');
  }

  if (
    content.length >
    VERSION_HISTORY_LIMITS.MAX_CONTENT_CHARS
  ) {
    return failure(
      'Checkpoint content exceeds the version history limit. Export your source before reducing its size.'
    );
  }

  const safeFilename = String(filename || 'main.js');

  const safeLanguage = String(language || 'js-subset');

  const safeKind = kind === 'manual'
    ? 'manual'
    : 'auto';

  const store = readStore();

  const existing = store[projectId] || [];

  const latestForFile = existing.find(
    revision => revision.fileId === fileId
  );

  if (
    safeKind === 'auto' &&
    latestForFile &&
    latestForFile.content === content &&
    latestForFile.filename === safeFilename &&
    latestForFile.language === safeLanguage
  ) {
    return {
      ok: true,
      revision: latestForFile,
      skipped: true,
      error: null,
    };
  }

  const revision = {
    id: `rev-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`,
    projectId,
    fileId,
    filename: safeFilename,
    language: safeLanguage,
    content,
    label: String(
      label ||
      (
        safeKind === 'manual'
          ? 'Manual Checkpoint'
          : 'Auto Checkpoint'
      )
    ).slice(0, 80),
    kind: safeKind,
    createdAt: new Date().toISOString(),
  };

  store[projectId] = [
    revision,
    ...existing,
  ].slice(
    0,
    VERSION_HISTORY_LIMITS.MAX_REVISIONS_PER_PROJECT
  );

  const result = writeStore(store);

  return {
    ok: result.ok,
    revision: result.ok ? revision : null,
    error: result.error,
  };
}

export function deleteRevision(projectId, revisionId) {
  if (!validId(projectId) || !validId(revisionId)) {
    return {
      ok: false,
      error: 'Invalid project or revision id.',
    };
  }

  const store = readStore();

  const existing = store[projectId] || [];

  if (!existing.some(revision => revision.id === revisionId)) {
    return {
      ok: false,
      error: 'Revision not found.',
    };
  }

  const remaining = existing.filter(
    revision => revision.id !== revisionId
  );

  if (remaining.length === 0) {
    delete store[projectId];
  } else {
    store[projectId] = remaining;
  }

  return writeStore(store);
}

export function pruneProjectHistory(projectId, keepCount = 5) {
  if (!validId(projectId)) {
    return {
      ok: false,
      error: 'Invalid project id.',
    };
  }

  if (
    !Number.isInteger(keepCount) ||
    keepCount < 0 ||
    keepCount > VERSION_HISTORY_LIMITS.MAX_REVISIONS_PER_PROJECT
  ) {
    return {
      ok: false,
      error: 'Invalid revision retention count.',
    };
  }

  const store = readStore();

  const existing = store[projectId] || [];

  if (keepCount === 0) {
    delete store[projectId];
  } else {
    store[projectId] = existing.slice(0, keepCount);
  }

  return writeStore(store);
}

export function clearAllVersionHistory() {
  try {
    if (
      typeof window === 'undefined' ||
      !window.localStorage
    ) return false;

    window.localStorage.removeItem(
      getAccountScopedStorageKey(HISTORY_BASE_KEY)
    );

    return true;
  } catch {
    return false;
  }
}

export function exportProjectHistoryJson(projectId) {
  return JSON.stringify(
    {
      algolensVersionHistory: 1,
      exportedAt: new Date().toISOString(),
      projectId,
      revisions: listRevisions(projectId),
    },
    null,
    2
  );
}