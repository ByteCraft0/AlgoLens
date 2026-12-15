import {
  describe, it, expect, beforeEach, afterEach, vi,
} from 'vitest';

import {
  PROJECT_LIMITS,
  DEFAULT_STUDIO_PREFS,
  getFilenameExtension,
  getExtensionForLanguage,
  isHeaderFilename,
  hasKnownLanguageExtension,
  inferLanguageFromFilename,
  listProjects,
  createProject,
  saveProjectWithStatus,
  createFileInProject,
  renameFileInProjectWithStatus,
  duplicateFileInProject,
  deleteFileInProject,
  setProjectEntrypoint,
  resolveProjectEntrypoint,
  importProjectBundle,
  exportProjectBundle,
  getStudioPrefs,
  saveStudioPrefs,
  clearAllProjects,
} from '../codestudio/projectStorage.js';

import {
  getAccountScopedStorageKey,
  setActiveAccountScope,
} from '../services/storageService.js';

const ACCOUNT = 'batch16-project-account';

describe('Batch 16.1B - Code Studio project integrity', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    setActiveAccountScope(ACCOUNT);
  });

  afterEach(() => {
    setActiveAccountScope(null);
    vi.restoreAllMocks();
  });

  it('resolves supported file extensions case-insensitively', () => {
    for (const [filename, language] of [
      ['main.C', 'c'],
      ['main.CPP', 'cpp'],
      ['main.cc', 'cpp'],
      ['main.cxx', 'cpp'],
      ['defs.hh', 'cpp'],
      ['defs.hxx', 'cpp'],
      ['main.py', 'python'],
      ['Main.java', 'java'],
      ['main.mjs', 'js-subset'],
    ]) {
      expect(hasKnownLanguageExtension(filename)).toBe(true);
      expect(inferLanguageFromFilename(filename)).toBe(language);
    }

    expect(getFilenameExtension(null)).toBe('');
    expect(getFilenameExtension('.hidden')).toBe('');
    expect(getFilenameExtension('main.')).toBe('');
    expect(getFilenameExtension(' README ')).toBe('');

    expect(hasKnownLanguageExtension('readme.txt')).toBe(false);
    expect(inferLanguageFromFilename('readme.txt')).toBe('js-subset');
  });

  it('assigns default filenames for supported languages', () => {
    expect(getExtensionForLanguage('c')).toBe('.c');
    expect(getExtensionForLanguage('cpp')).toBe('.cpp');
    expect(getExtensionForLanguage('python')).toBe('.py');
    expect(getExtensionForLanguage('java')).toBe('.java');
    expect(getExtensionForLanguage('unknown')).toBe('.js');

    const { project } = createProject({ name: 'Languages' });

    const created = createFileInProject(project, {
      language: 'python',
    });

    expect(created.file.name).toBe('untitled.py');
    expect(created.file.language).toBe('python');
  });

  it('recognizes all supported header extensions', () => {
    for (const name of ['a.h', 'a.hpp', 'a.hh', 'a.HXX']) {
      expect(isHeaderFilename(name)).toBe(true);
    }

    expect(isHeaderFilename('main.cpp')).toBe(false);
    expect(isHeaderFilename('Main.java')).toBe(false);
  });

  it('keeps projects and studio preferences isolated by account', () => {
    const { project } = createProject({ name: 'Private A' });

    saveStudioPrefs({ fontSize: 19 });

    setActiveAccountScope('batch16-project-account-b');

    expect(listProjects().some(p => p.id === project.id))
      .toBe(false);

    expect(getStudioPrefs().fontSize)
      .toBe(DEFAULT_STUDIO_PREFS.fontSize);

    const other = createProject({ name: 'Private B' }).project;

    saveStudioPrefs({ fontSize: 12 });

    setActiveAccountScope(ACCOUNT);

    expect(listProjects().some(p => p.id === project.id))
      .toBe(true);

    expect(listProjects().some(p => p.id === other.id))
      .toBe(false);

    expect(getStudioPrefs().fontSize).toBe(19);
  });

  it('clears only the active account project inventory', () => {
    const first = createProject({ name: 'First' }).project;

    setActiveAccountScope('batch16-clear-account');

    const second = createProject({ name: 'Second' }).project;

    clearAllProjects();

    expect(listProjects().some(p => p.id === second.id))
      .toBe(false);

    setActiveAccountScope(ACCOUNT);

    expect(listProjects().some(p => p.id === first.id))
      .toBe(true);
  });

  it('recovers malformed project inventories', () => {
    const key = getAccountScopedStorageKey(
      'algolens_p07_projects_v2'
    );

    for (const invalid of ['null', '{}', '[null, false, 1]']) {
      localStorage.setItem(key, invalid);

      const projects = listProjects();

      expect(projects).toHaveLength(1);
      expect(projects[0].name).toBe('Starter Workspace');
    }
  });

  it('repairs invalid file references and missing executable entrypoints', () => {
    const key = getAccountScopedStorageKey(
      'algolens_p07_projects_v2'
    );

    localStorage.setItem(key, JSON.stringify([{
      id: 'repair-project',
      files: [
        null,
        {
          id: 'header',
          name: 'defs.h',
          content: '#define X 1',
        },
        {
          id: 'source',
          name: 'main.cpp',
          content: 'int main() {}',
        },
      ],
      activeFileId: 'missing',
      entryFileId: 'header',
      openFileIds: ['missing'],
    }]));

    const project = listProjects()[0];

    expect(project.files).toHaveLength(2);
    expect(project.activeFileId).toBe('header');
    expect(project.openFileIds).toEqual(['header']);
    expect(project.entryFileId).toBe('source');
  });

  it('rejects oversized imports without modifying stored projects', () => {
    const before = listProjects();

    const valid = {
      name: 'Import Candidate',
      rawInput: '',
      files: [{
        id: 'source',
        name: 'main.py',
        content: 'print(42)',
      }],
    };

    expect(() => importProjectBundle(JSON.stringify({
      ...valid,
      rawInput: 'x'.repeat(PROJECT_LIMITS.MAX_INPUT_SIZE + 20),
    }))).toThrow(/input limit/);

    expect(() => importProjectBundle(JSON.stringify({
      ...valid,
      files: [{
        ...valid.files[0],
        content: 'x'.repeat(PROJECT_LIMITS.MAX_FILE_CONTENT + 20),
      }],
    }))).toThrow(/file content limit/);

    expect(listProjects()).toEqual(before);
  });

  it('normalizes supported import metadata without losing source content', () => {
    const { project } = importProjectBundle(JSON.stringify({
      name: 'x'.repeat(100),
      rawInput: 'valid input',
      files: [{
        id: 'source',
        name: 'main.py',
        language: 'invalid',
        content: 'print(42)',
      }],
      testCases: [{
        comparisonMode: 'invalid',
        tolerance: -10,
        selected: false,
      }],
    }));

    expect(project.name.length)
      .toBe(PROJECT_LIMITS.MAX_PROJECT_NAME);

    expect(project.rawInput).toBe('valid input');
    expect(project.files[0].content).toBe('print(42)');
    expect(project.files[0].language).toBe('python');

    expect(project.testCases[0]).toMatchObject({
      comparisonMode: 'trim-trailing',
      tolerance: 0,
      selected: false,
    });
  });


  it('normalizes unsupported studio preferences', () => {
    const key = getAccountScopedStorageKey(
      'algolens_p07_studio_prefs_v1'
    );

    localStorage.setItem(key, JSON.stringify({
      fontSize: 100,
      editorTheme: 'unknown',
      wordWrap: 'invalid',
      explorerWidth: 999,
      inspectorWidth: -1,
      bottomHeight: 999,
      mascotAnimations: false,
      minimap: true,
    }));

    expect(getStudioPrefs()).toMatchObject({
      fontSize: 22,
      editorTheme: 'auto',
      wordWrap: 'off',
      explorerWidth: 360,
      inspectorWidth: 220,
      bottomHeight: 560,
      mascotAnimations: false,
      minimap: true,
    });

    localStorage.setItem(key, '{broken');

    expect(getStudioPrefs()).toEqual(DEFAULT_STUDIO_PREFS);

    localStorage.setItem(key, 'null');

    expect(getStudioPrefs()).toEqual(DEFAULT_STUDIO_PREFS);
  });

  it('updates language on rename while preserving source content', () => {
    const { project } = createProject({
      name: 'Rename',
      files: [{
        id: 'source',
        name: 'main.js',
        language: 'js-subset',
        content: 'original source',
      }],
    });

    const renamed = renameFileInProjectWithStatus(
      project, 'source', 'Main.java'
    );

    expect(renamed.ok).toBe(true);
    expect(renamed.file.language).toBe('java');
    expect(renamed.file.content).toBe('original source');

    const unknownExtension = renameFileInProjectWithStatus(
      renamed.project, 'source', 'notes.txt'
    );

    expect(unknownExtension.file.language).toBe('java');

    expect(project.files[0].name).toBe('main.js');
  });

  it('prevents case-insensitive filename collisions', () => {
    const { project } = createProject({
      files: [{
        id: 'source',
        name: 'main.js',
        content: '',
      }],
    });

    const created = createFileInProject(project, {
      name: 'MAIN.JS',
    });

    expect(created.file.name).toBe('MAIN_1.JS');

    expect(renameFileInProjectWithStatus(
      created.project, created.file.id, 'Main.js'
    ).ok).toBe(false);

    expect(renameFileInProjectWithStatus(
      project, 'missing', 'missing.js'
    ).ok).toBe(false);
  });

  it('duplicates extensionless files without modifying originals', () => {
    const { project } = createProject({
      files: [{
        id: 'notes',
        name: 'README',
        content: 'original content',
      }],
    });

    const copy = duplicateFileInProject(project, 'notes');

    expect(copy.file.name).toBe('README_copy');
    expect(copy.file.content).toBe('original content');
    expect(copy.file.id).not.toBe('notes');
    expect(project.files).toHaveLength(1);
    expect(copy.project.files).toHaveLength(2);
  });

  it('preserves the last file and chooses another active file after deletion', () => {
    const { project } = createProject();

    expect(deleteFileInProject(
      project, project.files[0].id
    )).toBe(project);

    const added = createFileInProject(project, {
      name: 'second.js',
    });

    const removed = deleteFileInProject(
      added.project, added.file.id
    );

    expect(removed.files).toHaveLength(1);
    expect(removed.activeFileId).toBe(project.files[0].id);
    expect(removed.openFileIds).toEqual([project.files[0].id]);
  });

  it('rejects headers and missing files as explicit entrypoints', () => {
    const { project } = createProject({
      files: [
        { id: 'h', name: 'defs.hpp', content: '' },
        { id: 'a', name: 'main.cpp', content: '' },
        { id: 'b', name: 'other.cpp', content: '' },
      ],
    });

    expect(setProjectEntrypoint(project, 'h')).toBe(project);
    expect(setProjectEntrypoint(project, 'missing')).toBe(project);
    expect(setProjectEntrypoint(null, 'a')).toBeNull();

    const updated = setProjectEntrypoint(project, 'b');

    expect(updated.entryFileId).toBe('b');

    expect(resolveProjectEntrypoint(updated).entryFile.id)
      .toBe('b');
  });

  it('uses valid fallback entrypoints when explicit selection is absent', () => {
    const header = { id: 'h', name: 'defs.h' };
    const first = { id: 'a', name: 'main.c' };
    const second = { id: 'b', name: 'other.c' };

    const project = {
      entryFileId: 'missing',
      files: [header, first, second],
    };

    expect(resolveProjectEntrypoint(null).valid).toBe(false);

    expect(resolveProjectEntrypoint(project, second).entryFile)
      .toBe(second);

    expect(resolveProjectEntrypoint(project, header).entryFile)
      .toBe(first);
  });

  it('preserves source and test cases through export/import round trips', () => {
    const { project } = createProject({
      name: 'Round Trip',
      files: [{
        id: 'main',
        name: 'main.py',
        content: 'print(42)',
      }],
    });

    const enriched = {
      ...project,
      testCases: [{
        id: 'test-1',
        name: 'Expected Output',
        stdin: '',
        expectedOutput: '42',
        comparisonMode: 'exact',
        tolerance: 0,
        selected: true,
      }],
    };

    const imported = importProjectBundle(
      exportProjectBundle(enriched)
    ).project;

    expect(imported.id).not.toBe(project.id);
    expect(imported.files[0].content).toBe('print(42)');
    expect(imported.testCases[0]).toEqual(enriched.testCases[0]);
    expect(imported.localOnly).toBe(true);
  });

  it('replaces existing saved projects without duplicating IDs', () => {
    const { project } = createProject({ name: 'Original' });

    const result = saveProjectWithStatus({
      ...project,
      name: 'Updated',
    });

    expect(result.ok).toBe(true);

    const matching = listProjects().filter(
      p => p.id === project.id
    );

    expect(matching).toHaveLength(1);
    expect(matching[0].name).toBe('Updated');
  });
});

