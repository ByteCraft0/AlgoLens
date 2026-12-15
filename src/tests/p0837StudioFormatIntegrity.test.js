import { describe, it, expect, vi } from 'vitest';

import {
  runOwnedDocumentFormat,
} from '../codestudio/ownedDocumentFormat.js';

import {
  formatCodeLocally,
} from '../codestudio/formatter.js';

function deferred() {
  let resolve;
  let reject;

  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });

  return { promise, resolve, reject };
}

function fixture(overrides = {}) {
  const ownership = { active: true };

  const formatter = vi.fn(() => ({
    supported: true,
    changed: true,
    formatted: 'int x = 1;',
    message: 'Formatted',
  }));

  const options = {
    source: 'int x=1;',
    language: 'c',
    loadFormatter: vi.fn(async () => ({
      formatCodeLocally: formatter,
    })),
    isCurrent: () => ownership.active,
    apply: vi.fn(),
    notify: vi.fn(),
    ...overrides,
  };

  return { ownership, formatter, options };
}

describe('Batch 4 - Studio formatter ownership', () => {
  it('applies an owned formatter result exactly once', async () => {
    const { options, formatter } = fixture();

    const result = await runOwnedDocumentFormat(options);

    expect(result.status).toBe('applied');

    expect(formatter).toHaveBeenCalledWith(
      'int x=1;',
      'c'
    );

    expect(options.apply).toHaveBeenCalledTimes(1);
    expect(options.apply).toHaveBeenCalledWith('int x = 1;');

    expect(options.notify).toHaveBeenCalledWith('Formatted');
  });

  it('does not load a formatter for an obsolete request', async () => {
    const { options, ownership } = fixture();

    ownership.active = false;

    const result = await runOwnedDocumentFormat(options);

    expect(result.status).toBe('cancelled');
    expect(options.loadFormatter).not.toHaveBeenCalled();
    expect(options.apply).not.toHaveBeenCalled();
    expect(options.notify).not.toHaveBeenCalled();
  });

  it.each([
    'document edit',
    'file switch',
    'project switch',
    'account switch',
    'unmount',
    'new formatter request',
  ])('rejects an invalidated request after %s', async () => {
    const gate = deferred();

    const {
      options,
      ownership,
      formatter,
    } = fixture();

    options.loadFormatter.mockReturnValue(gate.promise);

    const operation = runOwnedDocumentFormat(options);

    ownership.active = false;

    gate.resolve({
      formatCodeLocally: formatter,
    });

    expect(await operation).toEqual({
      status: 'cancelled',
    });

    expect(formatter).not.toHaveBeenCalled();
    expect(options.apply).not.toHaveBeenCalled();
    expect(options.notify).not.toHaveBeenCalled();
  });

  it('suppresses obsolete import errors', async () => {
    const gate = deferred();

    const { options, ownership } = fixture();

    options.loadFormatter.mockReturnValue(gate.promise);

    const operation = runOwnedDocumentFormat(options);

    ownership.active = false;

    gate.reject(new Error('Obsolete import'));

    expect(await operation).toEqual({
      status: 'cancelled',
    });

    expect(options.notify).not.toHaveBeenCalled();
    expect(options.apply).not.toHaveBeenCalled();
  });

  it('reports a current import failure', async () => {
    const { options } = fixture();

    options.loadFormatter.mockRejectedValue(
      new Error('Import failed')
    );

    expect(await runOwnedDocumentFormat(options)).toEqual({
      status: 'error',
    });

    expect(options.notify).toHaveBeenCalledWith(
      'Unable to load or apply local formatter.'
    );

    expect(options.apply).not.toHaveBeenCalled();
  });

  it('preserves source for unsupported formatting', async () => {
    const { options, formatter } = fixture();

    formatter.mockReturnValue({
      supported: false,
      changed: false,
      message: 'Unsupported syntax',
    });

    expect(await runOwnedDocumentFormat(options)).toEqual({
      status: 'unsupported',
    });

    expect(options.notify).toHaveBeenCalledWith(
      'Unsupported syntax'
    );

    expect(options.apply).not.toHaveBeenCalled();
  });

  it('does not modify unchanged source', async () => {
    const { options, formatter } = fixture();

    formatter.mockReturnValue({
      supported: true,
      changed: false,
      formatted: options.source,
      message: 'Already formatted',
    });

    expect(await runOwnedDocumentFormat(options)).toEqual({
      status: 'unchanged',
    });

    expect(options.apply).not.toHaveBeenCalled();
  });

  it('rejects a malformed formatter module', async () => {
    const { options } = fixture();

    options.loadFormatter.mockResolvedValue({});

    expect(await runOwnedDocumentFormat(options)).toEqual({
      status: 'error',
    });

    expect(options.apply).not.toHaveBeenCalled();
  });

  it.each([
    null,
    {},
    { supported: 'yes' },
    {
      supported: true,
      changed: true,
      formatted: null,
    },
  ])('rejects malformed formatter result %j', async value => {
    const { options, formatter } = fixture();

    formatter.mockReturnValue(value);

    expect(await runOwnedDocumentFormat(options)).toEqual({
      status: 'error',
    });

    expect(options.apply).not.toHaveBeenCalled();
  });

  it('checks ownership again after formatting', async () => {
    const {
      options,
      ownership,
      formatter,
    } = fixture();

    formatter.mockImplementation(() => {
      ownership.active = false;

      return {
        supported: true,
        changed: true,
        formatted: 'obsolete',
      };
    });

    expect(await runOwnedDocumentFormat(options)).toEqual({
      status: 'cancelled',
    });

    expect(options.apply).not.toHaveBeenCalled();
    expect(options.notify).not.toHaveBeenCalled();
  });

  it('handles ownership invalidation during application', async () => {
    const { options, ownership } = fixture();

    options.apply.mockImplementation(() => {
      ownership.active = false;
    });

    expect(await runOwnedDocumentFormat(options)).toEqual({
      status: 'applied',
    });

    expect(options.apply).toHaveBeenCalledTimes(1);
    expect(options.notify).not.toHaveBeenCalled();
  });

  it('integrates with the real local formatter', async () => {
    const source = 'int main() {\nreturn 0;\n}';

    const expected = formatCodeLocally(source, 'c');

    expect(expected.supported).toBe(true);
    expect(expected.changed).toBe(true);

    const { options } = fixture({
      source,
      loadFormatter: async () => ({
        formatCodeLocally,
      }),
    });

    const result = await runOwnedDocumentFormat(options);

    expect(result.status).toBe('applied');

    expect(options.apply).toHaveBeenCalledWith(
      expected.formatted
    );
  });
});