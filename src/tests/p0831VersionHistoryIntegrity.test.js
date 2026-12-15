import {
  describe,
  it,
  expect,
  beforeEach,
  afterEach,
  vi,
} from 'vitest';

import {
  VERSION_HISTORY_LIMITS,
  createRevision,
  listRevisions,
  deleteRevision,
  pruneProjectHistory,
  clearAllVersionHistory,
  exportProjectHistoryJson,
} from '../codestudio/versionHistory.js';

import {
  getAccountScopedStorageKey,
  setActiveAccountScope,
} from '../services/storageService.js';

const ACCOUNT = 'p0831-version-history';

function key() {
  return getAccountScopedStorageKey(
    'algolens_p07_version_history_v1'
  );
}

function checkpoint(overrides = {}) {
  return {
    projectId: 'project-a',
    fileId: 'main',
    filename: 'main.js',
    language: 'js-subset',
    content: 'console.log(42);',
    kind: 'manual',
    ...overrides,
  };
}

function save(overrides = {}) {
  return createRevision(checkpoint(overrides));
}

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();

  setActiveAccountScope(ACCOUNT);
});

afterEach(() => {
  vi.restoreAllMocks();
  setActiveAccountScope(null);
});

describe('Batch 16.4.3C2 - Checkpoint integrity', () => {
  it('preserves complete checkpoint metadata', () => {
    const original = checkpoint({
      label: 'Important checkpoint',
    });

    const result = createRevision(original);

    expect(result.ok).toBe(true);

    expect(result.revision).toMatchObject(original);

    expect(listRevisions('project-a'))
      .toEqual([result.revision]);
  });

  it('preserves Unicode and multiline content', () => {
    const content =
      '// नमस्ते 🌍\r\nconsole.log(42);\n';

    expect(save({ content }).ok).toBe(true);

    expect(listRevisions('project-a')[0].content)
      .toBe(content);
  });

  it('accepts empty source content', () => {
    expect(save({ content: '' }).ok).toBe(true);

    expect(listRevisions('project-a')[0].content)
      .toBe('');
  });

  it('accepts content exactly at the checkpoint limit', () => {
    const content = 'x'.repeat(
      VERSION_HISTORY_LIMITS.MAX_CONTENT_CHARS
    );

    expect(save({ content }).ok).toBe(true);

    expect(listRevisions('project-a')[0].content)
      .toBe(content);
  });

  it('rejects oversized checkpoints without truncating source', () => {
    save();

    const before = localStorage.getItem(key());

    const result = save({
      content: 'x'.repeat(
        VERSION_HISTORY_LIMITS.MAX_CONTENT_CHARS + 1
      ),
    });

    expect(result.ok).toBe(false);
    expect(result.revision).toBeNull();
    expect(result.error).toMatch(/exceeds/i);

    expect(localStorage.getItem(key())).toBe(before);
  });

  it.each([null, false, [], 42])(
    'rejects invalid checkpoint records',
    input => {
      expect(createRevision(input).ok).toBe(false);
    }
  );

  it.each(['', null, undefined, '   '])(
    'rejects invalid project identities',
    projectId => {
      expect(save({ projectId }).ok).toBe(false);
    }
  );

  it.each(['', null, undefined, '   '])(
    'rejects invalid file identities',
    fileId => {
      expect(save({ fileId }).ok).toBe(false);
    }
  );

  it.each([null, undefined, 42, {}])(
    'rejects non-string checkpoint content',
    content => {
      expect(save({ content }).ok).toBe(false);
    }
  );
});