describe('Batch 16.1G - Project capacity protection', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    setActiveAccountScope(ACCOUNT);
  });

  afterEach(() => {
    setActiveAccountScope(null);
  });

  function fillInventory() {
    while (listProjects().length < PROJECT_LIMITS.MAX_PROJECTS) {
      const result = createProject({
        name: 'Capacity Project ' + listProjects().length,
      });

      expect(result.ok).toBe(true);
    }

    return listProjects();
  }

  it('rejects new projects at capacity without evicting stored projects', () => {
    const before = fillInventory();

    const result = createProject({
      name: 'Overflow Project',
    });

    expect(result.ok).toBe(false);
    expect(result.project).toBeNull();
    expect(result.error).toMatch(/Project limit reached/);
    expect(listProjects()).toEqual(before);
  });

  it('allows existing projects to be updated at capacity', () => {
    const before = fillInventory();

    const result = saveProjectWithStatus({
      ...before.at(-1),
      name: 'Updated Existing Project',
    });

    expect(result.ok).toBe(true);
    expect(listProjects()).toHaveLength(PROJECT_LIMITS.MAX_PROJECTS);

    expect(listProjects().find(
      p => p.id === before.at(-1).id
    ).name).toBe('Updated Existing Project');

    expect(listProjects().map(p => p.id).sort())
      .toEqual(before.map(p => p.id).sort());
  });

  it('rejects imports without deleting existing projects', () => {
    const before = fillInventory();
    const bundle = exportProjectBundle(before[0]);

    expect(() => importProjectBundle(bundle))
      .toThrow(/Project limit reached/);

    expect(listProjects()).toEqual(before);
  });

  it('enforces capacity independently for each account', () => {
    const before = fillInventory();

    setActiveAccountScope('capacity-account-b');

    const result = createProject({
      name: 'Other Account Project',
    });

    expect(result.ok).toBe(true);

    setActiveAccountScope(ACCOUNT);

    expect(listProjects()).toEqual(before);
  });
});
