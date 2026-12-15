import {
  describe,
  it,
  expect,
  beforeEach,
  afterEach,
  vi,
} from 'vitest';

import {
  render,
  screen,
  fireEvent,
  act,
  cleanup,
  within,
} from '@testing-library/react';

import { MemoryRouter } from 'react-router-dom';
import { ThemeProvider } from '../context/ThemeContext.jsx';
import { SettingsProvider } from '../context/SettingsContext.jsx';
import { CodeStudioPage } from '../pages/CodeStudioPage.jsx';

import {
  PROJECT_LIMITS,
  listProjects,
  createProject,
  clearAllProjects,
} from '../codestudio/projectStorage.js';

import {
  setActiveAccountScope,
  getAccountScopedStorageKey,
} from '../services/storageService.js';

import {
  clearAllCodeDrafts,
} from '../codestudio/draftStorage.js';

import {
  clearAllVersionHistory,
  createRevision,
  listRevisions,
} from '../codestudio/versionHistory.js';

import {
  clearAllRecoverySnapshots,
  saveRecoverySnapshot,
  listRecoverySnapshots,
} from '../offline/projectRecovery.js';

const ACCOUNT = 'p0831-page-recovery';

async function renderRecoveryStudio() {
  const view = render(
    <MemoryRouter>
      <ThemeProvider>
        <SettingsProvider>
          <CodeStudioPage />
        </SettingsProvider>
      </ThemeProvider>
    </MemoryRouter>
  );

  await screen.findByLabelText('Code Editor Fallback');

  return view;
}

function getEditor() {
  return screen.getByLabelText('Code Editor Fallback');
}

function changeSource(content) {
  fireEvent.change(getEditor(), {
    target: { value: content },
  });
}

function findProject(id) {
  return listProjects().find(project => project.id === id);
}

function getSource(id) {
  const project = findProject(id);

  return project?.files.find(
    file => file.id === project.activeFileId
  )?.content;
}

function selectRecoveryProject(id) {
  fireEvent.change(
    screen.getByLabelText('Active Project'),
    { target: { value: id } }
  );
}

function panel() {
  return screen.getByTestId('project-recovery-panel');
}

function recoveryButton(name) {
  return within(panel()).getByRole('button', { name });
}

function seedRecovery({
  name = 'Recoverable Project',
  content = 'console.log("Recovered source");',
  rawInput = '21',
} = {}) {
  const created = createProject({
    name,
    files: [{
      name: 'main.js',
      content: 'console.log("Saved original");',
    }],
  });

  expect(created.ok).toBe(true);

  const original = created.project;

  const snapshot = {
    ...original,
    rawInput,
    files: original.files.map(file => ({
      ...file,
      content,
    })),
  };

  expect(saveRecoverySnapshot(snapshot)).toBe(true);

  return { original, snapshot };
}

function failStorageKey(baseKey) {
  const scopedKey = getAccountScopedStorageKey(baseKey);
  const setItem = Storage.prototype.setItem;

  return vi.spyOn(
    Storage.prototype,
    'setItem'
  ).mockImplementation(function (key, value) {
    if (key === scopedKey) {
      throw new DOMException(
        'Synthetic storage quota failure',
        'QuotaExceededError'
      );
    }

    return setItem.call(this, key, value);
  });
}

async function waitForAutosave() {
  await act(async () => {
    await new Promise(resolve => setTimeout(resolve, 550));
  });
}

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();

  setActiveAccountScope(ACCOUNT);

  clearAllProjects();
  clearAllCodeDrafts();
  clearAllVersionHistory();
  clearAllRecoverySnapshots();
});

afterEach(() => {
  vi.restoreAllMocks();
  cleanup();
  setActiveAccountScope(null);
});