describe('Batch 16.4.3C2 - Deduplication and retention', () => {
  it('deduplicates identical automatic checkpoints', () => {
    const first = save({ kind: 'auto' });
    const second = save({ kind: 'auto' });

    expect(second.ok).toBe(true);
    expect(second.skipped).toBe(true);

    expect(second.revision.id)
      .toBe(first.revision.id);

    expect(listRevisions('project-a'))
      .toHaveLength(1);
  });

  it('preserves intentional duplicate manual checkpoints', () => {
    save();
    save();

    expect(listRevisions('project-a'))
      .toHaveLength(2);
  });

  it('creates a checkpoint after source changes', () => {
    save({ kind: 'auto' });

    save({
      kind: 'auto',
      content: 'console.log(99);',
    });

    expect(listRevisions('project-a'))
      .toHaveLength(2);
  });

  it('creates a checkpoint after filename changes', () => {
    save({ kind: 'auto' });

    save({
      kind: 'auto',
      filename: 'renamed.js',
    });

    expect(listRevisions('project-a'))
      .toHaveLength(2);
  });

  it('creates a checkpoint after language changes', () => {
    save({ kind: 'auto' });

    save({
      kind: 'auto',
      language: 'python',
    });

    expect(listRevisions('project-a'))
      .toHaveLength(2);
  });

  it('deduplicates independently for each file', () => {
    save({ kind: 'auto', fileId: 'a' });
    save({ kind: 'auto', fileId: 'b' });
    save({ kind: 'auto', fileId: 'a' });

    expect(listRevisions('project-a'))
      .toHaveLength(2);
  });

  it('retains the newest 30 revisions per project', () => {
    const limit =
      VERSION_HISTORY_LIMITS.MAX_REVISIONS_PER_PROJECT;

    for (let i = 0; i < limit + 5; i += 1) {
      expect(save({
        content: `source-${i}`,
      }).ok).toBe(true);
    }

    const revisions = listRevisions('project-a');

    expect(revisions).toHaveLength(limit);

    expect(revisions[0].content)
      .toBe(`source-${limit + 4}`);

    expect(revisions.at(-1).content)
      .toBe('source-5');
  });

  it('filters history by file identity', () => {
    save({ fileId: 'a' });
    save({ fileId: 'b' });

    expect(listRevisions('project-a', 'a'))
      .toHaveLength(1);

    expect(listRevisions('project-a', 'missing'))
      .toEqual([]);
  });
});

describe('Batch 16.4.3C2 - Safe history modification', () => {
  it('deletes only the requested revision', () => {
    const first = save().revision;
    const second = save().revision;

    expect(deleteRevision(
      'project-a',
      first.id
    ).ok).toBe(true);

    expect(listRevisions('project-a'))
      .toEqual([second]);
  });

  it('reports nonexistent revisions explicitly', () => {
    const original = save().revision;

    const result = deleteRevision(
      'project-a',
      'missing'
    );

    expect(result.ok).toBe(false);
    expect(result.error).toBe('Revision not found.');

    expect(listRevisions('project-a'))
      .toEqual([original]);
  });

  it('prunes history to the requested retention count', () => {
    for (let i = 0; i < 8; i += 1) {
      save({ content: `source-${i}` });
    }

    expect(pruneProjectHistory('project-a', 3).ok)
      .toBe(true);

    expect(
      listRevisions('project-a').map(r => r.content)
    ).toEqual([
      'source-7',
      'source-6',
      'source-5',
    ]);
  });

  it.each([
    -1,
    1.5,
    NaN,
    Infinity,
    null,
    '3',
    31,
  ])('rejects invalid retention counts', keepCount => {
    save();
    save();

    const before = localStorage.getItem(key());

    const result = pruneProjectHistory(
      'project-a',
      keepCount
    );

    expect(result.ok).toBe(false);

    expect(localStorage.getItem(key())).toBe(before);
  });

  it('supports explicitly clearing one projects history', () => {
    save();
    save({ projectId: 'project-b' });

    expect(pruneProjectHistory('project-a', 0).ok)
      .toBe(true);

    expect(listRevisions('project-a')).toEqual([]);

    expect(listRevisions('project-b'))
      .toHaveLength(1);
  });

  it('does not modify another projects history when pruning', () => {
    save();
    save({ projectId: 'project-b' });

    const before = listRevisions('project-b');

    pruneProjectHistory('project-a', 0);

    expect(listRevisions('project-b')).toEqual(before);
  });
});

