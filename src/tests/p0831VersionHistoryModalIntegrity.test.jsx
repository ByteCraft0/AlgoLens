import {
  describe,
  it,
  expect,
  vi,
} from 'vitest';

import {
  render,
  screen,
  fireEvent,
} from '@testing-library/react';

import {
  VersionHistoryModal,
} from '../components/codestudio/VersionHistoryModal.jsx';

const activeFile = {
  id: 'main',
  name: 'main.js',
  language: 'js-subset',
  content: 'current source',
};

const revision = {
  id: 'revision-a',
  projectId: 'project-a',
  fileId: 'main',
  filename: 'main.js',
  language: 'js-subset',
  label: 'Original checkpoint',
  content: 'original source',
  kind: 'manual',
  createdAt: '2026-12-14T00:00:00.000Z',
};

function setup(overrides = {}) {
  const props = {
    isOpen: true,
    activeFile,
    revisions: [revision],
    onClose: vi.fn(),
    onCreateCheckpoint: vi.fn(() => ({ ok: true })),
    onRestoreRevision: vi.fn(() => ({ ok: true })),
    onCompareRevision: vi.fn(),
    onDeleteRevision: vi.fn(() => ({ ok: true })),
    onPruneOld: vi.fn(() => ({ ok: true })),
    onExportHistory: vi.fn(),
    ...overrides,
  };

  const view = render(
    <VersionHistoryModal {...props} />
  );

  return { props, view };
}

function requestRestore() {
  fireEvent.click(
    screen.getByRole('button', { name: /^Restore$/ })
  );
}

function confirmRestore() {
  fireEvent.click(
    screen.getByRole('button', {
      name: 'Confirm Restore',
    })
  );
}

describe('Batch 16.4.3C31 - Safe history modal', () => {
  it('does not restore before explicit confirmation', () => {
    const { props } = setup();

    requestRestore();

    expect(props.onRestoreRevision)
      .not.toHaveBeenCalled();

    expect(props.onClose)
      .not.toHaveBeenCalled();

    expect(screen.getByRole('button', {
      name: 'Confirm Restore',
    })).toBeInTheDocument();
  });

  it('restores the selected revision after confirmation', () => {
    const { props } = setup();

    requestRestore();
    confirmRestore();

    expect(props.onRestoreRevision)
      .toHaveBeenCalledExactlyOnceWith(revision);

    expect(props.onClose)
      .toHaveBeenCalledTimes(1);
  });

  it('keeps the modal open when backup creation fails', () => {
    const { props } = setup({
      onRestoreRevision: vi.fn(() => ({
        ok: false,
        error: 'Unable to create pre-restore backup.',
      })),
    });

    requestRestore();
    confirmRestore();

    expect(props.onClose)
      .not.toHaveBeenCalled();

    expect(screen.getByRole('alert'))
      .toHaveTextContent(/pre-restore backup/i);
  });

  it('allows restoration to be retried after a failure', () => {
    const restore = vi.fn()
      .mockReturnValueOnce({
        ok: false,
        error: 'Storage temporarily unavailable.',
      })
      .mockReturnValueOnce({
        ok: true,
      });

    const { props } = setup({
      onRestoreRevision: restore,
    });

    requestRestore();
    confirmRestore();

    expect(screen.getByRole('alert'))
      .toBeInTheDocument();

    confirmRestore();

    expect(restore).toHaveBeenCalledTimes(2);

    expect(props.onClose)
      .toHaveBeenCalledTimes(1);

    expect(screen.queryByRole('alert'))
      .not.toBeInTheDocument();
  });

  it('disables restoration into a different file', () => {
    const { props } = setup({
      activeFile: {
        ...activeFile,
        id: 'different-file',
        name: 'other.js',
      },
    });

    const button = screen.getByRole('button', {
      name: /^Restore$/,
    });

    expect(button).toBeDisabled();

    fireEvent.click(button);

    expect(props.onRestoreRevision)
      .not.toHaveBeenCalled();
  });

  it('disables restoration when there is no active file', () => {
    setup({ activeFile: null });

    expect(screen.getByRole('button', {
      name: /^Restore$/,
    })).toBeDisabled();
  });

  it('retains the checkpoint label when persistence fails', () => {
    const { props } = setup({
      onCreateCheckpoint: vi.fn(() => ({
        ok: false,
        error: 'Checkpoint storage is full.',
      })),
    });

    const input = screen.getByPlaceholderText(
      'Checkpoint label (optional)...'
    );

    fireEvent.change(input, {
      target: { value: 'Important checkpoint' },
    });

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Save Checkpoint',
      })
    );

    expect(props.onCreateCheckpoint)
      .toHaveBeenCalledWith('Important checkpoint');

    expect(input)
      .toHaveValue('Important checkpoint');

    expect(screen.getByRole('alert'))
      .toHaveTextContent(/storage is full/i);
  });

  it('clears the label after successful checkpoint creation', () => {
    setup();

    const input = screen.getByPlaceholderText(
      'Checkpoint label (optional)...'
    );

    fireEvent.change(input, {
      target: { value: 'Saved checkpoint' },
    });

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Save Checkpoint',
      })
    );

    expect(input).toHaveValue('');
  });

  it('displays revision deletion failures', () => {
    setup({
      onDeleteRevision: vi.fn(() => ({
        ok: false,
        error: 'Deletion persistence failed.',
      })),
    });

    fireEvent.click(
      screen.getByTitle('Delete revision')
    );

    expect(screen.getByRole('alert'))
      .toHaveTextContent(/deletion persistence failed/i);
  });

  it('displays history pruning failures', () => {
    setup({
      revisions: Array.from(
        { length: 6 },
        (_, index) => ({
          ...revision,
          id: `revision-${index}`,
        })
      ),
      onPruneOld: vi.fn(() => ({
        ok: false,
        error: 'History pruning failed.',
      })),
    });

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Keep Latest 5',
      })
    );

    expect(screen.getByRole('alert'))
      .toHaveTextContent(/history pruning failed/i);
  });

  it('requires new confirmation after selecting another revision', () => {
    const second = {
      ...revision,
      id: 'revision-b',
      label: 'Second checkpoint',
      content: 'second source',
    };

    const { props } = setup({
      revisions: [revision, second],
    });

    requestRestore();

    fireEvent.click(
      screen.getByText('Second checkpoint')
    );

    expect(screen.queryByRole('button', {
      name: 'Confirm Restore',
    })).not.toBeInTheDocument();

    requestRestore();
    confirmRestore();

    expect(props.onRestoreRevision)
      .toHaveBeenCalledExactlyOnceWith(second);
  });

  it('resets restoration confirmation when the modal closes', () => {
    const { props, view } = setup();

    requestRestore();

    view.rerender(
      <VersionHistoryModal
        {...props}
        isOpen={false}
      />
    );

    view.rerender(
      <VersionHistoryModal
        {...props}
        isOpen
      />
    );

    expect(screen.getByRole('button', {
      name: /^Restore$/,
    })).toBeInTheDocument();

    expect(props.onRestoreRevision)
      .not.toHaveBeenCalled();
  });
});