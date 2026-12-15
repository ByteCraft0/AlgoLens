import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import {
  createExecutionRequest,
  EXECUTION_CONTRACT_VERSION,
  EXECUTION_LOCATION,
  EXECUTION_MODES,
  EXECUTION_STATUS,
  normalizeExecutionResult,
  validateSourceFilename,
} from '../execution/executionContract.js';
import { createExecutionController } from '../execution/executionController.js';
import {
  diagnoseJavaClassMismatch,
  getLanguageCapabilities,
} from '../execution/languageCapabilities.js';
import { createRuntimeManager, RUNTIME_LIFECYCLE } from '../execution/runtimes/runtimeManager.js';
import { createRuntimeCache, createMemoryCacheBackend } from '../execution/runtimes/runtimeCache.js';
import { validateRuntimeManifest, RUNTIME_MANIFEST } from '../execution/runtimes/runtimeManifest.js';
import { createAdaptiveLoadingStore, LOADING_LEVELS, OPERATION_STATES } from '../loading/adaptiveLoadingEngine.js';
import { canPreloadRoutes, resetPreloadedRoutesForTest, scheduleRoutePreload } from '../loading/routePreloader.js';
import { LanguageCapabilitySelect } from '../components/codestudio/LanguageCapabilitySelect.jsx';
import { listProjects, saveProjectWithStatus } from '../codestudio/projectStorage.js';
import { getAccountScopedStorageKey, setActiveAccountScope } from '../services/storageService.js';
import { buildSandboxSrcdoc, createPythonSandboxClient } from '../codestudio/pythonSandboxClient.js';
import { isWebOverlayVisible, MASCOT_STATES } from '../codestudio/mascot/mascotStateMachine.js';
import { computeFullScreenWebGeometry } from '../codestudio/mascot/WebTransitionOverlay.jsx';

