import {
  describe,
  it,
  expect,
} from 'vitest';

import {
  prepareRecoveredProject,
} from '../offline/recoveryProject.js';

import {
  PROJECT_LIMITS,
} from '../codestudio/projectStorage.js';

function snapshot(overrides = {}) {
  return {
    snapshotVersion: 2,
    projectId: 'original-project',
    name: 'Original Project',
    version: 2,
    rawInput: '21',
    snapshotAt: '2026-12-14T00:00:00.000Z',
    activeFileId: 'main',
    entryFileId: 'main',
    openFileIds: ['main'],
    files: [{
      id: 'main',
      name: 'main.js',
      language: 'js-subset',
      content: 'console.log(INPUT * 2);',
      reference: {
        algorithmId: 'linear-search',
        title: 'Reference',
        language: 'javascript',
        originalSource: 'console.log(42);',
        kind: 'curriculum',
      },
    }],
    testCases: [{
      id: 'test-1',
      name: 'Expected output',
      stdin: '21',
      expectedOutput: '42',
      comparisonMode: 'exact',
      tolerance: 0,
      selected: true,
    }],
    ...overrides,
  };
}

function recover(input = snapshot(), original = null) {
  return prepareRecoveredProject(
    input,
    original,
    { projectId: 'recovered-copy' }
  );
}

