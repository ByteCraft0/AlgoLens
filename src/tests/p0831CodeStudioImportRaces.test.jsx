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
  listProjects,
  createProject,
  clearAllProjects,
} from '../codestudio/projectStorage.js';

import {
  setActiveAccountScope,
  getAccountScopedStorageKey,
} from '../services/storageService.js';

import { clearAllCodeDrafts } from '../codestudio/draftStorage.js';
import { clearAllVersionHistory } from '../codestudio/versionHistory.js';
import { clearAllRecoverySnapshots } from '../offline/projectRecovery.js';

import {
  loadCurriculumImplementationForStudio,
  loadPracticeStarterChallenges,
} from '../codestudio/curriculumIntegration.js';

vi.mock('../codestudio/curriculumIntegration.js', async importOriginal => {
  const actual = await importOriginal();

  return {
    ...actual,
    loadCurriculumImplementationForStudio: vi.fn(),
    loadPracticeStarterChallenges: vi.fn(),
  };
});

const ACCOUNT = 'p0831-import-races';

function deferred() {
  let resolve;
  let reject;

  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });

  return { promise, resolve, reject };
}

function fileSpec(name = 'imported.js') {
  return {
    name,
    language: 'js-subset',
    content: 'console.log("Imported educational source");',
    reference: {
      algorithmId: 'bubble-sort',
      language: 'javascript',
      title: 'Bubble Sort',
      originalSource: 'console.log("Imported educational source");',
      kind: 'curriculum',
    },
  };
}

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

  await screen.findByLabelText('Code Editor Fallback');

  return view;
}

function explorer() {
  return screen.getByLabelText(
    'Project and File Explorer'
  );
}

function section(name) {
  fireEvent.click(
    within(explorer()).getByRole('button', { name })
  );
}

function selectProject(id) {
  section('Files');

  fireEvent.change(
    screen.getByLabelText('Active Project'),
    { target: { value: id } }
  );
}

function activeProjectId() {
  section('Files');

  return screen.getByLabelText('Active Project').value;
}

function startImport() {
  section('184 Algos');

  fireEvent.click(
    within(explorer()).getByRole('button', {
      name: 'Import Personal Copy',
    })
  );
}

function projectById(id) {
  return listProjects().find(p => p.id === id);
}

function edit(content) {
  fireEvent.change(
    screen.getByLabelText('Code Editor Fallback'),
    { target: { value: content } }
  );
}

async function resolveImport(operation, value = fileSpec()) {
  await act(async () => {
    operation.resolve(value);
    await operation.promise;
  });
}

async function rejectImport(operation, message) {
  await act(async () => {
    operation.reject(new Error(message));
    await operation.promise.catch(() => {});
  });
}

