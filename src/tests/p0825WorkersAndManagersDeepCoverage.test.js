import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { createRuntimeManager, RUNTIME_LIFECYCLE } from '../execution/runtimes/runtimeManager.js';
import { createMemoryCacheBackend, createRuntimeCache } from '../execution/runtimes/runtimeCache.js';
import { computeSha256Hex } from '../execution/runtimes/runtimeIntegrity.js';
import { RUNTIME_MANIFEST } from '../execution/runtimes/runtimeManifest.js';
import { createPythonSandboxClient, PYTHON_RUNTIME_STATUS } from '../codestudio/pythonSandboxClient.js';
import {
  clearAllProjects,
  createProject,
  renameProject,
  deleteProject,
  createFileInProject,
  renameFileInProject,
  duplicateFileInProject,
  deleteFileInProject,
  exportProjectBundle,
  importProjectBundle,
  setProjectEntrypoint,
  resolveProjectEntrypoint,
} from '../codestudio/projectStorage.js';
import { setActiveAccountScope } from '../services/storageService.js';

describe('P08.25 Workers, RuntimeManager, PythonSandbox & ProjectStorage Deep Coverage', () => {
  const origSelf = globalThis.self;

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    setActiveAccountScope('p0825-deep-user');
    clearAllProjects();
    vi.resetModules();
  });

  afterEach(() => {
    globalThis.self = origSelf;
    vi.restoreAllMocks();
  });

  it('exercises clangCompiler.worker.js diagnostics parser and source validation guards', async () => {
    const posted = [];
    globalThis.self = { postMessage: (msg) => posted.push(msg), onmessage: null };
    const { parseClangDiagnostics } = await import('../execution/workers/clangCompiler.worker.js');

    const diags = parseClangDiagnostics(
      [
        'main.c:1:5: error: expected ;',
        'main.c:2:1: warning: unused variable',
        'main.c:3:1: note: declared here',
        'main.c:4:1: fatal error: missing header',
      ].join('\n'),
      'main.c'
    );
    expect(diags.length).toBe(4);
    expect(diags[1].severity).toBe('warning');
    expect(diags[2].severity).toBe('info');
    expect(diags[3].severity).toBe('error');

    // Invalid filename & oversized file
    await globalThis.self.onmessage({
      data: {
        type: 'compile',
        requestId: 'req-bad-name',
        languageId: 'c',
        source: 'int main(){}',
        entryFile: 'main.c',
        sourceFiles: [{ name: '../evil.c', content: 'int main(){}' }],
        assets: {},
      },
    });
    expect(posted.at(-1).ok).toBe(false);

    await globalThis.self.onmessage({
      data: {
        type: 'compile',
        requestId: 'req-big-file',
        languageId: 'cpp',
        source: 'x',
        entryFile: 'main.cpp',
        sourceFiles: [{ name: 'main.cpp', content: 'a'.repeat(17000) }],
        assets: {},
      },
    });
    expect(posted.at(-1).ok).toBe(false);
  });

  it('exercises runtimeManager refreshAll, setPhase, removeRuntime, loadVerifiedAssets, and installRuntime', async () => {
    const backend = createMemoryCacheBackend();
    const cache = createRuntimeCache({ backend });
    const manager = createRuntimeManager({
      cache,
      featureOverrides: { workers: true, wasm: true, indexedDb: true, wasmGc: true },
      fetchImpl: async () => new Response(new Uint8Array([1, 2, 3]), { status: 200 }),
    });

    const all = await manager.refreshAll();
    expect(Object.keys(all).length).toBe(Object.keys(RUNTIME_MANIFEST).length);

    manager.setPhase('clang-wasi', RUNTIME_LIFECYCLE.EXECUTING, 'Running C');
    expect(manager.getState('clang-wasi').environmentInitialized).toBe(true);

    await expect(manager.loadVerifiedAssets('unknown-rt')).rejects.toThrow(/Unknown runtime/);
    await expect(manager.loadVerifiedAssets('clang-wasi')).rejects.toThrow(/not installed/);

    // Put valid asset into cache for a synthetic single-asset check
    const clangAsset = RUNTIME_MANIFEST['clang-wasi'].assets[0];
    const bytes = new Uint8Array([9, 8, 7]);
    const sha = await computeSha256Hex(bytes);
    await cache.writeVerifiedAsset('clang-wasi', RUNTIME_MANIFEST['clang-wasi'].compilerVersion, { ...clangAsset, sha256: sha, bytes: 3 }, bytes);

    const remBundled = await manager.removeRuntime('js-ast');
    expect(remBundled.removedCount).toBe(0);

    const remClang = await manager.removeRuntime('clang-wasi');
    expect(remClang.removedCount).toBeGreaterThanOrEqual(1);

    await expect(manager.installRuntime('clang-wasi')).rejects.toThrow();
    manager.dispose();
  });

  it('exercises pythonSandboxClient initialize, execute, cancel, resetEnvironment, and dispose', async () => {
    const client = createPythonSandboxClient({
      runtimeFactory: async () => ({
        version: '3.12',
        execute: async ({ source, sourceFiles }) => ({ ok: true, stdout: `PY:${(source || sourceFiles?.[0]?.content || '').length}\n`, stderr: '', durationMs: 2 }),
        cancel: () => {},
        dispose: () => {},
      }),
    });

    const initRes = await client.initialize();
    expect(initRes.version || client.getStatus()).toBeTruthy();

    const execRes = await client.execute({
      sourceFiles: [{ name: 'main.py', content: 'print(42)' }],
      entryFile: 'main.py',
    });
    expect(execRes.ok).toBe(true);
    expect(execRes.stdout).toContain('PY:');

    client.cancel();
    client.resetEnvironment();
    expect(client.getStatus()).toBe(PYTHON_RUNTIME_STATUS.IDLE);
    client.dispose();
  });

  it('exercises projectStorage CRUD, entrypoint resolution, and bundle export/import', () => {
    const { project } = createProject({
      name: 'AlgoProj',
      files: [
        { name: 'main.c', language: 'c', content: 'int main(){return 0;}' },
        { name: 'helper.h', language: 'c', content: 'void f();' },
      ],
    });
    expect(renameProject(project.id, 'AlgoProj2').some((p) => p.name === 'AlgoProj2')).toBe(true);
    const createdFile = createFileInProject(project, { name: 'extra.c', language: 'c', content: 'void f(){}' });
    expect(createdFile.project).toBeTruthy();
    const fid = createdFile.fileId;
    expect(renameFileInProject(createdFile.project, fid, 'extra2.c')).toBeTruthy();
    const dup = duplicateFileInProject(createdFile.project, fid);
    expect(dup).toBeTruthy();
    expect(setProjectEntrypoint(createdFile.project, project.files[0].id)).toBeTruthy();
    expect(resolveProjectEntrypoint(createdFile.project).entryFile).toBeTruthy();
    const json = exportProjectBundle(createdFile.project);
    expect(importProjectBundle(json)).toBeTruthy();
    expect(deleteFileInProject(createdFile.project, fid)).toBeTruthy();
    expect(deleteProject(project.id)).toBeTruthy();
  });
});
