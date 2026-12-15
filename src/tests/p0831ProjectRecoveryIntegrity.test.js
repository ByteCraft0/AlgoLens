import {
  describe,
  it,
  expect,
  beforeEach,
  afterEach,
  vi,
} from 'vitest';

import {
  MAX_RECOVERY_SNAPSHOTS,
  saveRecoverySnapshot,
  saveRecoverySnapshotWithStatus,
  getNewerRecoverySnapshot,
  listRecoverySnapshots,
  clearRecoverySnapshot,
  clearAllRecoverySnapshots,
} from '../offline/projectRecovery.js';

import {
  PROJECT_LIMITS,
  createProject,
  saveProjectWithStatus,
  listProjects,
} from '../codestudio/projectStorage.js';

import {
  getAccountScopedStorageKey,
  setActiveAccountScope,
} from '../services/storageService.js';

const ACCOUNT = 'p0831-recovery-integrity';

const OLD_TIMESTAMP = '2026-01-01T00:00:00.000Z';

function key() {
  return getAccountScopedStorageKey(
    'algolens_p07_recovery_snapshots_v1'
  );
}

function project(id = 'recovery-project', overrides = {}) {
  return {
    version: 2,
    id,
    name: 'Recovery Project',
    updatedAt: OLD_TIMESTAMP,
    rawInput: '21',
    activeFileId: 'main',
    entryFileId: 'main',
    openFileIds: ['main'],
    localOnly: true,
    files: [{
      id: 'main',
      name: 'main.js',
      language: 'js-subset',
      content: 'console.log(INPUT * 2);',
      updatedAt: OLD_TIMESTAMP,
      reference: {
        algorithmId: 'linear-search',
        title: 'Reference',
        language: 'javascript',
        originalSource: 'console.log(42);',
        kind: 'curriculum',
      },
    }],
    testCases: [{
      id: 'tc-1',
      name: 'Test One',
      stdin: '21',
      expectedOutput: '42',
      comparisonMode: 'exact',
      tolerance: 0,
      selected: false,
    }],
    ...overrides,
  };
}

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();

  setActiveAccountScope(ACCOUNT);

  vi.useFakeTimers();

  vi.setSystemTime(
    new Date('2026-12-14T03:00:00.000Z')
  );
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();

  setActiveAccountScope(null);
});

describe('Batch 16.4.3C1 - Lossless recovery snapshots', () => {
  it('preserves complete project recovery metadata', () => {
    const original = project();

    expect(saveRecoverySnapshot(original)).toBe(true);

    const recovered = getNewerRecoverySnapshot(original);

    expect(recovered.snapshotVersion).toBe(2);
    expect(recovered.projectId).toBe(original.id);

    for (const field of [
      'name',
      'version',
      'rawInput',
      'files',
      'activeFileId',
      'entryFileId',
      'openFileIds',
      'testCases',
      'localOnly',
    ]) {
      expect(recovered[field]).toEqual(original[field]);
    }
  });

  it('preserves oversized unsaved source without truncation', () => {
    const original = project();

    const source =
      'x'.repeat(PROJECT_LIMITS.MAX_FILE_CONTENT + 500) +
      '// Important unsaved ending';

    original.files[0].content = source;

    expect(saveRecoverySnapshot(original)).toBe(true);

    expect(
      getNewerRecoverySnapshot(original)
        .files[0].content
    ).toBe(source);
  });

  it('preserves oversized input without truncation', () => {
    const rawInput = 'x'.repeat(
      PROJECT_LIMITS.MAX_INPUT_SIZE + 500
    );

    const original = project('input', { rawInput });

    expect(saveRecoverySnapshot(original)).toBe(true);

    expect(
      getNewerRecoverySnapshot(original).rawInput
    ).toBe(rawInput);
  });

  it('preserves multiline source and Unicode content exactly', () => {
    const original = project();

    original.files[0].content =
      '// Unicode: नमस्ते 🌍\r\nconsole.log(42);\n';

    expect(saveRecoverySnapshot(original)).toBe(true);

    expect(
      getNewerRecoverySnapshot(original)
        .files[0].content
    ).toBe(original.files[0].content);
  });

  it('keeps the latest snapshot for a project', () => {
    const original = project();

    saveRecoverySnapshot(original);

    vi.advanceTimersByTime(100);

    original.files[0].content = 'latest unsaved source';

    saveRecoverySnapshot(original);

    expect(listRecoverySnapshots()).toHaveLength(1);

    expect(
      getNewerRecoverySnapshot(original)
        .files[0].content
    ).toBe('latest unsaved source');
  });

  it('keeps persisted recovery data independent of later mutations', () => {
    const original = project();

    saveRecoverySnapshot(original);

    original.files[0].content = 'changed after snapshot';

    expect(
      getNewerRecoverySnapshot(original)
        .files[0].content
    ).toBe('console.log(INPUT * 2);');
  });

  it('does not export unrelated project or file properties', () => {
    const original = project();

    original.unrelated = 'DO_NOT_STORE_SENTINEL';
    original.files[0].unrelated = 'DO_NOT_STORE_SENTINEL';

    saveRecoverySnapshot(original);

    expect(localStorage.getItem(key()))
      .not.toContain('DO_NOT_STORE_SENTINEL');
  });
});

