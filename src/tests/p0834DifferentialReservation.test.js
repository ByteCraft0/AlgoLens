import { describe, it, expect, vi } from 'vitest';

import {
  createDifferentialReservation,
} from '../intelligence/differentialReservation.js';

function deferred() {
  let resolve;
  const promise = new Promise(res => {
    resolve = res;
  });

  return { promise, resolve };
}

function setup() {
  let activeId = 'diff-1';

  const controller = {
    run: vi.fn().mockResolvedValue({
      ok: true,
      stdout: '42',
    }),
  };

  const releaseOperation = vi.fn(id => {
    if (activeId === id) activeId = null;
  });

  const cancelOperation = vi.fn(id => {
    if (activeId === id) activeId = null;
  });

  const reservation = createDifferentialReservation({
    controller,
    operationId: 'diff-1',
    ownsOperation: id => activeId === id,
    releaseOperation,
    cancelOperation,
  });

  return {
    reservation,
    controller,
    releaseOperation,
    cancelOperation,
    replaceOwner(id) {
      activeId = id;
    },
    getOwner() {
      return activeId;
    },
  };
}

describe('Batch 16.4.4C43 - Differential reservation', () => {
  it('recognizes active ownership', () => {
    const { reservation } = setup();

    expect(reservation.isActive()).toBe(true);
  });

  it('forwards execution through its reserved controller', async () => {
    const { reservation, controller } = setup();

    const params = { stdin: '1 2 3' };

    const result = await reservation.controller.run(params);

    expect(result.ok).toBe(true);

    expect(controller.run)
      .toHaveBeenCalledExactlyOnceWith(params);
  });

  it('retains ownership between sequential executions', async () => {
    const { reservation, controller } = setup();

    await reservation.controller.run({});
    await reservation.controller.run({});

    expect(reservation.isActive()).toBe(true);
    expect(controller.run).toHaveBeenCalledTimes(2);
  });

  it('rejects execution after reservation release', async () => {
    const { reservation, controller } = setup();

    reservation.release();

    expect(
      (await reservation.controller.run({})).cancelled
    ).toBe(true);

    expect(controller.run).not.toHaveBeenCalled();
  });

  it('rejects execution after ownership replacement', async () => {
    const context = setup();

    context.replaceOwner('run-2');

    expect(
      (await context.reservation.controller.run({})).cancelled
    ).toBe(true);

    expect(context.controller.run).not.toHaveBeenCalled();
  });

  it('discards a result settling after ownership replacement', async () => {
    const context = setup();
    const gate = deferred();

    context.controller.run.mockImplementationOnce(
      () => gate.promise
    );

    const pending = context.reservation.controller.run({});

    context.replaceOwner('run-2');

    gate.resolve({ ok: true, stdout: 'obsolete' });

    expect((await pending).cancelled).toBe(true);
  });

  it('blocks overlapping runs inside a reservation', async () => {
    const context = setup();
    const gate = deferred();

    context.controller.run.mockImplementationOnce(
      () => gate.promise
    );

    const pending = context.reservation.controller.run({});

    const overlapping =
      await context.reservation.controller.run({});

    expect(overlapping.ok).toBe(false);
    expect(overlapping.error).toMatch(/already active/i);
    expect(context.controller.run).toHaveBeenCalledTimes(1);

    gate.resolve({ ok: true, stdout: '42' });
    await pending;
  });

  it('releases the active reservation exactly once', () => {
    const context = setup();

    expect(context.reservation.release()).toBe(true);
    expect(context.reservation.release()).toBe(false);

    expect(context.releaseOperation)
      .toHaveBeenCalledExactlyOnceWith('diff-1');

    expect(context.getOwner()).toBeNull();
  });

  it('cannot release a newer owner', () => {
    const context = setup();

    context.replaceOwner('run-2');

    expect(context.reservation.release()).toBe(false);

    expect(context.releaseOperation).not.toHaveBeenCalled();

    expect(context.getOwner()).toBe('run-2');
  });

  it('cancels only its own active operation', () => {
    const context = setup();

    expect(context.reservation.cancel()).toBe(true);

    expect(context.cancelOperation)
      .toHaveBeenCalledExactlyOnceWith('diff-1');

    expect(context.reservation.isActive()).toBe(false);
  });

  it('cannot cancel a replacement owner', () => {
    const context = setup();

    context.replaceOwner('run-2');

    expect(context.reservation.cancel()).toBe(false);
    expect(context.cancelOperation).not.toHaveBeenCalled();
  });

  it('discards results after explicit cancellation', async () => {
    const context = setup();
    const gate = deferred();

    context.controller.run.mockImplementationOnce(
      () => gate.promise
    );

    const pending = context.reservation.controller.run({});

    context.reservation.cancel();

    gate.resolve({ ok: true, stdout: 'obsolete' });

    expect((await pending).cancelled).toBe(true);
  });

  it('cancels instead of releasing an unfinished run', async () => {
    const context = setup();
    const gate = deferred();

    context.controller.run.mockImplementationOnce(
      () => gate.promise
    );

    const pending = context.reservation.controller.run({});

    context.reservation.release();

    expect(context.cancelOperation)
      .toHaveBeenCalledExactlyOnceWith('diff-1');

    expect(context.releaseOperation).not.toHaveBeenCalled();

    gate.resolve({ ok: true, stdout: 'obsolete' });

    expect((await pending).cancelled).toBe(true);
  });

  it('permits another run after a rejected promise settles', async () => {
    const context = setup();

    context.controller.run.mockRejectedValueOnce(
      new Error('Runtime failure')
    );

    await expect(
      context.reservation.controller.run({})
    ).rejects.toThrow('Runtime failure');

    const result = await context.reservation.controller.run({});

    expect(result.ok).toBe(true);
  });

  it('fails closed when ownership verification throws', async () => {
    const controller = { run: vi.fn() };

    const reservation = createDifferentialReservation({
      controller,
      operationId: 'diff-1',
      ownsOperation() {
        throw new Error('Ownership unavailable');
      },
      releaseOperation: vi.fn(),
      cancelOperation: vi.fn(),
    });

    expect(reservation.isActive()).toBe(false);

    expect(
      (await reservation.controller.run({})).cancelled
    ).toBe(true);

    expect(controller.run).not.toHaveBeenCalled();
  });
});