describe('Batch 16.4.3C32A - Recovery preparation', () => {
  it('creates a separate project identity', () => {
    const original = snapshot();

    const result = recover(original);

    expect(result.ok).toBe(true);

    expect(result.project.id)
      .toBe('recovered-copy');

    expect(result.project.id)
      .not.toBe(original.projectId);

    expect(result.project.name)
      .toBe('Original Project (Recovered)');
  });

  it('preserves complete source and project metadata', () => {
    const original = snapshot();

    const result = recover(original);

    expect(result.ok).toBe(true);

    expect(result.project.rawInput)
      .toBe(original.rawInput);

    expect(result.project.activeFileId)
      .toBe(original.activeFileId);

    expect(result.project.entryFileId)
      .toBe(original.entryFileId);

    expect(result.project.openFileIds)
      .toEqual(original.openFileIds);

    expect(result.project.testCases)
      .toEqual(original.testCases);

    expect(result.project.files[0].content)
      .toBe(original.files[0].content);

    expect(result.project.files[0].reference)
      .toEqual(original.files[0].reference);

    expect(result.project.localOnly)
      .toBe(true);
  });

  it('preserves oversized source without truncation', () => {
    const original = snapshot();

    const content =
      'x'.repeat(PROJECT_LIMITS.MAX_FILE_CONTENT + 500) +
      '// Recover the complete ending';

    original.files[0].content = content;

    expect(recover(original).project.files[0].content)
      .toBe(content);
  });

  it('preserves oversized standard input', () => {
    const rawInput = 'x'.repeat(
      PROJECT_LIMITS.MAX_INPUT_SIZE + 100
    );

    const result = recover(snapshot({ rawInput }));

    expect(result.project.rawInput)
      .toBe(rawInput);
  });

  it('preserves Unicode and original line endings', () => {
    const original = snapshot();

    original.files[0].content =
      '// नमस्ते 🌍\r\nconsole.log(42);\n';

    expect(recover(original).project.files[0].content)
      .toBe(original.files[0].content);
  });

  it('does not mutate the supplied recovery snapshot', () => {
    const original = snapshot();
    const before = JSON.stringify(original);

    recover(original);

    expect(JSON.stringify(original)).toBe(before);
  });

  it('creates independent file and test case objects', () => {
    const original = snapshot();

    const result = recover(original);

    result.project.files[0].content = 'changed';
    result.project.files[0].reference.title = 'changed';
    result.project.testCases[0].expectedOutput = 'changed';

    expect(original.files[0].content)
      .toBe('console.log(INPUT * 2);');

    expect(original.files[0].reference.title)
      .toBe('Reference');

    expect(original.testCases[0].expectedOutput)
      .toBe('42');
  });

  it('repairs missing active file references', () => {
    const result = recover(snapshot({
      activeFileId: 'missing',
    }));

    expect(result.project.activeFileId)
      .toBe('main');
  });

  it('removes invalid and duplicate open tabs', () => {
    const result = recover(snapshot({
      openFileIds: ['main', 'main', 'missing'],
    }));

    expect(result.project.openFileIds)
      .toEqual(['main']);
  });

  it('ensures the active file is an open tab', () => {
    const result = recover(snapshot({
      openFileIds: [],
    }));

    expect(result.project.openFileIds)
      .toEqual(['main']);
  });

  it('repairs invalid entrypoint references', () => {
    const result = recover(snapshot({
      entryFileId: 'missing',
    }));

    expect(result.project.entryFileId)
      .toBe('main');
  });

  it('prevents header files from becoming entrypoints', () => {
    const result = recover(snapshot({
      files: [
        { id: 'h', name: 'defs.h', content: '' },
        { id: 'main', name: 'main.c', content: '' },
      ],
      entryFileId: 'h',
    }));

    expect(result.project.entryFileId)
      .toBe('main');
  });

  it('clears entrypoint if only headers exist', () => {
    const result = recover(snapshot({
      files: [{
        id: 'h',
        name: 'defs.hpp',
        content: '',
      }],
      entryFileId: 'h',
    }));

    expect(result.project.entryFileId)
      .toBeNull();
  });

  it('preserves explicit empty test inventories', () => {
    const original = {
      id: 'original-project',
      testCases: [{ id: 'previous-test' }],
    };

    const result = recover(
      snapshot({ testCases: [] }),
      original
    );

    expect(result.project.testCases)
      .toEqual([]);
  });

  it('uses matching original metadata for legacy snapshots', () => {
    const current = snapshot();

    const original = {
      ...current,
      id: current.projectId,
    };

    const legacy = {
      projectId: current.projectId,
      name: current.name,
      snapshotAt: current.snapshotAt,
      files: [{
        id: 'main',
        name: 'main.js',
        language: 'js-subset',
        content: 'legacy unsaved source',
      }],
    };

    const result = recover(legacy, original);

    expect(result.project.files[0].content)
      .toBe('legacy unsaved source');

    expect(result.project.files[0].reference)
      .toEqual(original.files[0].reference);

    expect(result.project.testCases)
      .toEqual(original.testCases);
  });

  it('does not borrow metadata from an unrelated project', () => {
    const legacy = {
      projectId: 'original-project',
      files: [{
        id: 'main',
        name: 'main.js',
        content: '',
      }],
    };

    const result = recover(legacy, {
      id: 'different-project',
      testCases: [{ id: 'private-test' }],
      files: snapshot().files,
    });

    expect(result.project.testCases)
      .toEqual([]);

    expect(result.project.files[0].reference)
      .toBeNull();
  });

  it('preserves an explicit null source reference', () => {
    const original = {
      id: 'original-project',
      files: snapshot().files,
    };

    const current = snapshot();

    current.files[0].reference = null;

    expect(
      recover(current, original)
        .project.files[0].reference
    ).toBeNull();
  });

  it('keeps recovered project names within the storage limit', () => {
    const result = recover(snapshot({
      name: 'x'.repeat(200),
    }));

    expect(result.project.name.length)
      .toBeLessThanOrEqual(
        PROJECT_LIMITS.MAX_PROJECT_NAME
      );

    expect(result.project.name)
      .toMatch(/\(Recovered\)$/);
  });

  it.each([null, false, [], {}, { projectId: '' }])(
    'rejects malformed snapshots',
    input => {
      expect(recover(input).ok).toBe(false);
    }
  );

  it('rejects empty file inventories', () => {
    expect(recover(snapshot({
      files: [],
    })).ok).toBe(false);
  });

  it.each([
    null,
    {},
    { id: '', name: 'main.js', content: '' },
    { id: 'main', name: 'main.js', content: 42 },
  ])('rejects malformed source records', file => {
    expect(recover(snapshot({
      files: [file],
    })).ok).toBe(false);
  });

  it('rejects duplicate file identifiers', () => {
    const original = snapshot();

    original.files.push({
      ...original.files[0],
      name: 'duplicate.js',
    });

    expect(recover(original).ok).toBe(false);
  });

  it('rejects malformed test records', () => {
    expect(recover(snapshot({
      testCases: [null],
    })).ok).toBe(false);
  });

  it('rejects a recovered copy using the original project identity', () => {
    expect(prepareRecoveredProject(
      snapshot(),
      null,
      { projectId: 'original-project' }
    ).ok).toBe(false);
  });

  it('rejects missing recovered project identity', () => {
    expect(prepareRecoveredProject(
      snapshot()
    ).ok).toBe(false);
  });

  it('does not include unrelated project properties', () => {
    const original = snapshot({
      unrelated: 'DO_NOT_COPY_SENTINEL',
    });

    original.files[0].unrelated =
      'DO_NOT_COPY_SENTINEL';

    expect(JSON.stringify(recover(original)))
      .not.toContain('DO_NOT_COPY_SENTINEL');
  });
});