describe('Batch 16.4.3C2 - Malformed storage handling', () => {
  it.each([
    'null',
    '[]',
    'false',
    '42',
    '{broken-json',
  ])('handles malformed history stores', raw => {
    localStorage.setItem(key(), raw);

    expect(listRevisions('project-a')).toEqual([]);
  });

  it('filters malformed revision records', () => {
    const valid = save().revision;

    localStorage.setItem(key(), JSON.stringify({
      'project-a': [
        null,
        false,
        {},
        [],
        valid,
      ],
    }));

    expect(listRevisions('project-a'))
      .toEqual([valid]);
  });

  it('rejects mismatched project identities', () => {
    const revision = save().revision;

    localStorage.setItem(key(), JSON.stringify({
      'project-a': [{
        ...revision,
        projectId: 'project-b',
      }],
    }));

    expect(listRevisions('project-a')).toEqual([]);
  });

  it('filters duplicate revision identifiers', () => {
    const revision = save().revision;

    localStorage.setItem(key(), JSON.stringify({
      'project-a': [revision, revision],
    }));

    expect(listRevisions('project-a'))
      .toEqual([revision]);
  });

  it('filters invalid checkpoint timestamps', () => {
    const revision = save().revision;

    localStorage.setItem(key(), JSON.stringify({
      'project-a': [{
        ...revision,
        createdAt: 'invalid-date',
      }],
    }));

    expect(listRevisions('project-a')).toEqual([]);
  });

  it.each(['__proto__', 'constructor', 'toString'])(
    'supports project identities matching inherited properties',
    projectId => {
      const result = save({ projectId });

      expect(result.ok).toBe(true);

      expect(listRevisions(projectId))
        .toEqual([result.revision]);
    }
  );
});

describe('Batch 16.4.3C2 - Failure and account isolation', () => {
  it('reports failed checkpoint writes without replacing history', () => {
    save();

    const before = localStorage.getItem(key());

    vi.spyOn(Storage.prototype, 'setItem')
      .mockImplementation(() => {
        throw new Error('Synthetic quota failure');
      });

    const result = save({
      content: 'unsaved checkpoint',
    });

    expect(result.ok).toBe(false);
    expect(result.revision).toBeNull();

    expect(localStorage.getItem(key())).toBe(before);
  });

  it('preserves history when deletion fails', () => {
    const revision = save().revision;

    vi.spyOn(Storage.prototype, 'setItem')
      .mockImplementation(() => {
        throw new Error('Synthetic storage failure');
      });

    expect(deleteRevision(
      'project-a',
      revision.id
    ).ok).toBe(false);

    expect(listRevisions('project-a'))
      .toEqual([revision]);
  });

  it('preserves history when pruning fails', () => {
    save();
    save();

    const before = listRevisions('project-a');

    vi.spyOn(Storage.prototype, 'setItem')
      .mockImplementation(() => {
        throw new Error('Synthetic storage failure');
      });

    expect(pruneProjectHistory('project-a', 0).ok)
      .toBe(false);

    expect(listRevisions('project-a')).toEqual(before);
  });

  it('isolates identical project IDs across accounts', () => {
    save({ content: 'private-account-a' });

    setActiveAccountScope('history-account-b');

    expect(listRevisions('project-a')).toEqual([]);

    save({ content: 'private-account-b' });

    setActiveAccountScope(ACCOUNT);

    expect(listRevisions('project-a')[0].content)
      .toBe('private-account-a');
  });

  it('clears only the active accounts history', () => {
    save();

    setActiveAccountScope('history-account-b');

    save();

    expect(clearAllVersionHistory()).toBe(true);

    expect(listRevisions('project-a')).toEqual([]);

    setActiveAccountScope(ACCOUNT);

    expect(listRevisions('project-a'))
      .toHaveLength(1);
  });

  it('reports failure when clearing history', () => {
    save();

    vi.spyOn(Storage.prototype, 'removeItem')
      .mockImplementation(() => {
        throw new Error('Synthetic storage failure');
      });

    expect(clearAllVersionHistory()).toBe(false);

    expect(listRevisions('project-a'))
      .toHaveLength(1);
  });

  it('exports complete history for the requested project', () => {
    const first = save().revision;
    const second = save().revision;

    save({
      projectId: 'project-b',
      content: 'OTHER_PROJECT_SENTINEL',
    });

    const exported = exportProjectHistoryJson(
      'project-a'
    );

    const parsed = JSON.parse(exported);

    expect(parsed.algolensVersionHistory).toBe(1);

    expect(parsed.projectId).toBe('project-a');

    expect(parsed.revisions)
      .toEqual([second, first]);

    expect(exported)
      .not.toContain('OTHER_PROJECT_SENTINEL');
  });
});