import { describe, it, expect, vi } from 'vitest';

import {
  normalizeExecutionError,
  ExecutionError,
  EXECUTION_ERROR_CODES,
} from '../execution/executionErrors.js';

import {
  normalizeExecutionResult,
  EXECUTION_STATUS,
} from '../execution/executionContract.js';

import {
  createCodeStudioWorkerClient,
} from '../codestudio/codeStudioWorkerClient.js';

import {
  createLocalJsAdapter,
} from '../execution/adapters/localJsAdapter.js';

import {
  createLocalPythonAdapter,
} from '../execution/adapters/localPythonAdapter.js';

const CODES = EXECUTION_ERROR_CODES;

function fakeWorker() {
  const listeners = new Map();

  return {
    addEventListener(type, callback) {
      const list = listeners.get(type) || [];
      list.push(callback);
      listeners.set(type, list);
    },

    emit(type, event) {
      for (const callback of listeners.get(type) || []) {
        callback(event);
      }
    },

    postMessage: vi.fn(),
    terminate: vi.fn(),
  };
}

describe('Accelerated B2 - Error normalization', () => {
  it.each([
    null,
    undefined,
    false,
    42,
    {},
    { message: 123 },
    { message: {} },
    { message: [] },
  ])('safely normalizes malformed errors', error => {
    expect(normalizeExecutionError(error))
      .toEqual({
        code: CODES.RUNTIME_ERROR,
        message: 'Execution failed.',
      });
  });

  it.each([
    CODES.VALIDATION_ERROR,
    CODES.UNSUPPORTED_RUNTIME,
    CODES.RUNTIME_NOT_INSTALLED,
    CODES.INTEGRITY_ERROR,
    CODES.STORAGE_QUOTA_EXCEEDED,
    CODES.TIMEOUT,
    CODES.CANCELLED,
    CODES.COMPILE_ERROR,
    CODES.RUNTIME_ERROR,
    CODES.NETWORK_ERROR,
  ])('preserves explicit error code %s', code => {
    expect(normalizeExecutionError(
      new ExecutionError('Explicit error', code)
    )).toEqual({
      code,
      message: 'Explicit error',
    });
  });

  it.each([
    ['Execution timed out', CODES.TIMEOUT],
    ['Worker timeout', CODES.TIMEOUT],
    ['Exceeded wall-clock limit', CODES.TIMEOUT],
    ['Integrity validation failed', CODES.INTEGRITY_ERROR],
    ['SHA-256 mismatch', CODES.INTEGRITY_ERROR],
    ['Storage quota exceeded', CODES.STORAGE_QUOTA_EXCEEDED],
    ['Network unavailable', CODES.NETWORK_ERROR],
    ['Failed to fetch', CODES.NETWORK_ERROR],
    ['Offline', CODES.NETWORK_ERROR],
    ['Unexpected failure', CODES.RUNTIME_ERROR],
  ])('classifies %s', (message, code) => {
    expect(normalizeExecutionError(message).code)
      .toBe(code);
  });

  it('recognizes AbortError', () => {
    expect(normalizeExecutionError(
      new DOMException('Cancelled', 'AbortError')
    ).code).toBe(CODES.CANCELLED);
  });

  it('recognizes TimeoutError without message matching', () => {
    expect(normalizeExecutionError(
      new DOMException('', 'TimeoutError')
    ).code).toBe(CODES.TIMEOUT);
  });

  it('recognizes browser quota errors by name', () => {
    expect(normalizeExecutionError(
      new DOMException('', 'QuotaExceededError')
    ).code).toBe(CODES.STORAGE_QUOTA_EXCEEDED);
  });

  it('bounds explicit error messages', () => {
    const result = normalizeExecutionError(
      new ExecutionError('x'.repeat(10000))
    );

    expect(result.message).toHaveLength(400);
  });

  it('handles throwing error properties', () => {
    const error = {
      get message() {
        throw new Error('Unavailable');
      },
    };

    expect(normalizeExecutionError(error).message)
      .toBe('Execution failed.');
  });

  it('normalizes invalid fallback messages', () => {
    expect(normalizeExecutionError(null, 42).message)
      .toBe('Execution failed.');
  });

  it('preserves a valid fallback', () => {
    expect(normalizeExecutionError(null, 'Fallback').message)
      .toBe('Fallback');
  });

  it('does not make an unverified persistence claim', () => {
    expect(
      normalizeExecutionError('Network error').message
    ).not.toMatch(/preserved locally/i);
  });
});

