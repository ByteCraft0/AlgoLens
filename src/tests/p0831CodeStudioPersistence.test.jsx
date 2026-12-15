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
  waitFor,
  act,
  cleanup,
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
} from '../codestudio/versionHistory.js';

import {
  clearAllRecoverySnapshots,
} from '../offline/projectRecovery.js';

// Use a stable editor presentation boundary, not the transient Suspense fallback.
// The real Studio page, persistence and autosave logic remain under test.
vi.mock('@monaco-editor/react', () => ({
  default: function TestEditor({ value, onChange }) {
    return (
      <textarea
        aria-label="Studio Persistence Editor"
        value={value ?? ''}
        onChange={event => onChange?.(event.target.value)}
      />
    );
  },
  DiffEditor: function TestDiffEditor({ original, modified }) {
    return (
      <div>
        <pre>{original}</pre>
        <pre>{modified}</pre>
      </div>
    );
  },
  loader: {
    config: vi.fn(),
  },
}));

vi.mock('monaco-editor/esm/vs/editor/editor.api', () => ({
  MarkerSeverity: {
    Warning: 4,
    Info: 2,
    Error: 8,
  },
  editor: {
    defineTheme: vi.fn(),
    setModelMarkers: vi.fn(),
  },
  languages: {
    registerCompletionItemProvider: vi.fn(),
    CompletionItemKind: {
      Function: 1,
      Keyword: 17,
      Snippet: 27,
    },
    CompletionItemInsertTextRule: {
      InsertAsSnippet: 4,
    },
  },
}));

const ACCOUNT = 'p0831-page-persistence';

async function renderStudio() {
  const view = render(
    <MemoryRouter>
      <ThemeProvider>
        <SettingsProvider>
          <CodeStudioPage />
        </SettingsProvider>
      </ThemeProvider>
    </MemoryRouter>
  );

  await screen.findByLabelText('Studio Persistence Editor', {}, { timeout: 5000 });
  await act(async () => { await vi.dynamicImportSettled(); });

  return view;
}

function editor() {
  return screen.getByLabelText('Studio Persistence Editor');
}

function edit(source) {
  fireEvent.change(editor(), {
    target: { value: source },
  });
}

function activeProjectId() {
  return screen.getByLabelText('Active Project').value;
}

function selectProject(id) {
  fireEvent.change(
    screen.getByLabelText('Active Project'),
    { target: { value: id } }
  );
}

function savedProject(id) {
  return listProjects().find(project => project.id === id);
}

function savedSource(id, fileId = null) {
  const project = savedProject(id);

  if (!project) return undefined;

  return project.files.find(
    file => file.id === (fileId || project.activeFileId)
  )?.content;
}

function clickSave() {
  fireEvent.click(
    screen.getByTitle('Save Project (Ctrl+S)')
  );
}

function clickNewProject() {
  fireEvent.click(
    screen.getByRole('button', { name: 'New Project' })
  );
}

function createFile(name) {
  fireEvent.click(
    screen.getByRole('button', { name: 'New File' })
  );

  fireEvent.change(
    screen.getByLabelText('New File Name'),
    { target: { value: name } }
  );

  fireEvent.click(
    screen.getByRole('button', {
      name: 'Create File Confirm',
    })
  );
}

function renameCurrentProject(name) {
  fireEvent.click(
    screen.getByRole('button', {
      name: 'Rename Project',
    })
  );

  fireEvent.change(
    screen.getByLabelText('Project Name Input'),
    { target: { value: name } }
  );

  fireEvent.click(
    screen.getByRole('button', {
      name: 'Confirm Project Rename',
    })
  );
}

async function settleAutosave() {
  await act(async () => {
    await new Promise(resolve => setTimeout(resolve, 500));
  });
}

