import {
  describe,
  it,
  expect,
  beforeEach,
  afterEach,
} from 'vitest';

import {
  PROJECT_LIMITS,
  MAX_PROJECT_IMPORT_BYTES,
  createProject,
  listProjects,
  saveProjectWithStatus,
  createFileInProject,
  duplicateFileInProject,
  deleteFileInProject,
  renameFileInProjectWithStatus,
  resolveProjectEntrypoint,
  inferLanguageFromFilename,
  importProjectBundle,
  exportProjectBundle,
} from '../codestudio/projectStorage.js';

import {
  setActiveAccountScope,
} from '../services/storageService.js';

function candidate(overrides = {}) {
  return {
    name: 'Imported Project',
    rawInput: '',
    files: [{
      id: 'main',
      name: 'main.js',
      content: 'console.log(42);',
    }],
    ...overrides,
  };
}

function importCandidate(overrides = {}) {
  return importProjectBundle(
    JSON.stringify(candidate(overrides))
  ).project;
}

const testCase = {
  id: 'template-test',
  name: 'Expected output',
  stdin: '21',
  expectedOutput: '42',
  comparisonMode: 'exact',
  tolerance: 0,
  selected: false,
};

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  setActiveAccountScope('p0831-project-integrity');
});

afterEach(() => {
  setActiveAccountScope(null);
});

describe('Batch 16.4.3A - Template and tab integrity', () => {
  it('preserves template test cases in memory and storage', () => {
    const result = createProject({
      ...candidate(),
      testCases: [testCase],
    });

    expect(result.ok).toBe(true);
    expect(result.project.testCases).toEqual([testCase]);

    expect(
      listProjects().find(p => p.id === result.project.id)
        .testCases
    ).toEqual([testCase]);
  });

  it('does not share mutable template test objects', () => {
    const result = createProject({
      ...candidate(),
      testCases: [{ ...testCase }],
    });

    result.project.testCases[0].expectedOutput = 'changed';

    const persisted = listProjects().find(
      p => p.id === result.project.id
    );

    expect(persisted.testCases[0].expectedOutput).toBe('42');
  });

  it('includes the active file in the open tab inventory', () => {
    const project = importCandidate({
      files: [
        { id: 'a', name: 'a.js', content: 'a' },
        { id: 'b', name: 'b.js', content: 'b' },
      ],
      activeFileId: 'b',
      openFileIds: ['a'],
    });

    expect(project.activeFileId).toBe('b');
    expect(project.openFileIds).toEqual(['a', 'b']);
  });

  it('removes duplicate and nonexistent open tab IDs', () => {
    const project = importCandidate({
      activeFileId: 'main',
      openFileIds: ['main', 'main', 'missing'],
    });

    expect(project.openFileIds).toEqual(['main']);
  });
});