describe('Accelerated B2 - Result consistency', () => {
  it('handles null runtime responses', () => {
    expect(normalizeExecutionResult(null, null).ok)
      .toBe(false);
  });

  it('does not treat arbitrary truthy values as success', () => {
    expect(normalizeExecutionResult({
      ok: 'false',
    }).ok).toBe(false);
  });

  it('does not classify cancelled results as successful', () => {
    const result = normalizeExecutionResult({
      ok: true,
      status: EXECUTION_STATUS.COMPLETED,
      cancelled: true,
    });

    expect(result.ok).toBe(false);
    expect(result.status)
      .toBe(EXECUTION_STATUS.CANCELLED);
  });

  it('normalizes status-only cancellation', () => {
    const result = normalizeExecutionResult({
      ok: true,
      status: EXECUTION_STATUS.CANCELLED,
    });

    expect(result.cancelled).toBe(true);
    expect(result.ok).toBe(false);
  });

  it('normalizes the legacy timedOut field', () => {
    const result = normalizeExecutionResult({
      ok: true,
      timedOut: true,
    });

    expect(result.timeout).toBe(true);
    expect(result.ok).toBe(false);
    expect(result.status)
      .toBe(EXECUTION_STATUS.TIMEOUT);
  });

  it('normalizes status-only timeout', () => {
    expect(normalizeExecutionResult({
      status: EXECUTION_STATUS.TIMEOUT,
    }).timeout).toBe(true);
  });

  it('rejects success with failure status', () => {
    expect(normalizeExecutionResult({
      ok: true,
      status: EXECUTION_STATUS.COMPILE_ERROR,
    }).ok).toBe(false);
  });

  it('rejects completed status with failed execution', () => {
    expect(normalizeExecutionResult({
      ok: false,
      status: EXECUTION_STATUS.COMPLETED,
    }).status).toBe(EXECUTION_STATUS.RUNTIME_ERROR);
  });

  it('does not assume cancellation means termination', () => {
    expect(normalizeExecutionResult({
      cancelled: true,
    }).cancellationConfirmed).toBe(false);
  });

  it('preserves explicitly confirmed cancellation', () => {
    expect(normalizeExecutionResult({
      cancelled: true,
      cancellationConfirmed: true,
    }).cancellationConfirmed).toBe(true);
  });

  it('does not confirm cancellation on completed execution', () => {
    expect(normalizeExecutionResult({
      ok: true,
      cancellationConfirmed: true,
    }).cancellationConfirmed).toBe(false);
  });

  it('preserves successful execution output', () => {
    const result = normalizeExecutionResult({
      ok: true,
      stdout: '42',
      executionDurationMs: 2,
    });

    expect(result).toMatchObject({
      ok: true,
      stdout: '42',
      status: EXECUTION_STATUS.COMPLETED,
      executionDurationMs: 2,
    });
  });
});