function failProjectWrites() {
  const scopedKey = getAccountScopedStorageKey(
    'algolens_p07_projects_v2'
  );

  const original = Storage.prototype.setItem;

  return vi.spyOn(
    Storage.prototype,
    'setItem'
  ).mockImplementation(function (key, value) {
    if (key === scopedKey) {
      throw new DOMException(
        'Synthetic project quota failure',
        'QuotaExceededError'
      );
    }

    return original.call(this, key, value);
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

  vi.mocked(
    loadCurriculumImplementationForStudio
  ).mockReset();

  vi.mocked(
    loadPracticeStarterChallenges
  ).mockReset();

  vi.mocked(
    loadPracticeStarterChallenges
  ).mockResolvedValue([]);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  setActiveAccountScope(null);
});

describe('Batch 16.4.3D3A - Curriculum import ownership', () => {
  it('preserves source edits made while an import is loading', async () => {
    const operation = deferred();

    vi.mocked(
      loadCurriculumImplementationForStudio
    ).mockReturnValue(operation.promise);

    await renderStudio();

    const id = activeProjectId();
    const originalFileId = projectById(id).activeFileId;

    startImport();

    edit('console.log("Intervening important edit");');

    await resolveImport(operation);

    const project = projectById(id);

    expect(project.files.find(
      f => f.id === originalFileId
    ).content).toBe(
      'console.log("Intervening important edit");'
    );

    expect(project.files.some(
      f => f.name === 'imported.js'
    )).toBe(true);
  });

  it('rejects stale imports after switching projects', async () => {
    const operation = deferred();

    vi.mocked(
      loadCurriculumImplementationForStudio
    ).mockReturnValue(operation.promise);

    const other = createProject({
      name: 'Other Project',
    }).project;

    await renderStudio();

    const firstId = listProjects().find(
      p => p.id !== other.id
    ).id;

    selectProject(firstId);

    startImport();

    selectProject(other.id);

    const before = listProjects();

    await resolveImport(operation);

    expect(listProjects()).toEqual(before);
  });

  it('does not revive obsolete imports after switching away and back', async () => {
    const operation = deferred();

    vi.mocked(
      loadCurriculumImplementationForStudio
    ).mockReturnValue(operation.promise);

    const other = createProject({
      name: 'Other Project',
    }).project;

    await renderStudio();

    const firstId = listProjects().find(
      p => p.id !== other.id
    ).id;

    selectProject(firstId);
    startImport();

    selectProject(other.id);
    selectProject(firstId);

    const before = listProjects();

    await resolveImport(operation);

    expect(listProjects()).toEqual(before);
  });

  it('invalidates pending imports on account changes', async () => {
    const operation = deferred();

    vi.mocked(
      loadCurriculumImplementationForStudio
    ).mockReturnValue(operation.promise);

    await renderStudio();

    startImport();

    const before = listProjects();

    act(() => {
      setActiveAccountScope('import-account-b');
    });

    const accountB = listProjects();

    await resolveImport(
      operation,
      fileSpec('private-account-a.js')
    );

    expect(listProjects()).toEqual(accountB);

    act(() => {
      setActiveAccountScope(ACCOUNT);
    });

    expect(listProjects()).toEqual(before);
  });

  it('does not revive imports after switching away from and back to an account', async () => {
    const operation = deferred();

    vi.mocked(
      loadCurriculumImplementationForStudio
    ).mockReturnValue(operation.promise);

    await renderStudio();

    startImport();

    const before = listProjects();

    act(() => {
      setActiveAccountScope('temporary-account');
    });

    act(() => {
      setActiveAccountScope(ACCOUNT);
    });

    await resolveImport(operation);

    expect(listProjects()).toEqual(before);
  });

  it('does not resurrect a deleted project', async () => {
    const operation = deferred();

    vi.mocked(
      loadCurriculumImplementationForStudio
    ).mockReturnValue(operation.promise);

    const removable = createProject({
      name: 'Removable Project',
    }).project;

    await renderStudio();

    selectProject(removable.id);

    startImport();

    section('Files');

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Delete Project',
      })
    );

    expect(projectById(removable.id)).toBeUndefined();

    const before = listProjects();

    await resolveImport(operation);

    expect(listProjects()).toEqual(before);

    expect(projectById(removable.id)).toBeUndefined();
  });

  it('blocks repeated import requests while loading', async () => {
    const operation = deferred();

    vi.mocked(
      loadCurriculumImplementationForStudio
    ).mockReturnValue(operation.promise);

    await renderStudio();

    const id = activeProjectId();

    section('184 Algos');

    const button = screen.getByRole('button', {
      name: 'Import Personal Copy',
    });

    act(() => {
      fireEvent.click(button);
      fireEvent.click(button);
    });

    expect(
      loadCurriculumImplementationForStudio
    ).toHaveBeenCalledTimes(1);

    await resolveImport(operation);

    expect(projectById(id).files.filter(
      f => f.name === 'imported.js'
    )).toHaveLength(1);
  });

  it('ignores obsolete import rejection after project switching', async () => {
    const operation = deferred();

    vi.mocked(
      loadCurriculumImplementationForStudio
    ).mockReturnValue(operation.promise);

    const other = createProject({
      name: 'Other Project',
    }).project;

    await renderStudio();

    const firstId = listProjects().find(
      p => p.id !== other.id
    ).id;

    selectProject(firstId);

    startImport();

    selectProject(other.id);

    await rejectImport(
      operation,
      'OBSOLETE_IMPORT_ERROR_SENTINEL'
    );

    expect(document.body.textContent)
      .not.toContain('OBSOLETE_IMPORT_ERROR_SENTINEL');
  });

  it('invalidates pending import completion after unmount', async () => {
    const operation = deferred();

    vi.mocked(
      loadCurriculumImplementationForStudio
    ).mockReturnValue(operation.promise);

    const view = await renderStudio();

    startImport();

    const before = listProjects();

    view.unmount();

    await resolveImport(operation);

    expect(listProjects()).toEqual(before);
  });

  it('allows retry after an active import fails', async () => {
    const first = deferred();
    const second = deferred();

    vi.mocked(
      loadCurriculumImplementationForStudio
    )
      .mockReturnValueOnce(first.promise)
      .mockReturnValueOnce(second.promise);

    await renderStudio();

    const id = activeProjectId();

    startImport();

    await rejectImport(
      first,
      'Synthetic import failure'
    );

    expect(within(explorer()).getByRole('alert'))
      .toHaveTextContent('Synthetic import failure');

    startImport();

    await resolveImport(second);

    expect(projectById(id).files.some(
      f => f.name === 'imported.js'
    )).toBe(true);
  });

  it('preserves imported source in memory when persistence fails', async () => {
    const operation = deferred();

    vi.mocked(
      loadCurriculumImplementationForStudio
    ).mockReturnValue(operation.promise);

    await renderStudio();

    const id = activeProjectId();

    const before = projectById(id);

    startImport();

    const spy = failProjectWrites();

    const spec = fileSpec();

    await resolveImport(operation, spec);

    expect(projectById(id)).toEqual(before);

    expect(
      screen.getByLabelText('Code Editor Fallback')
    ).toHaveValue(spec.content);

    expect(within(explorer()).getByRole('alert'))
      .toHaveTextContent(/could not be saved/i);

    spy.mockRestore();
  });

  it('keeps the newer import active after an obsolete import completes', async () => {
    const first = deferred();
    const second = deferred();

    vi.mocked(
      loadCurriculumImplementationForStudio
    )
      .mockReturnValueOnce(first.promise)
      .mockReturnValueOnce(second.promise);

    const other = createProject({
      name: 'Second Project',
    }).project;

    await renderStudio();

    const firstId = listProjects().find(
      p => p.id !== other.id
    ).id;

    selectProject(firstId);
    startImport();

    selectProject(other.id);
    startImport();

    await resolveImport(
      first,
      fileSpec('obsolete.js')
    );

    expect(screen.getByRole('button', {
      name: 'Importing...',
    })).toBeDisabled();

    await resolveImport(
      second,
      fileSpec('current.js')
    );

    expect(projectById(other.id).files.some(
      f => f.name === 'current.js'
    )).toBe(true);

    expect(projectById(firstId).files.some(
      f => f.name === 'obsolete.js'
    )).toBe(false);
  });
});

