import {
  describe,
  it,
  expect,
  beforeEach,
  afterEach,
  vi,
} from 'vitest';

import {
  PROJECT_LIMITS,
  createProject,
  listProjects,
  saveProjectWithStatus,
  deleteProject,
  deleteProjectWithStatus,
  exportProjectBundle,
  importProjectBundle,
} from '../codestudio/projectStorage.js';

import {
  setActiveAccountScope,
} from '../services/storageService.js';

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  setActiveAccountScope('p0831-persistence-integrity');
});

afterEach(() => {
  vi.restoreAllMocks();
  setActiveAccountScope(null);
});

function makeProject() {
  const result = createProject({
    name: 'Persistence Test',
    files: [{
      id: 'main',
      name: 'main.js',
      content: 'console.log(42);',
    }],
  });

  expect(result.ok).toBe(true);

  return result.project;
}

function expectRejectedSave(project, message) {
  const before = listProjects();
  const result = saveProjectWithStatus(project);

  expect(result.ok).toBe(false);
  expect(result.error).toMatch(message);
  expect(listProjects()).toEqual(before);
}

describe('Batch 16.4.3B1 - Lossless save validation', () => {
  it.each([null, undefined, false, [], {}])(
    'rejects invalid project records',
    project => {
      expectRejectedSave(project, /invalid/i);
    }
  );

  it('rejects empty source inventories', () => {
    const project = makeProject();

    expectRejectedSave(
      { ...project, files: [] },
      /invalid/i
    );
  });

  it('rejects overflowing source inventories', () => {
    const project = makeProject();

    const files = Array.from({
      length: PROJECT_LIMITS.MAX_FILES_PER_PROJECT + 1,
    }, (_, i) => ({
      id: `file-${i}`,
      name: `file-${i}.js`,
      content: '',
    }));

    expectRejectedSave(
      { ...project, files },
      /file count limit/i
    );
  });

  it('rejects oversized source without modifying persisted code', () => {
    const project = makeProject();

    const oversized = 'x'.repeat(
      PROJECT_LIMITS.MAX_FILE_CONTENT + 1
    );

    expectRejectedSave({
      ...project,
      files: [{
        ...project.files[0],
        content: oversized,
      }],
    }, /source content exceeds/i);

    expect(
      listProjects().find(p => p.id === project.id)
        .files[0].content
    ).toBe('console.log(42);');
  });

  it('accepts source exactly at the supported limit', () => {
    const project = makeProject();

    const source = 'x'.repeat(
      PROJECT_LIMITS.MAX_FILE_CONTENT
    );

    const result = saveProjectWithStatus({
      ...project,
      files: [{
        ...project.files[0],
        content: source,
      }],
    });

    expect(result.ok).toBe(true);

    expect(
      listProjects().find(p => p.id === project.id)
        .files[0].content
    ).toBe(source);
  });

  it('rejects oversized standard input', () => {
    const project = makeProject();

    expectRejectedSave({
      ...project,
      rawInput: 'x'.repeat(
        PROJECT_LIMITS.MAX_INPUT_SIZE + 1
      ),
    }, /input exceeds/i);
  });

  it('rejects oversized original-source references', () => {
    const project = makeProject();

    expectRejectedSave({
      ...project,
      files: [{
        ...project.files[0],
        reference: {
          originalSource: 'x'.repeat(
            PROJECT_LIMITS.MAX_FILE_CONTENT + 1
          ),
        },
      }],
    }, /source content exceeds/i);
  });

  it('rejects duplicate file IDs', () => {
    const project = makeProject();

    expectRejectedSave({
      ...project,
      files: [
        project.files[0],
        {
          ...project.files[0],
          name: 'second.js',
        },
      ],
    }, /duplicate file identifiers/i);
  });

  it('rejects case-insensitive duplicate filenames', () => {
    const project = makeProject();

    expectRejectedSave({
      ...project,
      files: [
        project.files[0],
        {
          id: 'other',
          name: 'MAIN.JS',
          content: 'second source',
        },
      ],
    }, /duplicate filenames/i);
  });

  it.each([
    null,
    false,
    [],
    { name: 'main.js', content: '' },
    { id: 'main', name: '', content: '' },
    { id: 'main', name: 'main.js', content: 42 },
  ])('rejects malformed source file records', file => {
    const project = makeProject();

    expectRejectedSave({
      ...project,
      files: [file],
    }, /invalid source file/i);
  });

  it('rejects a non-array test inventory', () => {
    expectRejectedSave({
      ...makeProject(),
      testCases: {},
    }, /invalid test case inventory/i);
  });

  it('rejects too many test cases', () => {
    expectRejectedSave({
      ...makeProject(),
      testCases: Array.from(
        { length: 51 },
        (_, i) => ({ id: `tc-${i}` })
      ),
    }, /50-test-case limit/i);
  });

  it.each([null, false, [], 42])(
    'rejects malformed test case records',
    tc => {
      expectRejectedSave({
        ...makeProject(),
        testCases: [tc],
      }, /invalid test case/i);
    }
  );

  it('rejects duplicate test case IDs', () => {
    expectRejectedSave({
      ...makeProject(),
      testCases: [
        { id: 'duplicate' },
        { id: 'duplicate' },
      ],
    }, /duplicate test case identifiers/i);
  });

  it('rejects oversized test input', () => {
    expectRejectedSave({
      ...makeProject(),
      testCases: [{
        id: 'test',
        stdin: 'x'.repeat(
          PROJECT_LIMITS.MAX_INPUT_SIZE + 1
        ),
      }],
    }, /test case content exceeds/i);
  });

  it('rejects oversized expected output', () => {
    expectRejectedSave({
      ...makeProject(),
      testCases: [{
        id: 'test',
        expectedOutput: 'x'.repeat(
          PROJECT_LIMITS.MAX_FILE_CONTENT + 1
        ),
      }],
    }, /test case content exceeds/i);
  });

  it('reports storage quota failure without modifying saved code', () => {
    const project = makeProject();
    const before = listProjects();

    vi.spyOn(Storage.prototype, 'setItem')
      .mockImplementation(() => {
        throw new DOMException(
          'Synthetic quota error',
          'QuotaExceededError'
        );
      });

    const result = saveProjectWithStatus({
      ...project,
      files: [{
        ...project.files[0],
        content: 'unsaved source',
      }],
    });

    expect(result.ok).toBe(false);
    expect(result.error).toMatch(/quota exceeded/i);
    expect(listProjects()).toEqual(before);

    expect(
      result.projects.find(p => p.id === project.id)
        .files[0].content
    ).toBe('unsaved source');
  });
});

