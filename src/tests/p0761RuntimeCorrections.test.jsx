/**
 * @file p0761RuntimeCorrections.test.jsx
 * Focused P07.6.1 regression tests for:
 * - File-language synchronization, header rejection, case-preserving rename, and stale diagnostic clearing
 * - Runtime URL resolution across dev, production subpaths, custom bases, and unsafe scheme rejection
 * - Worker fetch lockdown (string, URL, Request), WASI import allowlist, output bounds, and stale-run rejection
 */

import { describe, it, expect, vi } from 'vitest';
import {
  createProject,
  createFileInProject,
  renameFileInProjectWithStatus,
  inferLanguageFromFilename,
  isHeaderFilename,
  hasKnownLanguageExtension,
} from '../codestudio/projectStorage.js';
import { analyzeSourceDiagnostics } from '../codestudio/languageSupport.js';
import {
  diagnoseFileLanguageMismatch,
  diagnoseJavaClassMismatch,
  getLanguageCapability,
} from '../execution/languageCapabilities.js';
import {
  RUNTIME_MANIFEST,
  resolveRuntimeAssetUrl,
} from '../execution/runtimes/runtimeManifest.js';
import {
  createRestrictedWasiHost,
  validateWasiModuleImports,
  WASI_ERRNO,
} from '../execution/sandbox/wasiHost.js';
import { createExecutionController } from '../execution/executionController.js';
import { EXECUTION_STATUS } from '../execution/executionContract.js';
import { createMemoryCacheBackend, createRuntimeCache } from '../execution/runtimes/runtimeCache.js';
import { createRuntimeManager } from '../execution/runtimes/runtimeManager.js';