describe('Batch 16.4.3D3A - Practice loader ownership', () => {
  it('ignores practice challenges loaded for an obsolete account', async () => {
    const operation = deferred();

    vi.mocked(
      loadPracticeStarterChallenges
    ).mockReturnValue(operation.promise);

    await renderStudio();

    section('Practice');

    act(() => {
      setActiveAccountScope('practice-account-b');
    });

    await act(async () => {
      operation.resolve([{
        id: 'obsolete-challenge',
        title: 'OBSOLETE_PRACTICE_SENTINEL',
        language: 'js-subset',
        source: 'console.log(1);',
      }]);

      await operation.promise;
    });

    expect(document.body.textContent)
      .not.toContain('OBSOLETE_PRACTICE_SENTINEL');

    vi.mocked(
      loadPracticeStarterChallenges
    ).mockResolvedValue([]);

    await act(async () => {
      section('Practice');
    });

    expect(document.body.textContent)
      .not.toContain('OBSOLETE_PRACTICE_SENTINEL');
  });

  it('ignores obsolete practice loading errors', async () => {
    const operation = deferred();

    vi.mocked(
      loadPracticeStarterChallenges
    ).mockReturnValue(operation.promise);

    await renderStudio();

    section('Practice');

    act(() => {
      setActiveAccountScope('practice-account-b');
    });

    await rejectImport(
      operation,
      'OBSOLETE_PRACTICE_ERROR'
    );

    expect(document.body.textContent)
      .not.toContain('OBSOLETE_PRACTICE_ERROR');
  });
});