describe('Batch 16.4.3B1 - Recovery export integrity', () => {
  it('exports oversized unsaved source without truncation', () => {
    const project = makeProject();

    const source = 'x'.repeat(
      PROJECT_LIMITS.MAX_FILE_CONTENT + 100
    ) + '// Important unsaved ending';

    const bundle = JSON.parse(exportProjectBundle({
      ...project,
      files: [{
        ...project.files[0],
        content: source,
      }],
    }));

    expect(bundle.recoveryExport).toBe(true);
    expect(bundle.validationError)
      .toMatch(/source content exceeds/i);

    expect(bundle.project.files[0].content).toBe(source);
  });

  it('preserves oversized standard input during export', () => {
    const rawInput = 'x'.repeat(
      PROJECT_LIMITS.MAX_INPUT_SIZE + 20
    );

    const bundle = JSON.parse(exportProjectBundle({
      ...makeProject(),
      rawInput,
    }));

    expect(bundle.recoveryExport).toBe(true);
    expect(bundle.project.rawInput).toBe(rawInput);
  });

  it('preserves oversized test output during export', () => {
    const expectedOutput = 'x'.repeat(
      PROJECT_LIMITS.MAX_FILE_CONTENT + 20
    );

    const bundle = JSON.parse(exportProjectBundle({
      ...makeProject(),
      testCases: [{
        id: 'test',
        expectedOutput,
      }],
    }));

    expect(bundle.recoveryExport).toBe(true);

    expect(bundle.project.testCases[0].expectedOutput)
      .toBe(expectedOutput);
  });

  it('preserves oversized original source during export', () => {
    const project = makeProject();

    const originalSource = 'x'.repeat(
      PROJECT_LIMITS.MAX_FILE_CONTENT + 100
    );

    const bundle = JSON.parse(exportProjectBundle({
      ...project,
      files: [{
        ...project.files[0],
        reference: {
          originalSource,
        },
      }],
    }));

    expect(bundle.recoveryExport).toBe(true);

    expect(
      bundle.project.files[0].reference.originalSource
    ).toBe(originalSource);
  });

  it('does not include unrelated application fields in exports', () => {
    const project = makeProject();

    const exported = exportProjectBundle({
      ...project,
      unrelatedField: 'DO_NOT_EXPORT_TEST_SENTINEL',
      files: [{
        ...project.files[0],
        unrelatedField: 'DO_NOT_EXPORT_TEST_SENTINEL',
      }],
    });

    expect(exported)
      .not.toContain('DO_NOT_EXPORT_TEST_SENTINEL');
  });

  it('produces importable bundles for valid saved projects', () => {
    const project = makeProject();

    const exported = exportProjectBundle(project);
    const parsed = JSON.parse(exported);

    expect(parsed.recoveryExport).toBeUndefined();

    const restored = importProjectBundle(exported).project;

    expect(restored.id).not.toBe(project.id);
    expect(restored.files).toEqual(project.files);
    expect(restored.rawInput).toBe(project.rawInput);
  });

  it('does not bypass import limits for recovery exports', () => {
    const project = makeProject();

    const exported = exportProjectBundle({
      ...project,
      files: [{
        ...project.files[0],
        content: 'x'.repeat(
          PROJECT_LIMITS.MAX_FILE_CONTENT + 1
        ),
      }],
    });

    const before = listProjects();

    expect(() => importProjectBundle(exported))
      .toThrow(/file content limit/i);

    expect(listProjects()).toEqual(before);
  });

  it('rejects invalid project export requests', () => {
    expect(() => exportProjectBundle(null))
      .toThrow(/invalid project data/i);

    expect(() => exportProjectBundle({}))
      .toThrow(/invalid project data/i);
  });
});