describe('Batch 16.4.3C33 - Real recovery interface', () => {
  it('detects an existing recovery snapshot on startup', async () => {
    seedRecovery();

    await renderRecoveryStudio();

    expect(panel()).toBeInTheDocument();

    expect(panel()).toHaveTextContent(
      'Unsaved work detected'
    );

    expect(panel()).toHaveTextContent(
      'Recoverable Project'
    );
  });

  it('does not display a recovery panel when no snapshots exist', async () => {
    await renderRecoveryStudio();

    expect(
      screen.queryByTestId('project-recovery-panel')
    ).not.toBeInTheDocument();
  });

  it('recovers unsaved source as a separate persisted project', async () => {
    const { original, snapshot } = seedRecovery();

    await renderRecoveryStudio();

    fireEvent.click(
      recoveryButton('Recover as Copy')
    );

    const recovered = listProjects().find(
      project =>
        project.name === 'Recoverable Project (Recovered)'
    );

    expect(recovered).toBeDefined();

    expect(recovered.id)
      .not.toBe(original.id);

    expect(recovered.files[0].content)
      .toBe(snapshot.files[0].content);

    expect(getEditor())
      .toHaveValue(snapshot.files[0].content);

    expect(getSource(original.id))
      .toBe('console.log("Saved original");');

    expect(listRecoverySnapshots()).toEqual([]);
  });

  it('preserves source and standard input during recovery', async () => {
    const { original, snapshot } = seedRecovery({
      rawInput: '42\n84\n126',
    });

    await renderRecoveryStudio();

    fireEvent.click(
      recoveryButton('Recover as Copy')
    );

    const recovered = listProjects().find(
      project =>
        project.id !== original.id &&
        project.name.endsWith('(Recovered)')
    );

    expect(recovered.rawInput)
      .toBe(snapshot.rawInput);

    expect(recovered.files[0].content)
      .toBe(snapshot.files[0].content);
  });

  it('retains recovery data when recovered project persistence fails', async () => {
    const { original } = seedRecovery();

    await renderRecoveryStudio();

    const before = listProjects();

    const spy = failStorageKey(
      'algolens_p07_projects_v2'
    );

    fireEvent.click(
      recoveryButton('Recover as Copy')
    );

    expect(
      within(panel()).getByRole('alert')
    ).toHaveTextContent(/snapshot is retained/i);

    expect(listProjects()).toEqual(before);

    expect(listRecoverySnapshots()).toHaveLength(1);

    expect(listRecoverySnapshots()[0].projectId)
      .toBe(original.id);

    spy.mockRestore();

    fireEvent.click(
      recoveryButton('Recover as Copy')
    );

    expect(listRecoverySnapshots()).toEqual([]);

    expect(listProjects().some(
      project => project.name.endsWith('(Recovered)')
    )).toBe(true);
  });

  it('does not truncate oversized recovered source', async () => {
    const source =
      'x'.repeat(PROJECT_LIMITS.MAX_FILE_CONTENT + 100) +
      '// Important ending';

    seedRecovery({ content: source });

    await renderRecoveryStudio();

    fireEvent.click(
      recoveryButton('Recover as Copy')
    );

    expect(
      within(panel()).getByRole('alert')
    ).toHaveTextContent(/source content exceeds/i);

    expect(listRecoverySnapshots()).toHaveLength(1);

    expect(listRecoverySnapshots()[0].files[0].content)
      .toBe(source);

    expect(listProjects().some(
      project => project.name.endsWith('(Recovered)')
    )).toBe(false);
  });

  it('preserves snapshots when project capacity is reached', async () => {
    seedRecovery();

    while (
      listProjects().length <
      PROJECT_LIMITS.MAX_PROJECTS
    ) {
      expect(createProject({
        name: `Capacity ${listProjects().length}`,
      }).ok).toBe(true);
    }

    const before = listProjects();

    await renderRecoveryStudio();

    fireEvent.click(
      recoveryButton('Recover as Copy')
    );

    expect(
      within(panel()).getByRole('alert')
    ).toBeInTheDocument();

    expect(listProjects()).toEqual(before);

    expect(listRecoverySnapshots()).toHaveLength(1);
  });

  it('requires explicit confirmation before discarding a snapshot', async () => {
    const { original } = seedRecovery();

    await renderRecoveryStudio();

    fireEvent.click(
      recoveryButton('Discard')
    );

    expect(listRecoverySnapshots()).toHaveLength(1);

    fireEvent.click(
      recoveryButton('Confirm Discard')
    );

    expect(listRecoverySnapshots()).toEqual([]);

    expect(findProject(original.id))
      .toBeDefined();

    expect(
      screen.queryByTestId('project-recovery-panel')
    ).not.toBeInTheDocument();
  });

  it('allows discard confirmation to be cancelled', async () => {
    seedRecovery();

    await renderRecoveryStudio();

    fireEvent.click(
      recoveryButton('Discard')
    );

    fireEvent.click(
      recoveryButton('Cancel')
    );

    expect(listRecoverySnapshots()).toHaveLength(1);

    expect(
      recoveryButton('Discard')
    ).toBeInTheDocument();

    expect(
      within(panel()).queryByRole('button', {
        name: 'Confirm Discard',
      })
    ).not.toBeInTheDocument();
  });

  it('retains the snapshot when discard persistence fails', async () => {
    seedRecovery();

    await renderRecoveryStudio();

    const spy = failStorageKey(
      'algolens_p07_recovery_snapshots_v1'
    );

    fireEvent.click(
      recoveryButton('Discard')
    );

    fireEvent.click(
      recoveryButton('Confirm Discard')
    );

    expect(listRecoverySnapshots()).toHaveLength(1);

    expect(
      within(panel()).getByRole('alert')
    ).toHaveTextContent(/unable to discard/i);

    spy.mockRestore();
  });

  it('allows the recovery panel to be dismissed and reopened', async () => {
    seedRecovery();

    await renderRecoveryStudio();

    fireEvent.click(
      recoveryButton('Close Recovery Panel')
    );

    expect(
      screen.queryByTestId('project-recovery-panel')
    ).not.toBeInTheDocument();

    expect(listRecoverySnapshots()).toHaveLength(1);

    fireEvent.click(
      screen.getByRole('button', {
        name: 'View recovery snapshots',
      })
    );

    expect(panel()).toBeInTheDocument();
  });

  it('rejects a recovery snapshot changed after the panel was opened', async () => {
    const { original, snapshot } = seedRecovery();

    await renderRecoveryStudio();

    expect(saveRecoverySnapshot({
      ...snapshot,
      files: snapshot.files.map(file => ({
        ...file,
        content: 'newer recovery data',
      })),
    })).toBe(true);

    fireEvent.click(
      recoveryButton('Recover as Copy')
    );

    expect(
      within(panel()).getByRole('alert')
    ).toHaveTextContent(/snapshot has changed/i);

    expect(listRecoverySnapshots()[0].files[0].content)
      .toBe('newer recovery data');

    expect(getSource(original.id))
      .toBe('console.log("Saved original");');
  });

  it('detects actual unsaved editor work after page remount', async () => {
    const firstView = await renderRecoveryStudio();

    const source =
      'console.log("Recovered after actual unmount");';

    changeSource(source);

    expect(getEditor()).toHaveValue(source);

    firstView.unmount();

    await renderRecoveryStudio();

    expect(panel()).toBeInTheDocument();

    expect(listRecoverySnapshots().some(
      snapshot =>
        snapshot.files.some(file => file.content === source)
    )).toBe(true);

    fireEvent.click(
      recoveryButton('Recover as Copy')
    );

    expect(getEditor()).toHaveValue(source);
  });

  it('isolates recovery snapshots across account transitions', async () => {
    seedRecovery({ name: 'Private Account A' });

    await renderRecoveryStudio();

    expect(panel()).toHaveTextContent(
      'Private Account A'
    );

    act(() => {
      setActiveAccountScope('recovery-page-account-b');
    });

    expect(
      screen.queryByTestId('project-recovery-panel')
    ).not.toBeInTheDocument();

    expect(listRecoverySnapshots()).toEqual([]);

    act(() => {
      setActiveAccountScope(ACCOUNT);
    });

    expect(panel()).toHaveTextContent(
      'Private Account A'
    );
  });
});