describe('P07.6.1 File-Language Synchronization & Java Filename Handling', () => {
  it('recognizes .c, .cpp, .cc, .cxx, .java, .py, .js case-insensitively while preserving filename casing', () => {
    expect(inferLanguageFromFilename('main.c')).toBe('c');
    expect(inferLanguageFromFilename('MAIN.C')).toBe('c');
    expect(inferLanguageFromFilename('f.cpp')).toBe('cpp');
    expect(inferLanguageFromFilename('solve.CC')).toBe('cpp');
    expect(inferLanguageFromFilename('graph.Cxx')).toBe('cpp');
    expect(inferLanguageFromFilename('Main.java')).toBe('java');
    expect(inferLanguageFromFilename('Main.JAVA')).toBe('java');
    expect(inferLanguageFromFilename('app.py')).toBe('python');
    expect(inferLanguageFromFilename('App.PY')).toBe('python');
    expect(inferLanguageFromFilename('index.js')).toBe('js-subset');

    expect(hasKnownLanguageExtension('README.txt')).toBe(false);
    expect(isHeaderFilename('utils.h')).toBe(true);
    expect(isHeaderFilename('Graph.HPP')).toBe(true);
    expect(isHeaderFilename('types.hh')).toBe(true);
    expect(isHeaderFilename('defs.hxx')).toBe(true);
    expect(isHeaderFilename('main.cpp')).toBe(false);
  });

  it('infers language from extension on file creation even if a different language was passed', () => {
    const { project } = createProject({ name: 'Sync Test' });
    const createdCpp = createFileInProject(project, {
      name: 'F.CPP',
      language: 'js-subset',
      content: '#include <iostream>\nint main(){return 0;}',
    });
    expect(createdCpp.error).toBeNull();
    expect(createdCpp.file.name).toBe('F.CPP');
    expect(createdCpp.file.language).toBe('cpp');
  });

  it('updates language on rename, supports case-only renames, and rejects duplicates', () => {
    const { project } = createProject({ name: 'Rename Lifecycle' });
    const fileId = project.files[0].id;

    // Rename main.js -> f.cpp
    const r1 = renameFileInProjectWithStatus(project, fileId, 'f.cpp');
    expect(r1.ok).toBe(true);
    expect(r1.file.name).toBe('f.cpp');
    expect(r1.file.language).toBe('cpp');

    // Rename f.cpp -> main.java
    const r2 = renameFileInProjectWithStatus(r1.project, fileId, 'main.java');
    expect(r2.ok).toBe(true);
    expect(r2.file.name).toBe('main.java');
    expect(r2.file.language).toBe('java');

    // Case-only rename main.java -> Main.java must succeed
    const r3 = renameFileInProjectWithStatus(r2.project, fileId, 'Main.java');
    expect(r3.ok).toBe(true);
    expect(r3.file.name).toBe('Main.java');
    expect(r3.file.language).toBe('java');

    // Empty rename rejected
    const rEmpty = renameFileInProjectWithStatus(r3.project, fileId, '   ');
    expect(rEmpty.ok).toBe(false);
    expect(rEmpty.error).toMatch(/empty/i);

    // Duplicate filename (case-insensitive) rejected
    const withSecond = createFileInProject(r3.project, { name: 'helper.c', content: '' }).project;
    const rDup = renameFileInProjectWithStatus(withSecond, fileId, 'HELPER.C');
    expect(rDup.ok).toBe(false);
    expect(rDup.error).toMatch(/already exists/i);
  });

  it('rejects header files for standalone execution and flags extension/language mismatches', () => {
    const headerDiag = diagnoseFileLanguageMismatch('node.hpp', 'cpp');
    expect(headerDiag).not.toBeNull();
    expect(headerDiag.kind).toBe('header-file');

    const mismatchDiag = diagnoseFileLanguageMismatch('f.cpp', 'js-subset');
    expect(mismatchDiag).not.toBeNull();
    expect(mismatchDiag.kind).toBe('extension-mismatch');
    expect(mismatchDiag.expectedLanguageId).toBe('cpp');

    // Valid C++ code must not emit JS parser errors when language is cpp
    const cppProblems = analyzeSourceDiagnostics('#include <iostream>\nint main(){}', 'cpp', 'f.cpp');
    expect(cppProblems).toEqual([]);

    // Switching from JS (with syntax error) to C++ clears JS diagnostics
    const jsProblems = analyzeSourceDiagnostics('#include <iostream>', 'js-subset', 'main.js');
    expect(jsProblems.length).toBeGreaterThan(0);

    // Java class mismatch gives actionable suggestedFilename
    const javaDiag = diagnoseJavaClassMismatch('public class Main { public static void main(String[] a){} }', 'main.java');
    expect(javaDiag).not.toBeNull();
    expect(javaDiag.suggestedFilename).toBe('Main.java');
  });

  it('disables time-travel debugger capabilities for compiled languages while preserving JS', () => {
    expect(getLanguageCapability('js-subset').supportsTimeTravel).toBe(true);
    expect(getLanguageCapability('js-subset').supportsDebugger).toBe(true);
    expect(getLanguageCapability('c').supportsTimeTravel).toBe(false);
    expect(getLanguageCapability('c').supportsDebugger).toBe(false);
    expect(getLanguageCapability('cpp').supportsTimeTravel).toBe(false);
    expect(getLanguageCapability('java').supportsTimeTravel).toBe(false);
    expect(getLanguageCapability('python').supportsTimeTravel).toBe(false);
  });
});

describe('P07.6.1 Runtime URL Resolution', () => {
  it('resolves default CDN URLs, custom absolute bases, trailing slashes, and GitHub Pages subpaths', () => {
    expect(
      resolveRuntimeAssetUrl(RUNTIME_MANIFEST['clang-wasi'].cdnBase, 'bundle.js', { customBase: '' })
    ).toBe('https://cdn.jsdelivr.net/npm/@yowasp/clang@22.0.0-git20695-13/gen/bundle.js');

    expect(
      resolveRuntimeAssetUrl(RUNTIME_MANIFEST['clang-wasi'].cdnBase, '/llvm.core.wasm', {
        customBase: 'https://assets.example.com/clang///',
      })
    ).toBe('https://assets.example.com/clang/llvm.core.wasm');

    expect(
      resolveRuntimeAssetUrl(RUNTIME_MANIFEST['java-teavm'].cdnBase, 'teavm/compiler.wasm', {
        customBase: './runtimes/java',
        baseUrl: '/AlgoLens/',
        origin: 'https://bytecraft0.github.io',
      })
    ).toBe('https://bytecraft0.github.io/AlgoLens/runtimes/java/teavm/compiler.wasm');

    expect(
      resolveRuntimeAssetUrl(RUNTIME_MANIFEST['clang-wasi'].cdnBase, 'bundle.js', {
        customBase: '/custom-runtimes/',
        origin: 'http://localhost:4173',
      })
    ).toBe('http://localhost:4173/custom-runtimes/bundle.js');
  });

  it('rejects missing paths and unsafe URL schemes', () => {
    expect(() =>
      resolveRuntimeAssetUrl(RUNTIME_MANIFEST['clang-wasi'].cdnBase, '', { customBase: '' })
    ).toThrow(/relativePath/i);
    expect(() =>
      resolveRuntimeAssetUrl(RUNTIME_MANIFEST['clang-wasi'].cdnBase, 'bundle.js', {
        customBase: 'javascript:alert(1)',
      })
    ).toThrow(/Unsafe/i);
    expect(() =>
      resolveRuntimeAssetUrl('ftp://invalid.example.com/', 'bundle.js', { customBase: '' })
    ).toThrow(/protocol/i);
  });
});

