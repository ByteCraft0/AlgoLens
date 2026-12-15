import { describe, it, expect, afterEach, vi } from 'vitest';

import {
  createExecutionController,
} from '../execution/executionController.js';

import {
  EXECUTION_STATUS,
  EXECUTION_LOCATION,
} from '../execution/executionContract.js';

const controllers = [];

function disposeController(controller) {
  const index = controllers.indexOf(controller);

  if (index !== -1) {
    controllers.splice(index, 1);
  }

  controller.dispose();
}

function deferred() {
  let resolve;
  let reject;

  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });

  return { promise, resolve, reject };
}

function request(requestId = 'request-1') {
  return {
    requestId,
    languageId: 'js-subset',
    entryFile: 'main.js',
    sourceFiles: [{
      name: 'main.js',
      content: 'console.log(42);',
    }],
    stdin: '',
    mode: 'run',
  };
}

function success(requestId, output = '42') {
  return {
    requestId,
    languageId: 'js-subset',
    executionLocation: EXECUTION_LOCATION.NONE,
    status: EXECUTION_STATUS.COMPLETED,
    ok: true,
    cancelled: false,
    stdout: output,
    events: [],
  };
}

function setup(execute) {
  const adapter = {
    languageId: 'js-subset',
    execute: vi.fn(execute),
    cancel: vi.fn(() => ({
      confirmed: true,
      mode: 'terminated',
    })),
    dispose: vi.fn(),
  };

  const controller = createExecutionController({
    jsAdapter: adapter,
  });

  const runtimeManager = controller.getRuntimeManager();

  controllers.push(controller);

  return { adapter, controller, runtimeManager };
}

afterEach(() => {
  for (const controller of controllers.splice(0)) {
    controller.dispose();
  }

  vi.restoreAllMocks();
});

describe('Batch 16.4.2A - Execution rejection lifecycle', () => {
  it('normalizes an active adapter rejection', async () => {
    const { controller } = setup(async () => {
      throw new Error('Synthetic execution failure');
    });

    const result = await controller.run(request());

    expect(result).toMatchObject({
      ok: false,
      cancelled: false,
      status: EXECUTION_STATUS.FAILED,
      error: 'Synthetic execution failure',
    });
  });

  it('normalizes non-Error adapter rejection values', async () => {
    const { controller } = setup(async () => {
      throw 'synthetic-failure';
    });

    const result = await controller.run(request());

    expect(result).toMatchObject({
      ok: false,
      status: EXECUTION_STATUS.FAILED,
      error: 'Execution failed unexpectedly.',
    });
  });

  it('treats AbortError as cancellation', async () => {
    const { controller } = setup(async () => {
      const error = new Error('Operation aborted');
      error.name = 'AbortError';
      throw error;
    });

    const result = await controller.run(request());

    expect(result).toMatchObject({
      ok: false,
      cancelled: true,
      status: EXECUTION_STATUS.CANCELLED,
    });
  });

  it('does not expose a rejection from a superseded execution', async () => {
    const first = deferred();
    const second = deferred();

    const { controller, adapter } = setup(req =>
      req.requestId === 'first'
        ? first.promise
        : second.promise
    );

    const pendingFirst = controller.run(request('first'));
    const pendingSecond = controller.run(request('second'));

    expect(adapter.cancel).toHaveBeenCalledTimes(1);

    first.reject(new Error('Obsolete execution error'));

    expect(await pendingFirst).toMatchObject({
      ok: false,
      cancelled: true,
      status: EXECUTION_STATUS.CANCELLED,
    });

    second.resolve(success('second'));

    expect(await pendingSecond).toMatchObject({
      requestId: 'second',
      ok: true,
    });
  });

  it('discards rejection after explicit cancellation', async () => {
    const gate = deferred();

    const { controller } = setup(() => gate.promise);

    const pending = controller.run(request());

    controller.cancel();

    gate.reject(new Error('Delayed cancellation rejection'));

    expect(await pending).toMatchObject({
      cancelled: true,
      status: EXECUTION_STATUS.CANCELLED,
    });
  });

  it('discards rejection after controller disposal', async () => {
    const gate = deferred();

    const { controller } = setup(() => gate.promise);

    const pending = controller.run(request());

    disposeController(controller);

    gate.reject(new Error('Disposed execution failure'));

    expect(await pending).toMatchObject({
      cancelled: true,
      status: EXECUTION_STATUS.CANCELLED,
    });
  });

  it('allows a new execution after an adapter rejection', async () => {
    let calls = 0;

    const { controller, adapter } = setup(async req => {
      calls += 1;

      if (calls === 1) {
        throw new Error('First execution failed');
      }

      return success(req.requestId);
    });

    expect(await controller.run(request('first')))
      .toMatchObject({ ok: false });

    expect(await controller.run(request('second')))
      .toMatchObject({ ok: true, requestId: 'second' });

    expect(adapter.execute).toHaveBeenCalledTimes(2);
  });
});

