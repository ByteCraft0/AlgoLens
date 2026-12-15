import { describe, it, expect, vi, afterEach } from 'vitest';

import {
  createExecutionController,
} from '../execution/executionController.js';

import {
  createExecutionRegistry,
} from '../execution/executionRegistry.js';

import {
  EXECUTION_STATUS,
} from '../execution/executionContract.js';

const controllers = [];

function deferred() {
  let resolve;
  let reject;

  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });

  return { promise, resolve, reject };
}

function request(requestId = 'test-run') {
  return {
    requestId,
    languageId: 'js-subset',
    entryFile: 'main.js',
    sourceFiles: [{
      name: 'main.js',
      content: 'console.log(42);',
    }],
    mode: 'run',
    stdin: '',
  };
}

function completed() {
  return {
    ok: true,
    cancelled: false,
    status: EXECUTION_STATUS.COMPLETED,
    stdout: '42',
    events: [],
  };
}

function setup(execute, cancel) {
  const adapter = {
    execute: vi.fn(execute),
    cancel: vi.fn(cancel || (() => ({
      confirmed: true,
      mode: 'terminated',
    }))),
    dispose: vi.fn(),
  };

  const controller = createExecutionController({
    jsAdapter: adapter,
  });

  controllers.push(controller);

  return { controller, adapter };
}

afterEach(() => {
  for (const controller of controllers.splice(0)) {
    controller.dispose();
  }

  vi.restoreAllMocks();
});

describe('Batch 16.4.2B1 - Cancellation confirmation', () => {
  it('does not confuse stale-result rejection with termination confirmation', async () => {
    const gate = deferred();

    const { controller } = setup(() => gate.promise);

    const pending = controller.run(request());

    controller.cancel();

    gate.resolve(completed());

    expect(await pending).toMatchObject({
      ok: false,
      cancelled: true,
      cancellationConfirmed: false,
      status: EXECUTION_STATUS.CANCELLED,
    });
  });

  it('does not invent termination confirmation for an AbortError', async () => {
    const { controller } = setup(async () => {
      const error = new Error('Synthetic abort');
      error.name = 'AbortError';
      throw error;
    });

    expect(await controller.run(request()))
      .toMatchObject({
        cancelled: true,
        cancellationConfirmed: false,
      });
  });

  it.each([
    undefined,
    null,
    false,
    {},
    { confirmed: false },
  ])('blocks replacement after unconfirmed cancellation', async info => {
    const gate = deferred();

    const { controller, adapter } = setup(
      () => gate.promise,
      () => info
    );

    const pending = controller.run(request('first'));

    const second = await controller.run(request('second'));

    expect(second).toMatchObject({
      ok: false,
      status: EXECUTION_STATUS.FAILED,
    });

    expect(second.error).toContain('termination is unconfirmed');

    const third = await controller.run(request('third'));

    expect(third.ok).toBe(false);
    expect(adapter.execute).toHaveBeenCalledTimes(1);

    gate.resolve(completed());

    expect(await pending).toMatchObject({
      cancelled: true,
      cancellationConfirmed: false,
    });
  });

  it('blocks future runs after a cancellation exception', async () => {
    const gate = deferred();

    const { controller, adapter } = setup(
      () => gate.promise,
      () => {
        throw new Error('Synthetic cancellation failure');
      }
    );

    const pending = controller.run(request('first'));

    expect(controller.cancel()).toMatchObject({
      confirmed: false,
      mode: 'error',
    });

    expect(await controller.run(request('second')))
      .toMatchObject({
        ok: false,
        status: EXECUTION_STATUS.FAILED,
      });

    expect(controller.cancel()).toMatchObject({
      confirmed: false,
      mode: 'blocked',
    });

    expect(adapter.execute).toHaveBeenCalledTimes(1);

    gate.resolve(completed());

    expect(await pending).toMatchObject({
      cancelled: true,
    });
  });

  it('does not report idle confirmation while cancellation is blocked', async () => {
    const gate = deferred();

    const { controller } = setup(
      () => gate.promise,
      () => ({ confirmed: false })
    );

    const pending = controller.run(request());

    expect(controller.cancel()).toMatchObject({
      confirmed: false,
      mode: 'unconfirmed',
    });

    expect(controller.cancel()).toMatchObject({
      confirmed: false,
      mode: 'blocked',
    });

    gate.resolve(completed());
    await pending;
  });

  it('permits a new run after positively confirmed cancellation', async () => {
    const gate = deferred();

    const { controller, adapter } = setup(req =>
      req.requestId === 'first'
        ? gate.promise
        : Promise.resolve(completed())
    );

    const pending = controller.run(request('first'));

    expect(controller.cancel()).toMatchObject({
      confirmed: true,
    });

    expect(await controller.run(request('second')))
      .toMatchObject({ ok: true });

    gate.resolve(completed());

    expect(await pending).toMatchObject({
      cancelled: true,
    });

    expect(adapter.execute).toHaveBeenCalledTimes(2);
  });

  it('preserves idle cancellation semantics for an unused controller', () => {
    const { controller } = setup(async () => completed());

    expect(controller.cancel()).toEqual({
      confirmed: true,
      mode: 'idle',
    });
  });
});