describe('Batch 16.4.3A - Filename and entrypoint integrity', () => {
  it('does not resolve inherited object names as languages', () => {
    for (const extension of [
      'constructor', '__proto__', 'prototype', 'toString',
    ]) {
      expect(
        inferLanguageFromFilename(`file.${extension}`)
      ).toBe('js-subset');
    }
  });

  it('preserves extensions when resolving maximum-length collisions', () => {
    const name = 'x'.repeat(61) + '.js';

    const { project } = createProject({
      files: [{ id: 'main', name, content: 'original' }],
    });

    const result = createFileInProject(project, { name });

    expect(result.error).toBeNull();
    expect(result.file.name.length).toBeLessThanOrEqual(64);
    expect(result.file.name).toMatch(/_1\.js$/);
    expect(result.file.name).not.toBe(name);
  });

  it('preserves extensions when duplicating maximum-length files', () => {
    const { project } = createProject({
      files: [{
        id: 'main',
        name: 'x'.repeat(61) + '.py',
        content: 'print(42)',
      }],
    });

    const result = duplicateFileInProject(project, 'main');

    expect(result.file.name).toMatch(/_copy\.py$/);
    expect(result.file.name.length).toBeLessThanOrEqual(64);
    expect(result.file.language).toBe('python');
    expect(result.file.content).toBe('print(42)');
  });

  it('generates unique bounded names across repeated duplicates', () => {
    const { project } = createProject({
      files: [{
        id: 'main',
        name: 'x'.repeat(61) + '.js',
        content: 'source',
      }],
    });

    let current = project;

    for (let i = 0; i < 10; i += 1) {
      const result = duplicateFileInProject(current, 'main');

      expect(result.error).toBeNull();
      current = result.project;
    }

    const names = current.files.map(f => f.name.toLowerCase());

    expect(new Set(names).size).toBe(11);
    expect(names.every(n => n.length <= 64)).toBe(true);
    expect(names.every(n => n.endsWith('.js'))).toBe(true);
  });

  it('repairs the entrypoint immediately after deleting it', () => {
    const project = importCandidate({
      files: [
        { id: 'main', name: 'main.c', content: '' },
        { id: 'header', name: 'defs.h', content: '' },
        { id: 'other', name: 'other.c', content: '' },
      ],
      entryFileId: 'main',
    });

    const next = deleteFileInProject(project, 'main');

    expect(next.entryFileId).toBe('other');
    expect(resolveProjectEntrypoint(next).entryFile.id)
      .toBe('other');
  });

  it('clears the entrypoint when only headers remain', () => {
    const project = importCandidate({
      files: [
        { id: 'main', name: 'main.c', content: '' },
        { id: 'header', name: 'defs.h', content: '' },
      ],
      entryFileId: 'main',
    });

    const next = deleteFileInProject(project, 'main');

    expect(next.entryFileId).toBeNull();
    expect(resolveProjectEntrypoint(next).valid).toBe(false);
  });

  it('does not mutate a project when deleting a missing file', () => {
    const project = listProjects()[0];

    expect(deleteFileInProject(project, 'missing'))
      .toBe(project);
  });

  it('repairs entrypoint when renamed to a header', () => {
    const project = importCandidate({
      files: [
        { id: 'main', name: 'main.c', content: '' },
        { id: 'other', name: 'other.c', content: '' },
      ],
      entryFileId: 'main',
    });

    const next = renameFileInProjectWithStatus(
      project, 'main', 'main.h'
    );

    expect(next.ok).toBe(true);
    expect(next.project.entryFileId).toBe('other');
  });

  it('reports missing-file rename failure explicitly', () => {
    const project = listProjects()[0];

    const result = renameFileInProjectWithStatus(
      project, 'missing', 'new.js'
    );

    expect(result.ok).toBe(false);
    expect(result.project).toBe(project);
    expect(result.error).toBe('File not found.');
  });

  it('rejects entrypoint references from another project', () => {
    const project = {
      files: [
        { id: 'local', name: 'main.c', content: '' },
      ],
      entryFileId: null,
    };

    const external = {
      id: 'external',
      name: 'outside.c',
      content: '',
    };

    expect(resolveProjectEntrypoint(project, external).entryFile)
      .toBe(project.files[0]);
  });
});

