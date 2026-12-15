// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import {
  PYODIDE_VERSION,
  PYTHON_LIMITS,
  PYTHON_RUNTIME_STATUS,
  buildSandboxSrcdoc,
  createPythonSandboxClient,
} from '../codestudio/pythonSandboxClient.js';
import {
  JAVA_ALLOWED_IMPORTS,
  createSafeTeaVMFunction1,
  validateJavaModuleImportPolicy,
  validateJavaSourcePolicy,
} from '../execution/runtimes/javaImportPolicy.js';
import {
  buildJavaSandboxSrcdoc,
  createJavaSandboxWorker,
} from '../execution/runtimes/javaSandboxHost.js';
import {
  RUNTIME_MANIFEST,
  validateRuntimeManifest,
} from '../execution/runtimes/runtimeManifest.js';
import { getLanguageCapabilities } from '../execution/languageCapabilities.js';

describe('P08.17 Python & Java Runtime Security', () => {
  afterEach(() => {
    document.body.innerHTML = '';
    vi.restoreAllMocks();
  });

  it('pins all four Pyodide 0.27.4 core assets with valid SHA-256 digests and sizes', () => {
    const pyManifest = RUNTIME_MANIFEST['python-pyodide'];
    expect(pyManifest.executionEnabled).toBe(true);
    expect(pyManifest.compilerVersion).toContain(PYODIDE_VERSION);
    expect(pyManifest.requiredFeatures).toContain('sandboxedIframe');
    expect(pyManifest.assets.map((a) => a.filename)).toEqual([
      'pyodide.asm.js',
      'pyodide.asm.wasm',
      'python_stdlib.zip',
      'pyodide-lock.json',
    ]);
    expect(validateRuntimeManifest(pyManifest)).toEqual({ valid: true });
  });

  it('builds inert srcdoc without channelId and strict CSP srcdoc with channelId', () => {
    const inert = buildSandboxSrcdoc();
    expect(inert).toContain("default-src 'none'");
    expect(inert).not.toContain('new Worker');

    const active = buildSandboxSrcdoc('chan-py-123');
    expect(active).toContain("default-src 'none'");
    expect(active).toContain("connect-src 'none'");
    expect(active).toContain('worker-src blob:');
    expect(active).toContain("form-action 'none'");
    expect(active).toContain("base-uri 'none'");
    expect(active).toContain('WASM_MAX_PAGES = 2048');
    expect(active).toContain('Object.freeze(Object.create(null))');
    expect(active).toContain("sys.modules['micropip'] = None");
    expect(active).toContain('event.source !== window.parent');
  });

  it('fails closed in Python sandbox client when runtimeManager is missing or not ready', async () => {
    const noMgr = createPythonSandboxClient();
    expect(noMgr.isAvailable()).toBe(false);
    expect(noMgr.getStatus()).toBe(PYTHON_RUNTIME_STATUS.UNAVAILABLE);
    await expect(noMgr.initialize()).rejects.toThrow(/unavailable/i);

    const notInstalledMgr = {
      getState: () => ({ status: 'not-installed' }),
      loadVerifiedAssets: vi.fn(),
    };
    const gated = createPythonSandboxClient({ runtimeManager: notInstalledMgr });
    expect(gated.isAvailable()).toBe(false);
    const res = await gated.execute({ source: 'print(1)' });
    expect(res.ok).toBe(false);
    expect(res.status).toBe(PYTHON_RUNTIME_STATUS.UNAVAILABLE);
    expect(notInstalledMgr.loadVerifiedAssets).not.toHaveBeenCalled();
  });

  it('enforces Python source, input, and project file limits before execution', async () => {
    const client = createPythonSandboxClient({
      runtimeFactory: async () => ({
        version: '3.12.7',
        execute: async () => ({ ok: true, output: ['ok'], stderr: [], durationMs: 1 }),
      }),
    });

    const bigSource = 'x = 1\n'.repeat(3000);
    const r1 = await client.execute({ source: bigSource });
    expect(r1.ok).toBe(false);
    expect(r1.error).toMatch(/maximum length/i);

    const r2 = await client.execute({ source: 'print(1)', rawInput: 'a'.repeat(PYTHON_LIMITS.MAX_INPUT_SIZE + 10) });
    expect(r2.ok).toBe(false);
    expect(r2.error).toMatch(/Input exceeds/i);

    const r3 = await client.execute({
      source: 'print(1)',
      sourceFiles: [{ name: '../escape.py', content: 'print(2)' }],
    });
    expect(r3.ok).toBe(false);
    expect(r3.error).toMatch(/file count, path, or total source size/i);
    client.dispose();
  });

  it('enforces Java source policy against org.teavm.jso and JSBody annotations', () => {
    expect(
      validateJavaSourcePolicy([
        { name: 'Main.java', content: 'import java.util.*; public class Main { public static void main(String[] a) {} }' },
      ])
    ).toBe(true);

    expect(() =>
      validateJavaSourcePolicy([
        { name: 'Main.java', content: 'import org.teavm.jso.JSBody; public class Main {}' },
      ])
    ).toThrow(/org\.teavm\.jso/i);

    expect(() =>
      validateJavaSourcePolicy([
        { name: 'Helper.java', content: '@JSBody(params = {}, script = "alert(1)") native static void hack();' },
      ])
    ).toThrow(/org\.teavm\.jso/i);
  });

  it('restricts teavmJso.createFunction1 to reviewed TeaVM runtime bodies without new Function', () => {
    const idFn = createSafeTeaVMFunction1('str', 'return str;');
    expect(idFn('hello')).toBe('hello');

    let called = false;
    const cbFn = createSafeTeaVMFunction1('callback', "{if(typeof callback==='function'){callback();}}");
    cbFn(() => { called = true; });
    expect(called).toBe(true);

    expect(() => createSafeTeaVMFunction1('x', 'return window.parent;')).toThrow(/Blocked unapproved/i);
  });

  it('validates exact TeaVM WasmGC import policy and rejects unsafe namespaces', () => {
    const validDescriptors = [
      { module: 'env', name: 'memory', kind: 'memory' },
      { module: 'teavmMemory', name: 'notifyHeapResized', kind: 'function' },
      { module: 'teavmMemory', name: 'heapOffset', kind: 'global' },
      { module: 'teavmMemory', name: 'maxSize', kind: 'global' },
      { module: 'teavm', name: 'takeStackTrace', kind: 'function' },
      { module: 'teavmDate', name: 'currentTimeMillis', kind: 'function' },
      { module: 'teavmConsole', name: 'readStdin', kind: 'function' },
      { module: 'teavmConsole', name: 'putcharStdout', kind: 'function' },
      { module: 'teavmJso', name: 'createFunction1', kind: 'function' },
    ];
    expect(validateJavaModuleImportPolicy(validDescriptors)).toBe(true);
    expect(Object.keys(JAVA_ALLOWED_IMPORTS.teavmJso)).toHaveLength(14);

    expect(() =>
      validateJavaModuleImportPolicy([{ module: 'teavmFile', name: 'open', kind: 'function' }])
    ).toThrow(/not allowed/i);
    expect(() =>
      validateJavaModuleImportPolicy([{ module: 'teavmJso', name: 'global', kind: 'function' }])
    ).toThrow(/not allowed/i);
    expect(() =>
      validateJavaModuleImportPolicy([{ module: 'teavmJso', name: 'apply', kind: 'function' }])
    ).toThrow(/not allowed/i);
  });

  it('creates an opaque-origin sandboxed iframe for Java execution and removes it on terminate', () => {
    const srcdoc = buildJavaSandboxSrcdoc('chan-java-1');
    expect(srcdoc).toContain("default-src 'none'");
    expect(srcdoc).toContain("connect-src 'none'");
    expect(srcdoc).toContain('worker-src blob:');

    const workerHandle = createJavaSandboxWorker();
    const iframe = document.querySelector('iframe[data-testid="java-sandbox-iframe"]');
    expect(iframe).not.toBeNull();
    expect(iframe.getAttribute('sandbox')).toBe('allow-scripts');

    const onMsg = vi.fn();
    workerHandle.addEventListener('message', onMsg);
    workerHandle.postMessage({ type: 'run', requestId: 'req-1' });
    workerHandle.terminate();
    expect(document.querySelector('iframe[data-testid="java-sandbox-iframe"]')).toBeNull();
  });

  it('reports consistent 5-language capabilities when runtimes are installed vs not-installed', () => {
    const notInstalled = getLanguageCapabilities({
      runtimeStates: {
        'python-pyodide': { status: 'not-installed' },
        'clang-wasi': { status: 'not-installed' },
        'java-teavm': { status: 'not-installed' },
      },
    });
    expect(notInstalled['js-subset'].executable).toBe(true);
    expect(notInstalled.python.executable).toBe(false);
    expect(notInstalled.python.requiresInstall).toBe(true);
    expect(notInstalled.c.executable).toBe(false);
    expect(notInstalled.java.executable).toBe(true);
    expect(notInstalled.java.runtimeId).toBe('educational-java');
    expect(notInstalled.java.requiresInstall).toBe(false);

    const ready = getLanguageCapabilities({
      runtimeStates: {
        'python-pyodide': { status: 'ready' },
        'clang-wasi': { status: 'ready' },
        'java-teavm': { status: 'ready' },
      },
    });
    expect(ready['js-subset'].executable).toBe(true);
    expect(ready.python.executable).toBe(true);
    expect(ready.c.executable).toBe(true);
    expect(ready.cpp.executable).toBe(true);
    expect(ready.java.executable).toBe(true);
  });
});