describe('Batch 16.4.3C1 - Capacity protection', () => {
  function fillRecoveryStore() {
    for (
      let i = 0;
      i < MAX_RECOVERY_SNAPSHOTS;
      i += 1
    ) {
      expect(saveRecoverySnapshot(
        project(`project-${i}`)
      )).toBe(true);

      vi.advanceTimersByTime(1);
    }
  }

  it('rejects new recovery snapshots at capacity without eviction', () => {
    fillRecoveryStore();

    const before = localStorage.getItem(key());

    const result = saveRecoverySnapshotWithStatus(
      project('overflow')
    );

    expect(result.ok).toBe(false);
    expect(result.error).toMatch(/capacity reached/i);

    expect(localStorage.getItem(key())).toBe(before);

    expect(listRecoverySnapshots())
      .toHaveLength(MAX_RECOVERY_SNAPSHOTS);
  });

  it('allows existing snapshots to be updated at capacity', () => {
    fillRecoveryStore();

    const existing = project('project-0');

    existing.files[0].content = 'latest recovery';

    expect(saveRecoverySnapshot(existing)).toBe(true);

    expect(
      getNewerRecoverySnapshot(existing)
        .files[0].content
    ).toBe('latest recovery');

    expect(listRecoverySnapshots())
      .toHaveLength(MAX_RECOVERY_SNAPSHOTS);
  });

  it('allows new snapshots after a recovery slot is cleared', () => {
    fillRecoveryStore();

    expect(clearRecoverySnapshot('project-0'))
      .toBe(true);

    expect(saveRecoverySnapshot(project('new')))
      .toBe(true);

    expect(listRecoverySnapshots())
      .toHaveLength(MAX_RECOVERY_SNAPSHOTS);
  });

  it('lists snapshots in newest-first order', () => {
    saveRecoverySnapshot(project('old'));

    vi.advanceTimersByTime(100);

    saveRecoverySnapshot(project('new'));

    expect(
      listRecoverySnapshots().map(s => s.projectId)
    ).toEqual(['new', 'old']);
  });
});

describe('Batch 16.4.3C1 - Timestamp integrity', () => {
  it('returns snapshots newer than saved projects', () => {
    const original = project();

    saveRecoverySnapshot(original);

    expect(getNewerRecoverySnapshot(original))
      .not.toBeNull();
  });

  it('does not return a snapshot older than saved data', () => {
    const original = project();

    saveRecoverySnapshot(original);

    vi.advanceTimersByTime(100);

    expect(getNewerRecoverySnapshot({
      ...original,
      updatedAt: new Date().toISOString(),
    })).toBeNull();
  });

  it('does not return equal-timestamp snapshots', () => {
    const original = project();

    saveRecoverySnapshot(original);

    expect(getNewerRecoverySnapshot({
      ...original,
      updatedAt: new Date().toISOString(),
    })).toBeNull();
  });

  it('handles an invalid saved timestamp safely', () => {
    const original = project();

    saveRecoverySnapshot(original);

    expect(getNewerRecoverySnapshot({
      ...original,
      updatedAt: 'invalid-date',
    })).not.toBeNull();
  });

  it('returns null for missing recovery records', () => {
    expect(getNewerRecoverySnapshot(project()))
      .toBeNull();

    expect(getNewerRecoverySnapshot(null))
      .toBeNull();

    expect(getNewerRecoverySnapshot({}))
      .toBeNull();
  });
});

describe('Batch 16.4.3C1 - Malformed recovery records', () => {
  it.each([
    'null',
    '[]',
    'false',
    '42',
    '{broken-json',
  ])('handles malformed recovery stores', raw => {
    localStorage.setItem(key(), raw);

    expect(listRecoverySnapshots()).toEqual([]);

    expect(getNewerRecoverySnapshot(project()))
      .toBeNull();
  });

  it('ignores malformed individual snapshots', () => {
    localStorage.setItem(key(), JSON.stringify({
      invalid: {
        projectId: 'invalid',
        snapshotAt: 'invalid-date',
        files: [],
      },
    }));

    expect(listRecoverySnapshots()).toEqual([]);
  });

  it('retains valid records alongside malformed records', () => {
    saveRecoverySnapshot(project('valid'));

    const stored = JSON.parse(
      localStorage.getItem(key())
    );

    stored.invalid = null;

    localStorage.setItem(key(), JSON.stringify(stored));

    expect(
      listRecoverySnapshots().map(s => s.projectId)
    ).toEqual(['valid']);
  });

  it('rejects mismatched recovery project identities', () => {
    saveRecoverySnapshot(project('valid'));

    const stored = JSON.parse(
      localStorage.getItem(key())
    );

    stored.valid.projectId = 'different';

    localStorage.setItem(key(), JSON.stringify(stored));

    expect(listRecoverySnapshots()).toEqual([]);
  });

  it.each([
    null,
    {},
    { id: '' },
    { id: 'invalid', files: [] },
    { id: 'invalid', files: [null] },
  ])('rejects invalid recovery input', input => {
    expect(
      saveRecoverySnapshotWithStatus(input).ok
    ).toBe(false);
  });

  it('rejects duplicate file identities', () => {
    const original = project();

    original.files.push({
      ...original.files[0],
      name: 'duplicate.js',
    });

    expect(saveRecoverySnapshot(original))
      .toBe(false);
  });

  it('supports legacy version-one recovery snapshots', () => {
    const original = project();

    localStorage.setItem(key(), JSON.stringify({
      [original.id]: {
        projectId: original.id,
        name: original.name,
        snapshotAt: new Date().toISOString(),
        files: original.files,
        rawInput: original.rawInput,
      },
    }));

    const recovered = getNewerRecoverySnapshot(original);

    expect(recovered).not.toBeNull();
    expect(recovered.files).toEqual(original.files);
  });
});