describe('Accelerated B2 - Worker ownership', () => {
  it('ignores errors from a superseded worker', async () => {
    const first = fakeWorker();
    const second = fakeWorker();

    const factory = vi.fn()
      .mockReturnValueOnce(first)
      .mockReturnValueOnce(second);

    const client = createCodeStudioWorkerClient({
      workerFactory: factory,
      allowMainThreadFallback: false,
    });

    const a = client.execute({
      source: 'console.log(1);',
    });

    const aRejected = expect(a)
      .rejects.toMatchObject({
        name: 'AbortError',
      });

    const b = client.execute({
      source: 'console.log(2);',
    });

    first.emit('error', {
      message: 'Obsolete worker error',
    });

    const job = second.postMessage.mock.calls[0][0];

    second.emit('message', {
      data: {
        type: 'result',
        jobId: job.jobId,
        payload: { ok: true, output: ['2'] },
      },
    });

    await aRejected;

    await expect(b).resolves.toMatchObject({
      ok: true,
      output: ['2'],
    });

    client.dispose();
  });

  it('reports confirmed worker termination', async () => {
    const worker = fakeWorker();

    const client = createCodeStudioWorkerClient({
      workerFactory: () => worker,
    });

    const pending = client.execute({
      source: 'console.log(1);',
    });

    const rejection = expect(pending)
      .rejects.toMatchObject({
        name: 'AbortError',
        cancellationConfirmed: true,
      });

    expect(client.cancel().confirmed).toBe(true);

    await rejection;

    expect(worker.terminate)
      .toHaveBeenCalledTimes(1);

    client.dispose();
  });

  it('blocks new jobs after failed worker termination', async () => {
    const worker = fakeWorker();

    worker.terminate.mockImplementation(() => {
      throw new Error('Termination failure');
    });

    const factory = vi.fn(() => worker);

    const client = createCodeStudioWorkerClient({
      workerFactory: factory,
    });

    const pending = client.execute({
      source: 'console.log(1);',
    });

    const rejection = expect(pending)
      .rejects.toMatchObject({
        name: 'AbortError',
        cancellationConfirmed: false,
      });

    expect(client.cancel().confirmed).toBe(false);

    await rejection;

    await expect(client.execute({
      source: 'console.log(2);',
    })).rejects.toThrow(/termination is unconfirmed/);

    expect(factory).toHaveBeenCalledTimes(1);
  });

  it('handles synchronous worker message failures', async () => {
    const worker = fakeWorker();

    worker.postMessage.mockImplementation(() => {
      throw new Error('Message failed');
    });

    const client = createCodeStudioWorkerClient({
      workerFactory: () => worker,
    });

    await expect(client.execute({
      source: 'console.log(1);',
    })).rejects.toThrow('Message failed');

    expect(worker.terminate)
      .toHaveBeenCalledTimes(1);

    client.dispose();
  });

  it('handles malformed worker results', async () => {
    const worker = fakeWorker();

    const client = createCodeStudioWorkerClient({
      workerFactory: () => worker,
    });

    const pending = client.execute({
      source: 'console.log(1);',
    });

    const job = worker.postMessage.mock.calls[0][0];

    worker.emit('message', {
      data: {
        type: 'result',
        jobId: job.jobId,
        payload: {},
      },
    });

    await expect(pending)
      .rejects.toThrow(/invalid.*worker response/i);

    client.dispose();
  });

  it('handles worker message decoding errors', async () => {
    const worker = fakeWorker();

    const client = createCodeStudioWorkerClient({
      workerFactory: () => worker,
    });

    const pending = client.execute({
      source: 'console.log(1);',
    });

    worker.emit('messageerror', {});

    await expect(pending)
      .rejects.toThrow(/worker crashed/i);

    expect(worker.terminate)
      .toHaveBeenCalledTimes(1);

    client.dispose();
  });
});

describe('Accelerated B2 - Adapter cancellation', () => {
  it.each([
    createLocalJsAdapter,
    createLocalPythonAdapter,
  ])('does not fabricate cancellation confirmation', factory => {
    const adapter = factory({
      client: {
        cancel: () => undefined,
      },
    });

    expect(adapter.cancel().confirmed)
      .toBe(false);
  });

  it.each([
    createLocalJsAdapter,
    createLocalPythonAdapter,
  ])('preserves actual cancellation confirmation', factory => {
    const adapter = factory({
      client: {
        cancel: () => ({ confirmed: true }),
      },
    });

    expect(adapter.cancel().confirmed)
      .toBe(true);
  });
});

import {
  createPythonSandboxClient,
  PYTHON_RUNTIME_STATUS,
} from '../codestudio/pythonSandboxClient.js';