describe('Batch 16.4.2A - Cancellation integrity', () => {
  it('discards a successful result arriving after cancellation', async () => {
    const gate = deferred();

    const { controller, adapter } = setup(() => gate.promise);

    const pending = controller.run(request());

    expect(controller.cancel()).toMatchObject({
      confirmed: true,
    });

    gate.resolve(success('request-1'));

    expect(await pending).toMatchObject({
      ok: false,
      cancelled: true,
      status: EXECUTION_STATUS.CANCELLED,
    });

    expect(adapter.cancel).toHaveBeenCalledTimes(1);
  });

  it('does not clear a newer active execution when an old one settles', async () => {
    const first = deferred();
    const second = deferred();

    const { controller, adapter } = setup(req =>
      req.requestId === 'first'
        ? first.promise
        : second.promise
    );

    const pendingFirst = controller.run(request('first'));
    const pendingSecond = controller.run(request('second'));

    first.resolve(success('first'));

    expect(await pendingFirst).toMatchObject({
      cancelled: true,
    });

    controller.cancel();

    expect(adapter.cancel).toHaveBeenCalledTimes(2);

    second.resolve(success('second'));

    expect(await pendingSecond).toMatchObject({
      cancelled: true,
    });
  });

  it('reports adapter cancellation failure without throwing', async () => {
    const gate = deferred();

    const { controller, adapter } = setup(() => gate.promise);

    const pending = controller.run(request());

    adapter.cancel.mockImplementationOnce(() => {
      throw new Error('Synthetic cancellation failure');
    });

    expect(controller.cancel()).toMatchObject({
      confirmed: false,
      mode: 'error',
    });

    gate.resolve(success('request-1'));

    expect(await pending).toMatchObject({
      cancelled: true,
    });
  });

  it('does not start a replacement request if cancellation throws', async () => {
    const gate = deferred();

    const { controller, adapter } = setup(() => gate.promise);

    const first = controller.run(request('first'));

    adapter.cancel.mockImplementationOnce(() => {
      throw new Error('Synthetic cancellation failure');
    });

    const replacement = await controller.run(request('second'));

    expect(replacement).toMatchObject({
      ok: false,
      status: EXECUTION_STATUS.FAILED,
      error: 'Unable to cancel the previous execution safely.',
    });

    expect(adapter.execute).toHaveBeenCalledTimes(1);

    gate.resolve(success('first'));

    expect(await first).toMatchObject({
      cancelled: true,
    });
  });

  it('rejects further execution after disposal', async () => {
    const { controller, adapter } = setup(async req =>
      success(req.requestId)
    );

    disposeController(controller);

    const result = await controller.run(request());

    expect(result).toMatchObject({
      ok: false,
      cancelled: true,
      status: EXECUTION_STATUS.CANCELLED,
    });

    expect(adapter.execute).not.toHaveBeenCalled();
  });
});