describe('Batch 16.4.2B1 - Adapter registry disposal', () => {
  it('continues disposing other adapters after a disposal failure', () => {
    const jsAdapter = {
      dispose: vi.fn(() => {
        throw new Error('Synthetic JS disposal failure');
      }),
    };

    const pythonAdapter = { dispose: vi.fn() };
    const javaAdapter = { dispose: vi.fn() };

    const registry = createExecutionRegistry({
      jsAdapter,
      pythonAdapter,
      javaAdapter,
    });

    const report = registry.disposeAll();

    expect(jsAdapter.dispose).toHaveBeenCalledTimes(1);
    expect(pythonAdapter.dispose).toHaveBeenCalledTimes(1);
    expect(javaAdapter.dispose).toHaveBeenCalledTimes(1);

    expect(report).toEqual({
      ok: false,
      disposedCount: 3,
      failures: [{
        languageId: 'js-subset',
        error: 'Adapter disposal failed.',
      }],
    });

    expect(registry.hasAdapter('js-subset')).toBe(false);
    expect(registry.hasAdapter('python')).toBe(false);
    expect(registry.hasAdapter('java')).toBe(false);
  });

  it('disposes shared adapter instances only once', () => {
    const shared = { dispose: vi.fn() };

    const registry = createExecutionRegistry({
      cAdapter: shared,
      cppAdapter: shared,
    });

    expect(registry.disposeAll()).toEqual({
      ok: true,
      disposedCount: 1,
      failures: [],
    });

    expect(shared.dispose).toHaveBeenCalledTimes(1);
  });

  it('handles empty and already-cleared registries', () => {
    const registry = createExecutionRegistry();

    const expected = {
      ok: true,
      disposedCount: 0,
      failures: [],
    };

    expect(registry.disposeAll()).toEqual(expected);
    expect(registry.disposeAll()).toEqual(expected);
  });

  it('handles adapters without optional disposal methods', () => {
    const registry = createExecutionRegistry({
      jsAdapter: {},
    });

    expect(registry.disposeAll()).toEqual({
      ok: true,
      disposedCount: 1,
      failures: [],
    });

    expect(registry.getAdapter('js-subset')).toBeNull();
  });
});

describe('Batch 16.4.2B1 - Controller disposal lifecycle', () => {
  it('makes repeated disposal idempotent', () => {
    const { controller, adapter } = setup(async () => completed());

    const first = controller.dispose();
    const second = controller.dispose();

    expect(first.ok).toBe(true);
    expect(second).toEqual(first);

    expect(adapter.dispose).toHaveBeenCalledTimes(1);
  });

  it('reports adapter cleanup failure and still disposes owned runtime management', () => {
    const { controller, adapter } = setup(async () => completed());

    adapter.dispose.mockImplementation(() => {
      throw new Error('Synthetic cleanup failure');
    });

    const report = controller.dispose();

    expect(report.ok).toBe(false);
    expect(report.runtimeManagerDisposed).toBe(true);

    expect(report.adapters.failures).toContainEqual({
      languageId: 'js-subset',
      error: 'Adapter disposal failed.',
    });
  });

  it('reports unconfirmed termination during disposal', async () => {
    const gate = deferred();

    const { controller } = setup(
      () => gate.promise,
      () => ({ confirmed: false })
    );

    const pending = controller.run(request());

    const report = controller.dispose();

    expect(report.ok).toBe(false);
    expect(report.cancellation.confirmed).toBe(false);

    gate.resolve(completed());

    expect(await pending).toMatchObject({
      cancelled: true,
      cancellationConfirmed: false,
    });
  });

  it('does not dispose an externally owned Runtime Manager', () => {
    const owner = createExecutionController();
    controllers.push(owner);

    const runtimeManager = owner.getRuntimeManager();
    const disposeSpy = vi.spyOn(runtimeManager, 'dispose');

    const controller = createExecutionController({
      runtimeManager,
    });

    controllers.push(controller);

    const report = controller.dispose();

    expect(report.runtimeManagerDisposed).toBeNull();
    expect(disposeSpy).not.toHaveBeenCalled();
  });

  it('rejects execution after disposal even when cleanup fails', async () => {
    const { controller, adapter } = setup(async () => completed());

    adapter.dispose.mockImplementation(() => {
      throw new Error('Synthetic disposal failure');
    });

    expect(controller.dispose().ok).toBe(false);

    expect(await controller.run(request()))
      .toMatchObject({
        ok: false,
        cancelled: true,
        status: EXECUTION_STATUS.CANCELLED,
      });

    expect(adapter.execute).not.toHaveBeenCalled();
  });
});