describe('Batch 16.4.3C1 - Account isolation and failures', () => {
  it('isolates recovery snapshots by account', () => {
    saveRecoverySnapshot(project('private-a'));

    setActiveAccountScope('recovery-account-b');

    expect(listRecoverySnapshots()).toEqual([]);

    saveRecoverySnapshot(project('private-b'));

    setActiveAccountScope(ACCOUNT);

    expect(
      listRecoverySnapshots().map(s => s.projectId)
    ).toEqual(['private-a']);
  });

  it('clears only the current account recovery inventory', () => {
    saveRecoverySnapshot(project('private-a'));

    setActiveAccountScope('recovery-account-b');

    saveRecoverySnapshot(project('private-b'));

    expect(clearAllRecoverySnapshots()).toBe(true);

    expect(listRecoverySnapshots()).toEqual([]);

    setActiveAccountScope(ACCOUNT);

    expect(listRecoverySnapshots()).toHaveLength(1);
  });

  it('reports write failure without replacing previous recovery data', () => {
    const original = project();

    saveRecoverySnapshot(original);

    const before = localStorage.getItem(key());

    vi.spyOn(Storage.prototype, 'setItem')
      .mockImplementation(() => {
        throw new DOMException(
          'Synthetic quota failure',
          'QuotaExceededError'
        );
      });

    original.files[0].content = 'new unsaved work';

    expect(
      saveRecoverySnapshotWithStatus(original).ok
    ).toBe(false);

    expect(localStorage.getItem(key())).toBe(before);
  });

  it('reports recovery deletion failure', () => {
    saveRecoverySnapshot(project());

    vi.spyOn(Storage.prototype, 'setItem')
      .mockImplementation(() => {
        throw new Error('Synthetic write failure');
      });

    expect(clearRecoverySnapshot('recovery-project'))
      .toBe(false);

    expect(listRecoverySnapshots()).toHaveLength(1);
  });

  it('handles absent snapshots during cleanup', () => {
    expect(clearRecoverySnapshot('missing'))
      .toBe(true);

    expect(clearRecoverySnapshot(null))
      .toBe(false);
  });

  it('supports project identifiers matching inherited object names', () => {
    const original = project('__proto__');

    expect(saveRecoverySnapshot(original)).toBe(true);

    expect(
      getNewerRecoverySnapshot(original).projectId
    ).toBe('__proto__');

    expect(clearRecoverySnapshot('__proto__'))
      .toBe(true);

    expect(listRecoverySnapshots()).toEqual([]);
  });
});

describe('Batch 16.4.3C1 - Real project recovery integration', () => {
  it('retains unsaved source without replacing persisted source', () => {
    const saved = createProject({
      name: 'Real Recovery Project',
    }).project;

    vi.advanceTimersByTime(100);

    const updated = {
      ...saved,
      files: saved.files.map(file => ({
        ...file,
        content: 'unsaved important source',
      })),
    };

    expect(saveRecoverySnapshot(updated)).toBe(true);

    const persisted = listProjects().find(
      p => p.id === saved.id
    );

    expect(persisted.files[0].content)
      .toBe(saved.files[0].content);

    const snapshot = getNewerRecoverySnapshot(persisted);

    expect(snapshot.files[0].content)
      .toBe('unsaved important source');
  });

  it('supports explicit recovery cleanup after successful persistence', () => {
    const saved = createProject().project;

    vi.advanceTimersByTime(100);

    const edited = {
      ...saved,
      files: saved.files.map(file => ({
        ...file,
        content: 'recovered source',
      })),
    };

    saveRecoverySnapshot(edited);

    expect(saveProjectWithStatus(edited).ok)
      .toBe(true);

    expect(clearRecoverySnapshot(saved.id))
      .toBe(true);

    expect(listRecoverySnapshots()).toEqual([]);

    expect(
      listProjects().find(p => p.id === saved.id)
        .files[0].content
    ).toBe('recovered source');
  });
});