function failProjectWrites() {
  const storageKey = getAccountScopedStorageKey(
    'algolens_p07_projects_v2'
  );

  const originalSetItem = Storage.prototype.setItem;

  return vi.spyOn(
    Storage.prototype,
    'setItem'
  ).mockImplementation(function (key, value) {
    if (key === storageKey) {
      throw new DOMException(
        'Synthetic project quota failure',
        'QuotaExceededError'
      );
    }

    return originalSetItem.call(this, key, value);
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

describe('Batch 16.4.3B23 - Real editor persistence', () => {
  it('persists edited source through autosave', async () => {
    await renderStudio();

    const id = activeProjectId();
    const source = 'console.log("Autosave verified");';

    edit(source);

    expect(editor()).toHaveValue(source);

    await waitFor(() => {
      expect(savedSource(id)).toBe(source);
    }, { timeout: 2000 });
  });

  it('persists the latest source after rapid consecutive edits', async () => {
    await renderStudio();

    const id = activeProjectId();

    edit('console.log("First");');
    edit('console.log("Second");');
    edit('console.log("Latest");');

    await settleAutosave();

    expect(savedSource(id))
      .toBe('console.log("Latest");');

    expect(editor())
      .toHaveValue('console.log("Latest");');
  });

  it('prevents an earlier autosave from overwriting manual persistence', async () => {
    await renderStudio();

    const id = activeProjectId();

    edit('console.log("Older");');
    edit('console.log("Manual current");');

    clickSave();

    expect(savedSource(id))
      .toBe('console.log("Manual current");');

    await settleAutosave();

    expect(savedSource(id))
      .toBe('console.log("Manual current");');
  });

  it('preserves pending source edits when creating another file', async () => {
    await renderStudio();

    const id = activeProjectId();

    const originalFileId =
      savedProject(id).activeFileId;

    const source = 'console.log("Keep original edit");';

    edit(source);

    createFile('extra.js');

    await settleAutosave();

    const project = savedProject(id);

    expect(
      project.files.some(f => f.name === 'extra.js')
    ).toBe(true);

    expect(savedSource(id, originalFileId))
      .toBe(source);
  });

  it('preserves pending source edits when renaming a project', async () => {
    await renderStudio();

    const id = activeProjectId();
    const source = 'console.log("Before rename");';

    edit(source);

    renameCurrentProject('Renamed Persistence Project');

    await settleAutosave();

    expect(savedProject(id).name)
      .toBe('Renamed Persistence Project');

    expect(savedSource(id)).toBe(source);
  });

  it('persists independent edits across two projects', async () => {
    const other = createProject({
      name: 'Second Project',
    }).project;

    await renderStudio();

    const firstId = listProjects().find(
      p => p.id !== other.id
    ).id;

    selectProject(firstId);

    edit('console.log("Project A");');

    selectProject(other.id);

    edit('console.log("Project B");');

    await settleAutosave();

    expect(savedSource(firstId))
      .toBe('console.log("Project A");');

    expect(savedSource(other.id))
      .toBe('console.log("Project B");');
  });

  it('preserves pending edits while creating a new project', async () => {
    await renderStudio();

    const originalId = activeProjectId();
    const source = 'console.log("Preserve this project");';

    edit(source);

    clickNewProject();

    expect(activeProjectId()).not.toBe(originalId);

    selectProject(originalId);

    expect(editor()).toHaveValue(source);

    await settleAutosave();

    expect(savedSource(originalId)).toBe(source);
  });
});

describe('Batch 16.4.3B23 - Save failure recovery', () => {
  it('preserves complete editor content after a failed manual save', async () => {
    await renderStudio();

    const id = activeProjectId();
    const originalSource = savedSource(id);

    const spy = failProjectWrites();

    const source = 'console.log("Unsaved important work");';

    edit(source);
    clickSave();

    expect(editor()).toHaveValue(source);

    expect(savedSource(id)).toBe(originalSource);

    expect(
      screen.getByTestId('studio-save-status')
    ).toHaveTextContent(/Save failed/);

    spy.mockRestore();

    clickSave();

    expect(savedSource(id)).toBe(source);
  });

  it('preserves oversized unsaved source without truncation', async () => {
    await renderStudio();

    const id = activeProjectId();
    const originalSource = savedSource(id);

    const source =
      'x'.repeat(PROJECT_LIMITS.MAX_FILE_CONTENT + 100) +
      '// Important ending';

    edit(source);
    clickSave();

    expect(editor()).toHaveValue(source);

    expect(savedSource(id)).toBe(originalSource);

    expect(
      screen.getByTestId('studio-save-status')
    ).toHaveTextContent(/Save failed/);
  });

  it('retains failed autosave edits across project switches', async () => {
    const other = createProject({
      name: 'Other Project',
    }).project;

    await renderStudio();

    const firstId = listProjects().find(
      p => p.id !== other.id
    ).id;

    selectProject(firstId);

    const original = savedSource(firstId);

    const spy = failProjectWrites();

    const source = 'console.log("Retained after failure");';

    edit(source);

    await settleAutosave();

    expect(savedSource(firstId)).toBe(original);

    selectProject(other.id);
    selectProject(firstId);

    expect(editor()).toHaveValue(source);

    spy.mockRestore();

    clickSave();

    expect(savedSource(firstId)).toBe(source);
  });
});

describe('Batch 16.4.3B23 - Deletion and account isolation', () => {
  it('preserves the current project when deletion persistence fails', async () => {
    const project = createProject({
      name: 'Keep On Failure',
    }).project;

    await renderStudio();

    selectProject(project.id);

    const before = listProjects();

    const spy = failProjectWrites();

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Delete Project',
      })
    );

    expect(activeProjectId()).toBe(project.id);

    expect(listProjects()).toEqual(before);

    expect(savedProject(project.id))
      .toBeDefined();

    spy.mockRestore();
  });

  it('does not resurrect a deleted project through pending autosave', async () => {
    const project = createProject({
      name: 'Delete Pending Project',
    }).project;

    await renderStudio();

    selectProject(project.id);

    edit('console.log("Must not resurrect");');

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Delete Project',
      })
    );

    await settleAutosave();

    expect(savedProject(project.id))
      .toBeUndefined();

    expect(activeProjectId()).not.toBe(project.id);
  });

  it('does not persist pending account A edits into account B', async () => {
    await renderStudio();

    const id = activeProjectId();

    const source = 'console.log("PRIVATE_ACCOUNT_A");';

    edit(source);

    act(() => {
      setActiveAccountScope('p0831-other-account');
    });

    await settleAutosave();

    expect(
      JSON.stringify(listProjects())
    ).not.toContain('PRIVATE_ACCOUNT_A');

    expect(editor()).not.toHaveValue(source);

    act(() => {
      setActiveAccountScope(ACCOUNT);
    });

    expect(savedProject(id)).toBeDefined();
  });
});