describe('P07.4 Hybrid Execution, Adaptive Loading & Gateway Security', () => {
  beforeEach(() => {
    setActiveAccountScope('p074-test-user');
    localStorage.clear();
  });

  afterEach(() => {
    setActiveAccountScope(null);
    vi.restoreAllMocks();
  });

  it('validates execution requests, rejects path traversal and forbidden runtime flags', () => {
    expect(validateSourceFilename('main.c').valid).toBe(true);
    expect(validateSourceFilename('../secret.c').valid).toBe(false);
    expect(validateSourceFilename('dir/main.c').valid).toBe(false);
    expect(validateSourceFilename('.env').valid).toBe(false);

    const req = createExecutionRequest({
      languageId: 'c',
      entryFile: 'main.c',
      sourceFiles: [{ name: 'main.c', content: '#include <stdio.h>\nint main(){return 0;}' }],
      stdin: '42',
      mode: EXECUTION_MODES.RUN,
    });
    expect(req.contractVersion).toBe(EXECUTION_CONTRACT_VERSION);
    expect(req.languageId).toBe('c');

    expect(() =>
      createExecutionRequest({
        languageId: 'c',
        entryFile: 'main.c',
        sourceFiles: [{ name: 'main.c', content: 'int main(){}' }],
        runtimeConfig: { compilerFlags: '-O3 --evil' },
      })
    ).toThrow(/not permitted/i);
  });

  it('normalizes execution results with N/A for unavailable measurements and diagnoses Java mismatches', () => {
    const normalized = normalizeExecutionResult(
      { ok: true, stdout: 'Hello\n', durationMs: 12 },
      { requestId: 'req-1', languageId: 'python', runtimeName: 'Pyodide', executionLocation: EXECUTION_LOCATION.LOCAL }
    );
    expect(normalized.status).toBe(EXECUTION_STATUS.COMPLETED);
    expect(normalized.memoryUsageBytes).toBe('N/A');
    expect(normalized.compileDurationMs).toBe('N/A');
    expect(normalized.executionDurationMs).toBe(12);

    const mismatch = diagnoseJavaClassMismatch('public class Solution { public static void main(String[] args) {} }', 'Main.java');
    expect(mismatch).not.toBeNull();
    expect(mismatch.message).toContain('Main.java');
  });

  it('exposes accurate local language capabilities based on runtime installation and browser support', () => {
    const notInstalled = getLanguageCapabilities({
      runtimeStates: {
        'python-pyodide': { status: RUNTIME_LIFECYCLE.NOT_INSTALLED },
        'clang-wasi': { status: RUNTIME_LIFECYCLE.NOT_INSTALLED },
        'java-teavm': { status: RUNTIME_LIFECYCLE.NOT_INSTALLED },
      },
    });
    expect(Object.keys(notInstalled)).toEqual(expect.arrayContaining(['js-subset', 'python', 'c', 'cpp', 'java']));
    expect(notInstalled['js-subset'].executable).toBe(true);
    expect(notInstalled['js-subset'].executionLocation).toBe('local');
    expect(notInstalled.python.executable).toBe(false);
    expect(notInstalled.python.runtimeStatus).toBe(RUNTIME_LIFECYCLE.NOT_INSTALLED);
    expect(notInstalled.python.requiresInstall).toBe(true);
    expect(notInstalled.python.supportsSubmission).toBe(false);
    expect(notInstalled.python.unavailableReason).toMatch(/not installed/i);
    expect(notInstalled.python.executionLocation).toBe('local');
    expect(notInstalled.c.executable).toBe(false);
    expect(notInstalled.c.requiresInstall).toBe(true);
    expect(notInstalled.cpp.executable).toBe(false);
    expect(notInstalled.java.executable).toBe(true);
    expect(notInstalled.java.runtimeId).toBe('educational-java');
    expect(notInstalled.c.requiresPrivacyDisclosure).toBe(false);

    const ready = getLanguageCapabilities({
      runtimeStates: {
        'python-pyodide': { status: RUNTIME_LIFECYCLE.READY },
        'clang-wasi': { status: RUNTIME_LIFECYCLE.READY },
        'java-teavm': { status: RUNTIME_LIFECYCLE.READY },
      },
    });
    expect(ready.python.executable).toBe(true);
    expect(ready.c.executable).toBe(true);
    expect(ready.cpp.executable).toBe(true);
    expect(ready.java.executable).toBe(true);
    expect(ready.c.unavailableReason).toBeNull();
    expect(ready.java.unavailableReason).toBeNull();
    expect(ready.c.executionLocation).toBe('local');
    expect(ready.java.executionLocation).toBe('local');
  });

  it('validates runtime manifests and manages isolated in-memory runtime caching', async () => {
    for (const manifest of Object.values(RUNTIME_MANIFEST)) {
      expect(validateRuntimeManifest(manifest).valid).toBe(true);
    }

    const cache = createRuntimeCache({ backend: createMemoryCacheBackend() });
    const rm = createRuntimeManager({
      cache,
      featureOverrides: { webAssembly: true, webWorker: true, indexedDB: true, webCrypto: true, wasmGC: true, sandboxedIframe: true },
    });
    const states = await rm.refreshAll();
    expect(states['js-ast'].status).toBe(RUNTIME_LIFECYCLE.READY);
    expect(states['python-pyodide'].status).toBe(RUNTIME_LIFECYCLE.NOT_INSTALLED);
    expect(states['clang-wasi'].status).toBe(RUNTIME_LIFECYCLE.NOT_INSTALLED);
    expect(states['java-teavm'].status).toBe(RUNTIME_LIFECYCLE.NOT_INSTALLED);
    rm.dispose();
  });

  it('prevents stale execution results, supports submission evaluation, and resets Python on account switch', async () => {
    const resetSpy = vi.fn();
    let resolveFirst;
    const jsAdapter = {
      execute: vi.fn(
        () =>
          new Promise((resolve) => {
            resolveFirst = resolve;
          })
      ),
      cancel: vi.fn(() => ({ confirmed: true })),
      dispose: vi.fn(),
    };
    const pythonAdapter = {
      execute: vi.fn(async (req) =>
        normalizeExecutionResult(
          { ok: true, stdout: `py:${req.stdin}`, durationMs: 4 },
          { requestId: req.requestId, languageId: 'python', executionLocation: EXECUTION_LOCATION.LOCAL }
        )
      ),
      cancel: vi.fn(),
      resetEnvironment: resetSpy,
      dispose: vi.fn(),
    };

    const ctrl = createExecutionController({ jsAdapter, pythonAdapter });

    // Start slow JS run, then supersede with Python run
    const p1 = ctrl.run({
      languageId: 'js-subset',
      sourceFiles: [{ name: 'main.js', content: 'console.log(1);' }],
      entryFile: 'main.js',
    });
    const p2 = ctrl.run({
      languageId: 'python',
      sourceFiles: [{ name: 'main.py', content: 'print(input())' }],
      entryFile: 'main.py',
      stdin: '99',
    });
    resolveFirst(normalizeExecutionResult({ ok: true, stdout: 'old' }, { languageId: 'js-subset' }));

    const [r1, r2] = await Promise.all([p1, p2]);
    expect(r1.cancelled).toBe(true);
    expect(r2.ok).toBe(true);
    expect(r2.stdout).toBe('py:99');

    // Empty test suite returns supported: false
    const emptySub = await ctrl.submit({
      languageId: 'python',
      sourceFiles: [{ name: 'main.py', content: 'print(1)' }],
      entryFile: 'main.py',
      testCases: [],
    });
    expect(emptySub.supported).toBe(false);
    expect(emptySub.allPassed).toBe(false);

    // Non-empty test suite evaluates all cases
    const passSub = await ctrl.submit({
      languageId: 'python',
      sourceFiles: [{ name: 'main.py', content: 'print(input())' }],
      entryFile: 'main.py',
      testCases: [{ name: 'Echo 7', rawInput: '7', expectedOutput: 'py:7' }],
    });
    expect(passSub.supported).toBe(true);
    expect(passSub.allPassed).toBe(true);
    expect(passSub.passedCount).toBe(1);

    ctrl.resetOnAccountChange();
    expect(resetSpy).toHaveBeenCalledTimes(1);
    ctrl.dispose();
  });

  it('tracks Adaptive Loading Engine operations without fabricating progress and respects saveData preloading', () => {
    const store = createAdaptiveLoadingStore();
    const cancelSpy = vi.fn();

    const opId = store.startOperation({
      category: 'studio-execution',
      level: LOADING_LEVELS.EXECUTION,
      stage: 'Compiling...',
      cancellable: true,
      onCancel: cancelSpy,
      initialState: OPERATION_STATES.PROCESSING,
    });

    let op = store.getOperation(opId);
    expect(op.progress).toBeNull();
    expect(op.progressAvailable).toBe(false);

    store.cancelOperation(opId);
    expect(cancelSpy).toHaveBeenCalledTimes(1);
    op = store.getOperation(opId);
    expect(op.state).toBe(OPERATION_STATES.CANCELLED);

    // Stale completion after cancel is ignored
    store.completeOperation(opId, 'Should not overwrite');
    expect(store.getOperation(opId).state).toBe(OPERATION_STATES.CANCELLED);

    // Route preloader respects saveData
    resetPreloadedRoutesForTest();
    Object.defineProperty(navigator, 'connection', {
      configurable: true,
      value: { saveData: true, effectiveType: '4g' },
    });
    expect(canPreloadRoutes()).toBe(false);
    expect(scheduleRoutePreload('/algorithms')).toBe(false);
    Object.defineProperty(navigator, 'connection', {
      configurable: true,
      value: undefined,
    });
  });

  it('supports keyboard navigation in LanguageCapabilitySelect and honest storage quota error reporting', () => {
    const onChange = vi.fn();
    render(
      <MemoryRouter>
        <LanguageCapabilitySelect value="js-subset" onChange={onChange} />
      </MemoryRouter>
    );

    const combobox = screen.getByRole('combobox', { name: /Execution Language Mode/i });
    fireEvent.keyDown(combobox, { key: 'ArrowDown' });
    expect(screen.getByRole('listbox')).toBeInTheDocument();
    fireEvent.keyDown(combobox, { key: 'ArrowDown' });
    fireEvent.keyDown(combobox, { key: 'Enter' });
    expect(onChange).toHaveBeenCalledWith('python');

    // Storage quota failure must return ok: false
    const setItemSpy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      const err = new Error('QuotaExceededError');
      err.name = 'QuotaExceededError';
      throw err;
    });
    const saveRes = saveProjectWithStatus({
      id: 'proj-quota',
      name: 'Quota Test',
      files: [{ id: 'f1', name: 'main.js', language: 'js-subset', content: 'console.log(1);' }],
    });
    expect(saveRes.ok).toBe(false);
    expect(saveRes.error).toMatch(/quota/i);
    setItemSpy.mockRestore();

    // Corrupted JSON recovery preserves backup
    const scopedKey = getAccountScopedStorageKey('algolens_p07_projects_v2');
    localStorage.setItem(scopedKey, '{corrupted_json');
    const recovered = listProjects();
    expect(Array.isArray(recovered)).toBe(true);
    expect(recovered.length).toBeGreaterThan(0);
    expect(localStorage.getItem(`${scopedKey}::corrupted_backup`)).toBe('{corrupted_json');
  });

  it('fails closed for Python when runtimeManager is absent or assets are not installed', async () => {
    const inertSrcdoc = buildSandboxSrcdoc();
    expect(inertSrcdoc).toContain("default-src 'none'");
    expect(inertSrcdoc).not.toContain('pyodide.js');
    expect(inertSrcdoc).not.toContain('importScripts');
    expect(inertSrcdoc).not.toContain('new Worker');

    // Forged postMessage with mismatched event.source must be ignored
    const statusSpy = vi.fn();
    const client = createPythonSandboxClient({ onStatusChange: statusSpy });
    expect(client.getStatus()).toBe('unavailable');
    expect(client.isAvailable()).toBe(false);
    await expect(client.initialize()).rejects.toThrow(/Pyodide core assets/i);
    statusSpy.mockClear();
    window.dispatchEvent(
      new MessageEvent('message', {
        data: { __algolensPython: true, type: 'ready', channelId: 'forged', jobId: 'py-init-1' },
        source: window,
      })
    );
    expect(statusSpy).not.toHaveBeenCalled();
    client.dispose();
  });

  it('clears WebByte full-viewport web overlay on error, cancel, and idle states', () => {
    expect(isWebOverlayVisible(MASCOT_STATES.WEB_EXPANDING)).toBe(true);
    expect(isWebOverlayVisible(MASCOT_STATES.ERROR)).toBe(false);
    expect(isWebOverlayVisible(MASCOT_STATES.CANCELLED)).toBe(false);
    expect(isWebOverlayVisible(MASCOT_STATES.HANGING_IDLE)).toBe(false);

    const geom = computeFullScreenWebGeometry({ x: 1180, y: 120 }, 1280, 720);
    expect(geom.radials.length).toBe(16);
    expect(geom.rings.length).toBe(6);
    expect(geom.maxR).toBeGreaterThanOrEqual(Math.hypot(640, 331));
  });
});