describe('Batch 16.4.3A - Strict import validation', () => {
  function expectRejected(overrides, message) {
    const before = listProjects();

    expect(() => importCandidate(overrides)).toThrow(message);

    expect(listProjects()).toEqual(before);
  }

  it('rejects empty file inventories', () => {
    expectRejected({ files: [] }, /file count/);
  });

  it('rejects overflowing file inventories', () => {
    const files = Array.from({
      length: PROJECT_LIMITS.MAX_FILES_PER_PROJECT + 1,
    }, (_, i) => ({
      id: `f-${i}`,
      name: `file-${i}.js`,
      content: '',
    }));

    expectRejected({ files }, /file count/);
  });

  it.each([
    null,
    [],
    { name: '', content: '' },
    { name: 'main.js', content: 42 },
    { name: 'main.js' },
  ])('rejects malformed imported file records', file => {
    expectRejected({ files: [file] }, /Invalid imported source/);
  });

  it.each([
    '../main.js',
    'folder/main.js',
    'folder\\main.js',
    'invalid:name.js',
    'file\u0000.js',
    ' main.js',
    '.',
    '..',
    'x'.repeat(65),
  ])('rejects invalid imported filename %s', name => {
    expectRejected({
      files: [{ id: 'main', name, content: '' }],
    }, /Invalid imported filename/);
  });

  it('rejects case-insensitive duplicate filenames', () => {
    expectRejected({
      files: [
        { id: 'a', name: 'main.js', content: 'a' },
        { id: 'b', name: 'MAIN.JS', content: 'b' },
      ],
    }, /Duplicate imported filename/);
  });

  it('rejects duplicate file identifiers', () => {
    expectRejected({
      files: [
        { id: 'a', name: 'a.js', content: 'a' },
        { id: 'a', name: 'b.js', content: 'b' },
      ],
    }, /Duplicate imported file ID/);
  });

  it('rejects oversized canonical reference copies', () => {
    expectRejected({
      files: [{
        id: 'main',
        name: 'main.js',
        content: '',
        reference: {
          originalSource: 'x'.repeat(
            PROJECT_LIMITS.MAX_FILE_CONTENT + 1
          ),
        },
      }],
    }, /file content limit/);
  });

  it('rejects non-array test inventories', () => {
    expectRejected(
      { testCases: {} },
      /Invalid imported test case inventory/
    );
  });

  it('rejects overflowing test inventories', () => {
    expectRejected({
      testCases: Array.from({ length: 51 }, (_, i) => ({
        ...testCase,
        id: `tc-${i}`,
      })),
    }, /50-test-case limit/);
  });

  it.each([null, false, [], 42])(
    'rejects malformed test records',
    tc => {
      expectRejected(
        { testCases: [tc] },
        /Invalid imported test case/
      );
    }
  );

  it('rejects duplicate test identifiers', () => {
    expectRejected({
      testCases: [testCase, testCase],
    }, /Duplicate imported test case ID/);
  });

  it('rejects oversized test input', () => {
    expectRejected({
      testCases: [{
        ...testCase,
        stdin: 'x'.repeat(
          PROJECT_LIMITS.MAX_INPUT_SIZE + 1
        ),
      }],
    }, /test case exceeds content limits/);
  });

  it('rejects oversized expected output', () => {
    expectRejected({
      testCases: [{
        ...testCase,
        expectedOutput: 'x'.repeat(
          PROJECT_LIMITS.MAX_FILE_CONTENT + 1
        ),
      }],
    }, /test case exceeds content limits/);
  });

  it('rejects oversized raw bundles before parsing', () => {
    const before = listProjects();

    expect(() => importProjectBundle(
      'x'.repeat(MAX_PROJECT_IMPORT_BYTES + 1)
    )).toThrow(/16 MiB size limit/);

    expect(listProjects()).toEqual(before);
  });
});

describe('Batch 16.4.3A - Lossless valid round trips', () => {
  it('preserves a full-length project name', () => {
    const name = 'x'.repeat(PROJECT_LIMITS.MAX_PROJECT_NAME);

    expect(importCandidate({ name }).name).toBe(name);
  });

  it('preserves source, references, input, test cases and entrypoints', () => {
    const project = importCandidate({
      name: 'Round Trip Integrity',
      rawInput: '21',
      files: [
        {
          id: 'main',
          name: 'main.js',
          content: 'console.log(INPUT * 2);\n',
          reference: {
            algorithmId: 'linear-search',
            language: 'javascript',
            title: 'Reference',
            originalSource: 'console.log(42);\n',
            kind: 'curriculum',
          },
        },
        {
          id: 'notes',
          name: 'notes.js',
          content: '// Keep this exact text\n',
        },
      ],
      entryFileId: 'main',
      activeFileId: 'notes',
      openFileIds: ['main', 'notes'],
      testCases: [testCase],
    });

    const restored = importProjectBundle(
      exportProjectBundle(project)
    ).project;

    expect(restored.id).not.toBe(project.id);

    for (const field of [
      'name',
      'rawInput',
      'files',
      'entryFileId',
      'activeFileId',
      'openFileIds',
      'testCases',
    ]) {
      expect(restored[field]).toEqual(project[field]);
    }
  });

  it('keeps entrypoint repairs after saving and reloading', () => {
    const project = importCandidate({
      files: [
        { id: 'a', name: 'a.c', content: '' },
        { id: 'b', name: 'b.c', content: '' },
      ],
      entryFileId: 'a',
    });

    const next = deleteFileInProject(project, 'a');

    expect(saveProjectWithStatus(next).ok).toBe(true);

    expect(
      listProjects().find(p => p.id === project.id)
        .entryFileId
    ).toBe('b');
  });
});