import {
  createExecutionController,
} from '../execution/executionController.js';

function deferredRuntime() {
  let resolve;
  let reject;

  const promise = new Promise((a, b) => {
    resolve = a;
    reject = b;
  });

  return { promise, resolve, reject };
}

function pythonRuntime() {
  return {
    version: '3.12',
    execute: vi.fn(async () => ({
      ok: true,
      output: ['42'],
      stderr: [],
    })),
    dispose: vi.fn(),
  };
}

describe('Accelerated B2 - Python lifecycle', () => {
  it('deduplicates concurrent initialization', async () => {
    const gate = deferredRuntime();
    const runtime = pythonRuntime();

    const factory = vi.fn(
      () => gate.promise
    );

    const client = createPythonSandboxClient({
      runtimeFactory: factory,
    });

    const a = client.initialize();
    const b = client.initialize();

    expect(factory).toHaveBeenCalledTimes(1);

    gate.resolve(runtime);

    await Promise.all([a, b]);

    expect(client.getStatus())
      .toBe(PYTHON_RUNTIME_STATUS.READY);

    client.dispose();
  });

  it('discards runtime initialization completed after cancellation', async () => {
    const gate = deferredRuntime();
    const runtime = pythonRuntime();

    const client = createPythonSandboxClient({
      runtimeFactory: () => gate.promise,
    });

    const pending = client.initialize();

    const rejection = expect(pending)
      .rejects.toMatchObject({
        name: 'AbortError',
      });

    client.cancel();

    gate.resolve(runtime);

    await rejection;

    expect(runtime.dispose)
      .toHaveBeenCalledTimes(1);

    expect(client.getStatus())
      .toBe(PYTHON_RUNTIME_STATUS.IDLE);
  });

  it('does not execute after cancelled initialization', async () => {
    const gate = deferredRuntime();
    const runtime = pythonRuntime();

    const client = createPythonSandboxClient({
      runtimeFactory: () => gate.promise,
    });

    const pending = client.execute({
      source: 'print(42)',
    });

    const rejection = expect(pending)
      .rejects.toMatchObject({
        name: 'AbortError',
      });

    client.cancel();

    gate.resolve(runtime);

    await rejection;

    expect(runtime.execute)
      .not.toHaveBeenCalled();
  });

  it('does not let obsolete initialization destroy a newer runtime', async () => {
    const gate = deferredRuntime();
    const oldRuntime = pythonRuntime();
    const newRuntime = pythonRuntime();

    const factory = vi.fn()
      .mockReturnValueOnce(gate.promise)
      .mockResolvedValueOnce(newRuntime);

    const client = createPythonSandboxClient({
      runtimeFactory: factory,
    });

    const a = client.initialize();

    const rejection = expect(a)
      .rejects.toMatchObject({
        name: 'AbortError',
      });

    client.cancel();

    await client.initialize();

    gate.resolve(oldRuntime);

    await rejection;

    expect(oldRuntime.dispose)
      .toHaveBeenCalledTimes(1);

    expect(newRuntime.dispose)
      .not.toHaveBeenCalled();

    expect(client.getStatus())
      .toBe(PYTHON_RUNTIME_STATUS.READY);

    client.dispose();
  });

  it('discards initialization completed after disposal', async () => {
    const gate = deferredRuntime();
    const runtime = pythonRuntime();

    const client = createPythonSandboxClient({
      runtimeFactory: () => gate.promise,
    });

    const pending = client.initialize();

    const rejection = expect(pending)
      .rejects.toMatchObject({
        name: 'AbortError',
      });

    client.dispose();
    gate.resolve(runtime);

    await rejection;

    expect(runtime.dispose)
      .toHaveBeenCalledTimes(1);
  });

  it('reports unconfirmed runtime termination', async () => {
    const runtime = pythonRuntime();

    runtime.dispose.mockImplementation(() => {
      throw new Error('Termination failed');
    });

    const client = createPythonSandboxClient({
      runtimeFactory: async () => runtime,
    });

    await client.initialize();

    expect(client.cancel().confirmed)
      .toBe(false);

    await expect(client.initialize())
      .rejects.toThrow(/termination is unconfirmed/);
  });

  it('does not leave an execution pending after environment reset', async () => {
    const runtime = pythonRuntime();
    const gate = deferredRuntime();

    runtime.execute.mockReturnValue(gate.promise);

    const client = createPythonSandboxClient({
      runtimeFactory: async () => runtime,
    });

    await client.initialize();

    const pending = client.execute({
      source: 'print(42)',
    });

    const rejection = expect(pending)
      .rejects.toMatchObject({
        name: 'AbortError',
      });

    await Promise.resolve();

    client.resetEnvironment();

    await rejection;

    gate.resolve({
      ok: true,
      output: ['obsolete'],
    });

    await Promise.resolve();

    expect(client.getStatus())
      .toBe(PYTHON_RUNTIME_STATUS.IDLE);
  });

  it('does not restart a cancelled adapter after initialization', async () => {
    const gate = deferredRuntime();

    const client = {
      isAvailable: () => true,

      getStatus: () =>
        PYTHON_RUNTIME_STATUS.IDLE,

      initialize: () => gate.promise,

      getVersion: () => '3.12',

      execute: vi.fn(),

      cancel: () => ({
        confirmed: true,
      }),
    };

    const adapter = createLocalPythonAdapter({
      client,
    });

    const pending = adapter.execute({
      requestId: 'python-race',
      sourceFiles: [{
        name: 'main.py',
        content: 'print(42)',
      }],
      entryFile: 'main.py',
      stdin: '',
    });

    adapter.cancel();

    gate.resolve({ version: '3.12' });

    const result = await pending;

    expect(result.cancelled).toBe(true);

    expect(client.execute)
      .not.toHaveBeenCalled();
  });
});