describe('Batch 16.4.3C33 - Real revision restoration', () => {
  async function setupRevision() {
    const created = createProject({
      name: 'Revision Restoration',
      files: [{
        name: 'main.js',
        content: 'console.log("Current source");',
      }],
    });

    expect(created.ok).toBe(true);

    const project = created.project;
    const file = project.files[0];

    const revision = createRevision({
      projectId: project.id,
      fileId: file.id,
      filename: file.name,
      language: file.language,
      content: 'console.log("Historical source");',
      label: 'Historical checkpoint',
      kind: 'manual',
    });

    expect(revision.ok).toBe(true);

    await renderRecoveryStudio();

    selectRecoveryProject(project.id);

    return { project, revision: revision.revision };
  }

  function openHistory() {
    const button = screen.getAllByRole('button').find(
      item =>
        /version history/i.test(item.getAttribute('title') || '') ||
        item.textContent.trim() === 'History'
    );

    expect(button).toBeDefined();

    fireEvent.click(button);

    return screen.getByRole('dialog', {
      name: 'Local Version History',
    });
  }

  function restoreFromDialog(dialog) {
    fireEvent.click(
      within(dialog).getByRole('button', {
        name: /^Restore$/,
      })
    );

    fireEvent.click(
      within(dialog).getByRole('button', {
        name: 'Confirm Restore',
      })
    );
  }

  it('creates a complete backup before restoring historical source', async () => {
    const { project, revision } = await setupRevision();

    const dialog = openHistory();

    restoreFromDialog(dialog);

    expect(getEditor()).toHaveValue(revision.content);

    const backup = listRevisions(project.id).find(
      item => item.label === 'Pre-Restore Backup'
    );

    expect(backup).toBeDefined();

    expect(backup.content)
      .toBe('console.log("Current source");');

    await waitForAutosave();

    expect(getSource(project.id))
      .toBe(revision.content);
  });

  it('blocks restoration when actual history backup storage fails', async () => {
    const { project } = await setupRevision();

    const dialog = openHistory();

    const spy = failStorageKey(
      'algolens_p07_version_history_v1'
    );

    restoreFromDialog(dialog);

    expect(dialog).toBeInTheDocument();

    expect(
      within(dialog).getByRole('alert')
    ).toBeInTheDocument();

    expect(getEditor())
      .toHaveValue('console.log("Current source");');

    expect(getSource(project.id))
      .toBe('console.log("Current source");');

    expect(listRevisions(project.id)).toHaveLength(1);

    spy.mockRestore();
  });

  it('rejects restoration when a complete backup exceeds the checkpoint limit', async () => {
    const { project } = await setupRevision();

    const source = 'x'.repeat(24001);

    changeSource(source);

    const dialog = openHistory();

    restoreFromDialog(dialog);

    expect(dialog).toBeInTheDocument();

    expect(
      within(dialog).getByRole('alert')
    ).toHaveTextContent(/checkpoint content exceeds/i);

    expect(getEditor()).toHaveValue(source);

    expect(listRevisions(project.id)).toHaveLength(1);
  });

  it('does not restore a revision removed after opening history', async () => {
    const { project } = await setupRevision();

    const dialog = openHistory();

    clearAllVersionHistory();

    restoreFromDialog(dialog);

    expect(
      within(dialog).getByRole('alert')
    ).toHaveTextContent(/no longer available/i);

    expect(getEditor())
      .toHaveValue('console.log("Current source");');

    expect(getSource(project.id))
      .toBe('console.log("Current source");');
  });
});