describe('Batch 16.4.3B1 - Deletion persistence integrity', () => {
  it('reports successful deletion', () => {
    const project = makeProject();

    const result = deleteProjectWithStatus(project.id);

    expect(result.ok).toBe(true);

    expect(
      listProjects().some(p => p.id === project.id)
    ).toBe(false);
  });

  it('preserves stored inventory when deletion fails', () => {
    const project = makeProject();
    const before = listProjects();

    vi.spyOn(Storage.prototype, 'setItem')
      .mockImplementation(() => {
        throw new DOMException(
          'Synthetic quota error',
          'QuotaExceededError'
        );
      });

    const result = deleteProjectWithStatus(project.id);

    expect(result.ok).toBe(false);
    expect(result.projects).toEqual(before);
    expect(listProjects()).toEqual(before);
  });

  it('preserves compatibility with existing deletion callers', () => {
    const project = makeProject();

    const result = deleteProject(project.id);

    expect(Array.isArray(result)).toBe(true);

    expect(result.some(p => p.id === project.id))
      .toBe(false);
  });

  it('returns an explicit error for a nonexistent project', () => {
    const before = listProjects();

    const result = deleteProjectWithStatus('missing');

    expect(result.ok).toBe(false);
    expect(result.error).toBe('Project not found.');
    expect(result.projects).toEqual(before);
  });

  it('preserves starter workspace fallback after deleting the last project', () => {
    const starter = listProjects()[0];

    const result = deleteProjectWithStatus(starter.id);

    expect(result.ok).toBe(true);
    expect(result.projects).toHaveLength(1);
    expect(result.projects[0].files.length)
      .toBeGreaterThan(0);
  });
});
