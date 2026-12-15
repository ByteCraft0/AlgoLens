import { describe, it, expect, beforeEach, vi } from 'vitest';
import { executeEducationalProgram } from '../codestudio/interpreter/interpreter.js';
import { CODE_STUDIO_LIMITS } from '../codestudio/interpreter/limits.js';
import {
  listProjects,
  saveProjectWithStatus,
  createProject,
  renameProject,
  deleteProject,
  createFileInProject,
  renameFileInProjectWithStatus,
  duplicateFileInProject,
  deleteFileInProject,
  exportProjectBundle,
  importProjectBundle,
  getStudioPrefs,
  saveStudioPrefs,
  clearAllProjects,
  resolveProjectEntrypoint,
} from '../codestudio/projectStorage.js';
import { setActiveAccountScope, getAccountScopedStorageKey } from '../services/storageService.js';

describe('Batch 13 Engine: Educational JS Interpreter & ProjectStorage closure', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    setActiveAccountScope('p0826-engine-user');
    clearAllProjects();
  });

  it('interpreter: covers circular/depth limits, compound assignments, updates, operators, built-ins, and error paths', () => {
    // Oversized input
    expect(executeEducationalProgram({ source: 'let a = 1;', rawInput: '1'.repeat(CODE_STUDIO_LIMITS.MAX_INPUT_SIZE + 5) }).ok).toBe(false);
    // Syntax error
    expect(executeEducationalProgram({ source: 'const =' }).ok).toBe(false);

    // Circular array & nested array depth sanitization + closures + array methods + math
    const okRes = executeEducationalProgram({
      source: `
        const a = [1, 2];
        a.push(a);
        const deep = [[[[[[1]]]]]];
        function addOne(start) {
          return start + 1;
        }
        let x = 10;
        x += 5; x -= 9;
        let idx = 0;
        const arr = [1, 2, 3];
        arr[0] += 4;
        ++arr[1];
        arr[2]--;
        const u = !false && (+3 === 3) && (-2 < 0);
        const eq = (1 == '1') && (1 != '2') && (1 <= 1) && (2 >= 2) && (1 === 1) && (1 !== 2);
        const m = Math.floor(3.7) + Math.ceil(1.2) + Math.round(2.5) + Math.abs(-4) + Math.min(3, 1) + Math.max(3, 9) + Math.sqrt(16) + Math.pow(2, 3);
        const isArr = Array.isArray(arr);
        const popped = arr.pop();
        const ch = "hello"[1];
        const oob = "hello"[99];
        const len = "hello".length;
        console.log(addOne(4), x, u, eq, m, isArr, popped, ch, oob, len, deep);
      `,
      rawInput: '[1, 2, 3]',
    });
    expect(okRes.error).toBeNull();
    expect(okRes.ok).toBe(true);
    expect(okRes.output[0]).toContain('5 6 true true 34 true 2 e undefined 5');

    // Error branches in interpreter
    expect(executeEducationalProgram({ source: 'let x = unknownVar;' }).error).toMatch(/Undefined variable/);
    expect(executeEducationalProgram({ source: '++unknownVar;' }).error).toMatch(/Undefined variable/);
    expect(executeEducationalProgram({ source: 'const c = 1; ++c;' }).error).toMatch(/Cannot reassign const/);
    expect(executeEducationalProgram({ source: 'const a = [1]; a[9]++;' }).error).toMatch(/Invalid array index update/);
    expect(executeEducationalProgram({ source: 'let s = "a"; for (let i = 0; i < 12; i++) { s = s + s; }' }).error).toMatch(/String|exceeds/);
    expect(executeEducationalProgram({ source: 'const o = 5; console.log(o[0]);' }).error).toMatch(/Bracket access/);
    expect(executeEducationalProgram({ source: 'const a = [1]; console.log(a.__proto__);' }).error).toMatch(/Forbidden property/);
    expect(executeEducationalProgram({ source: 'const a = [1]; console.log(a.unknownProp);' }).error).toMatch(/Unsupported property/);
    expect(executeEducationalProgram({ source: 'console.unknown();' }).error).toMatch(/Unsupported built-in/);
    expect(executeEducationalProgram({ source: 'function r(n){ return r(n+1); } r(0);' }).error).toMatch(/Recursion depth limit/);
    expect(executeEducationalProgram({
      source: 'for (let i = 0; i < 600; i++) { console.log(i); }',
    }).error).toMatch(/Output limit exceeded/);
  });

  it('projectStorage: covers corrupted localStorage recovery, file/project limits, duplicates, bundles, and prefs', () => {
    const scopeKey = getAccountScopedStorageKey('algolens_p07_projects_v2');
    localStorage.setItem(scopeKey, '{bad-json');
    const recovered = listProjects();
    expect(recovered.length).toBeGreaterThan(0);
    expect(localStorage.getItem(`${scopeKey}::corrupted_backup`)).toBe('{bad-json');

    const spySet = vi.spyOn(window.localStorage, 'setItem').mockImplementation(() => {
      throw Object.assign(new Error('quota exceeded'), { name: 'QuotaExceededError' });
    });
    const spyProto = vi.spyOn(Object.getPrototypeOf(window.localStorage), 'setItem').mockImplementation(() => {
      throw Object.assign(new Error('quota exceeded'), { name: 'QuotaExceededError' });
    });
    try {
      const quotaRes = saveProjectWithStatus({
        name: 'QuotaTest',
        files: [{ id: 'f1', name: 'main.js', language: 'js-subset', content: 'let a=1;' }],
      });
      expect(quotaRes.ok).toBe(false);
    } finally {
      spySet.mockRestore();
      spyProto.mockRestore();
    }
    const { project } = createProject({ name: 'P1' });
    const renamed = renameProject(project.id, 'P1-Renamed');
    expect(renamed.find((p) => p.id === project.id).name).toBe('P1-Renamed');
    expect(renameProject('missing-id', 'X').length).toBeGreaterThan(0);
    expect(renameProject(project.id, '   ').length).toBeGreaterThan(0);

    // Duplicate & file cap
    let pCur = project;
    expect(createFileInProject(pCur, { name: 'main.js', content: '' }).file.name).toBe('main_1.js');
    for (let i = 0; i < 20; i += 1) {
      const res = createFileInProject(pCur, { name: `f${i}.js`, content: '' });
      pCur = res.project;
    }
    expect(createFileInProject(pCur, { name: 'overflow.js', content: '' }).error).toMatch(/Maximum/);

    // Rename validation & duplicate file
    expect(renameFileInProjectWithStatus(null, 'x', 'y').ok).toBe(false);
    expect(renameFileInProjectWithStatus(project, project.files[0].id, '').ok).toBe(false);
    const withDup = createFileInProject(project, { name: 'other.js', content: 'hi' }).project;
    expect(renameFileInProjectWithStatus(withDup, withDup.files[0].id, 'other.js').ok).toBe(false);
    expect(duplicateFileInProject(null, 'x').error).toMatch(/No project/);
    expect(duplicateFileInProject(project, 'missing').error).toMatch(/not found/);
    const dupRes = duplicateFileInProject(project, project.files[0].id);
    expect(dupRes.file.name).toMatch(/_copy/);

    // Delete file & header entrypoint resolution
    const delProj = deleteFileInProject(dupRes.project, dupRes.file.id);
    expect(delProj.files.length).toBe(project.files.length);
    const hdrOnly = {
      id: 'h',
      files: [{ id: 'h1', name: 'defs.h', language: 'c', content: '#define X 1' }],
      entryFileId: 'h1',
    };
    expect(resolveProjectEntrypoint(hdrOnly, hdrOnly.files[0]).valid).toBe(false);

    // Export / import errors
    const bundle = exportProjectBundle(project);
    expect(() => importProjectBundle('{bad')).toThrow(/Invalid JSON/);
    expect(() => importProjectBundle('{"project":{}}')).toThrow(/missing files/);
    const imported = importProjectBundle(bundle);
    expect(imported.project.files.length).toBeGreaterThan(0);

    // Delete projects down to starter fallback
    for (const p of listProjects()) {
      deleteProject(p.id);
    }
    expect(listProjects().length).toBe(1);

    // Prefs corrupt recovery & save
    saveStudioPrefs({ fontSize: 16, minimap: false });
    expect(getStudioPrefs().fontSize).toBe(16);
  });
});