describe('Accelerated B2 - Account reset', () => {
  function reusableAdapter() {
    return {
      execute: vi.fn(async () => ({
        ok: true,
        stdout: '42',
      })),

      cancel: vi.fn(() => ({
        confirmed: true,
      })),

      dispose: vi.fn(),
    };
  }

  it('preserves reusable adapters across account resets', async () => {
    const js = reusableAdapter();
    const python = reusableAdapter();
    const c = reusableAdapter();
    const cpp = reusableAdapter();
    const java = reusableAdapter();

    python.resetEnvironment = vi.fn(() => ({
      confirmed: true,
    }));

    const controller = createExecutionController({
      runtimeManager: {},
      jsAdapter: js,
      pythonAdapter: python,
      cAdapter: c,
      cppAdapter: cpp,
      javaAdapter: java,
    });

    expect(
      controller.resetOnAccountChange().confirmed
    ).toBe(true);

    for (const adapter of [
      js, python, c, cpp, java,
    ]) {
      expect(adapter.dispose)
        .not.toHaveBeenCalled();
    }

    const result = await controller.run({
      languageId: 'java',
      entryFile: 'Main.java',
      source: 'class Main {}',
    });

    expect(result.ok).toBe(true);

    expect(java.execute)
      .toHaveBeenCalledTimes(1);

    controller.dispose();
  });

  it('blocks execution after unconfirmed account cleanup', async () => {
    const js = reusableAdapter();
    const python = reusableAdapter();
    const c = reusableAdapter();
    const cpp = reusableAdapter();
    const java = reusableAdapter();

    java.cancel.mockReturnValue({
      confirmed: false,
    });

    const controller = createExecutionController({
      runtimeManager: {},
      jsAdapter: js,
      pythonAdapter: python,
      cAdapter: c,
      cppAdapter: cpp,
      javaAdapter: java,
    });

    expect(
      controller.resetOnAccountChange().confirmed
    ).toBe(false);

    const result = await controller.run({
      languageId: 'js-subset',
      source: 'console.log(42);',
    });

    expect(result.ok).toBe(false);

    expect(js.execute)
      .not.toHaveBeenCalled();

    controller.dispose();
  });
});
