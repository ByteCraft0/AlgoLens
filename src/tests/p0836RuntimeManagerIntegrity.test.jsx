import { describe, it, expect, vi } from 'vitest';
import {
  render,
  screen,
  within,
  fireEvent,
  act,
  waitFor,
} from '@testing-library/react';

import {
  RuntimeManagerModal,
} from '../components/codestudio/RuntimeManagerModal.jsx';

import {
  RUNTIME_LIFECYCLE,
} from '../execution/runtimes/runtimeManager.js';

function deferred() {
  let resolve;
  let reject;

  const promise = new Promise((a, b) => {
    resolve = a;
    reject = b;
  });

  return { promise, resolve, reject };
}

function pythonCard() {
  return within(
    screen.getByTestId('runtime-card-python-pyodide')
  );
}

describe('Batch 3 - Runtime Manager integrity', () => {
  it('does not duplicate a pending installation', async () => {
    const gate = deferred();
    const install = vi.fn(() => gate.promise);

    render(
      <RuntimeManagerModal
        open
        onInstall={install}
      />
    );

    const button = pythonCard().getByRole(
      'button',
      { name: 'Install' }
    );

    fireEvent.click(button);
    fireEvent.click(button);

    expect(install).toHaveBeenCalledTimes(1);
    expect(install).toHaveBeenCalledWith('python-pyodide');
    expect(button.disabled).toBe(true);

    await act(async () => {
      gate.resolve({ ok: true });
    });

    expect(button.disabled).toBe(false);
  });

  it('reports rejected installation and permits retry', async () => {
    const install = vi.fn()
      .mockRejectedValueOnce(
        new Error('Installation interrupted')
      )
      .mockResolvedValueOnce({ ok: true });

    render(
      <RuntimeManagerModal
        open
        onInstall={install}
      />
    );

    const button = pythonCard().getByRole(
      'button',
      { name: 'Install' }
    );

    fireEvent.click(button);

    await waitFor(() => {
      expect(
        screen.getByRole('alert').textContent
      ).toContain('Installation interrupted');
    });

    expect(button.disabled).toBe(false);

    await act(async () => {
      fireEvent.click(button);
    });

    expect(install).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('reports explicit operation failure', async () => {
    render(
      <RuntimeManagerModal
        open
        onInstall={async () => ({ ok: false })}
      />
    );

    fireEvent.click(
      pythonCard().getByRole(
        'button',
        { name: 'Install' }
      )
    );

    await waitFor(() => {
      expect(
        screen.getByRole('alert').textContent
      ).toContain('could not be completed');
    });
  });

  it('prevents repeated removal while pending', async () => {
    const gate = deferred();
    const remove = vi.fn(() => gate.promise);

    render(
      <RuntimeManagerModal
        open
        runtimeStates={{
          'python-pyodide': {
            status: RUNTIME_LIFECYCLE.READY,
            cachedBytes: 1024,
          },
        }}
        onRemove={remove}
      />
    );

    const button = pythonCard().getByRole(
      'button',
      { name: /remove cached/i }
    );

    fireEvent.click(button);
    fireEvent.click(button);

    expect(remove).toHaveBeenCalledTimes(1);
    expect(button.disabled).toBe(true);

    await act(async () => {
      gate.resolve({ ok: true });
    });

    expect(button.disabled).toBe(false);
  });

  it.each([
    RUNTIME_LIFECYCLE.COMPILING,
    RUNTIME_LIFECYCLE.EXECUTING,
    RUNTIME_LIFECYCLE.CANCELLING,
  ])('blocks cache removal during %s', status => {
    const remove = vi.fn();

    render(
      <RuntimeManagerModal
        open
        runtimeStates={{
          'python-pyodide': {
            status,
            cachedBytes: 1024,
          },
        }}
        onRemove={remove}
      />
    );

    const button = pythonCard().getByRole(
      'button',
      { name: /remove cached/i }
    );

    expect(button.disabled).toBe(true);

    fireEvent.click(button);

    expect(remove).not.toHaveBeenCalled();
  });

  it('handles a rejected refresh', async () => {
    render(
      <RuntimeManagerModal
        open
        onRefresh={async () => {
          throw new Error('Refresh failed');
        }}
      />
    );

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Refresh runtime status',
      })
    );

    await waitFor(() => {
      expect(
        screen.getByRole('alert').textContent
      ).toContain('Refresh failed');
    });
  });

  it('handles a rejected installation cancellation', async () => {
    render(
      <RuntimeManagerModal
        open
        runtimeStates={{
          'python-pyodide': {
            status: RUNTIME_LIFECYCLE.DOWNLOADING,
            progress: 50,
          },
        }}
        onCancelInstall={async () => {
          throw new Error('Cancellation failed');
        }}
      />
    );

    fireEvent.click(
      pythonCard().getByRole(
        'button',
        { name: 'Cancel' }
      )
    );

    await waitFor(() => {
      expect(
        screen.getByRole('alert').textContent
      ).toContain('Cancellation failed');
    });
  });

  it('safely settles an operation after unmount', async () => {
    const gate = deferred();

    const view = render(
      <RuntimeManagerModal
        open
        onInstall={() => gate.promise}
      />
    );

    fireEvent.click(
      pythonCard().getByRole(
        'button',
        { name: 'Install' }
      )
    );

    view.unmount();

    await act(async () => {
      gate.reject(new Error('Late rejection'));
    });

    expect(
      screen.queryByRole('dialog')
    ).toBeNull();
  });
});