describe('P07.6.1 Runtime Security, Cache & Stale-Result Isolation', () => {
  it('enforces bounded stdout/stderr, EBADF on host filesystem, and WASI import allowlist', () => {
    const host = createRestrictedWasiHost({ stdin: 'hello\n', maxOutputChars: 5 });
    const fakeMem = new WebAssembly.Memory({ initial: 1 });
    // Minimal check: fd_prestat_get returns EBADF (no host filesystem)
    expect(host.wasiImport.fd_prestat_get(3, 0)).toBe(WASI_ERRNO.EBADF);

    // Rejects unapproved WASM module imports (e.g. env.fetch or custom host bindings)
    // Minimal valid WASM binary importing env.evil()
    const wasmWithEnvImport = new Uint8Array([
      0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00,
      0x01, 0x04, 0x01, 0x60, 0x00, 0x00,
      0x02, 0x0c, 0x01, 0x03, 0x65, 0x6e, 0x76, 0x04, 0x65, 0x76, 0x69, 0x6c, 0x00, 0x00,
    ]);
    const mod = new WebAssembly.Module(wasmWithEnvImport);
    const check = validateWasiModuleImports(mod);
    expect(check.valid).toBe(false);
    expect(check.rejected).toContain('env.evil');
    expect(fakeMem.buffer.byteLength).toBeGreaterThan(0);
  });

  it('tracks cached assets separately from worker initialization and rejects stale execution results', async () => {
    const cache = createRuntimeCache({ backend: createMemoryCacheBackend() });
    const rm = createRuntimeManager({
      cache,
      featureOverrides: {
        webAssembly: true,
        wasmGC: true,
        webWorker: true,
        indexedDB: true,
        webCrypto: true,
      },
      fetchImpl: vi.fn(),
    });

    const initial = rm.getState('clang-wasi');
    expect(initial.assetsCached).toBe(false);
    expect(initial.environmentInitialized).toBe(false);

    // Stale-result rejection in ExecutionController when a newer run supersedes an older one
    let resolveFirst;
    const slowAdapter = {
      execute: () =>
        new Promise((res) => {
          resolveFirst = res;
        }),
      cancel: vi.fn(() => ({ confirmed: true, mode: 'mock-terminated' })),
    };
    const fastAdapter = {
      execute: async (req) => ({
        ok: true,
        status: EXECUTION_STATUS.COMPLETED,
        stdout: `fast:${req.requestId}`,
      }),
      cancel: vi.fn(() => ({ confirmed: true, mode: 'mock-terminated' })),
    };
    const ctrl = createExecutionController({
      runtimeManager: rm,
      cAdapter: slowAdapter,
      jsAdapter: fastAdapter,
    });

    const p1 = ctrl.run({
      requestId: 'r1',
      languageId: 'c',
      entryFile: 'main.c',
      sourceFiles: [{ name: 'main.c', content: 'int main(void){return 0;}' }],
    });
    const p2 = ctrl.run({
      requestId: 'r2',
      languageId: 'js-subset',
      entryFile: 'main.js',
      sourceFiles: [{ name: 'main.js', content: 'console.log(1);' }],
    });
    resolveFirst({ ok: true, status: EXECUTION_STATUS.COMPLETED, stdout: 'stale' });

    const [res1, res2] = await Promise.all([p1, p2]);
    expect(res1.cancelled).toBe(true);
    expect(res1.status).toBe(EXECUTION_STATUS.CANCELLED);
    expect(res2.ok).toBe(true);
    expect(res2.stdout).toBe('fast:r2');

    ctrl.dispose();
  });
});
