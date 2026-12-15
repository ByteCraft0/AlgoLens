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
  waitFor,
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

import {
  formatCodeLocally,
} from '../codestudio/formatter.js';

const mocks = vi.hoisted(() => ({
  loadFormatter: vi.fn(),
}));

vi.mock('@monaco-editor/react', () => ({
  default: function TestEditor({ value, onChange }) {
    return (
      <textarea
        aria-label="Studio Integration Editor"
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

// Control the formatter-loading boundary while preserving
// the real ownership helper and real Code Studio page.
vi.mock(
  '../codestudio/ownedDocumentFormat.js',
  async importOriginal => {
    const actual = await importOriginal();

    return {
      ...actual,
      runOwnedDocumentFormat: options =>
        actual.runOwnedDocumentFormat({
          ...options,
          loadFormatter: mocks.loadFormatter,
        }),
    };
  }
);

function deferred() {
  let resolve;
  let reject;

  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });

  return { promise, resolve, reject };
}

function formatterResult(formatted) {
  return {
    formatCodeLocally: vi.fn(() => ({
      supported: true,
      changed: true,
      formatted,
      message: 'Synthetic formatter completed.',
    })),
  };
}

async function mountStudio() {
  const view = render(
    <MemoryRouter>
      <ThemeProvider>
        <SettingsProvider>
          <CodeStudioPage />
        </SettingsProvider>
      </ThemeProvider>
    </MemoryRouter>
  );

  await screen.findByLabelText(
    'Studio Integration Editor',
    {},
    { timeout: 5000 }
  );

  await act(async () => {
    await vi.dynamicImportSettled();
  });

  return view;
}

function editor() {
  return screen.getByLabelText('Studio Integration Editor');
}

function edit(value) {
  fireEvent.change(editor(), {
    target: { value },
  });
}

function format() {
  const previousCalls = mocks.loadFormatter.mock.calls.length;

  fireEvent.click(
    screen.getByTitle('Format Document (Alt+Shift+F)')
  );

  expect(mocks.loadFormatter)
    .toHaveBeenCalledTimes(previousCalls + 1);
}

function openFiles() {
  if (screen.queryByLabelText('Active Project')) {
    return;
  }

  const explorer = screen.getByLabelText(
    'Project and File Explorer'
  );

  fireEvent.click(
    within(explorer).getByRole('button', {
      name: 'Files',
    })
  );
}

function selectProject(id) {
  openFiles();

  fireEvent.change(
    screen.getByLabelText('Active Project'),
    { target: { value: id } }
  );

  expect(
    screen.getByLabelText('Active Project')
  ).toHaveValue(id);
}

async function resolveFormatter(gate, module) {
  await act(async () => {
    gate.resolve(module);
    await gate.promise;
  });
}

describe('Code Studio document formatting integration', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();

    setActiveAccountScope('studio-format-integration-a');

    clearAllProjects();
    clearAllCodeDrafts();
    clearAllVersionHistory();
    clearAllRecoverySnapshots();

    mocks.loadFormatter.mockReset();

    mocks.loadFormatter.mockResolvedValue({
      formatCodeLocally,
    });
  });

  afterEach(async () => {
    cleanup();

    await act(async () => {
      await vi.dynamicImportSettled();
    });

    setActiveAccountScope(null);
    localStorage.clear();
    sessionStorage.clear();
  });

  it('formats and persists the active document', async () => {
    await mountStudio();

    edit('int main() {\nreturn 0;\n}');

    const expected = 'int main() {\n  return 0;\n}';

    mocks.loadFormatter.mockResolvedValue(
      formatterResult(expected)
    );

    format();

    await waitFor(() => {
      expect(editor()).toHaveValue(expected);
    }, { timeout: 5000 });

    fireEvent.keyDown(window, {
      key: 's',
      ctrlKey: true,
    });

    await waitFor(() => {
      expect(listProjects().some(project =>
        project.files.some(file =>
          file.content === expected
        )
      )).toBe(true);
    }, { timeout: 5000 });
  });

  it('preserves source edited during formatter loading', async () => {
    const gate = deferred();

    mocks.loadFormatter.mockReturnValue(gate.promise);

    await mountStudio();

    edit('int original = 1;');
    format();

    edit('int importantEdit = 2;');

    const obsolete = formatterResult(
      'int obsolete = 3;'
    );

    await resolveFormatter(gate, obsolete);

    expect(editor()).toHaveValue(
      'int importantEdit = 2;'
    );

    expect(obsolete.formatCodeLocally)
      .not.toHaveBeenCalled();
  });

  it('rejects formatting after a project switch', async () => {
    const gate = deferred();

    mocks.loadFormatter.mockReturnValue(gate.promise);

    const other = createProject({
      name: 'Other formatting project',
    }).project;

    const first = createProject({
      name: 'Original formatting project',
    }).project;

    expect(first?.id).toBeTruthy();
    expect(other?.id).toBeTruthy();

    await mountStudio();

    selectProject(first.id);

    edit('int original = 1;');
    format();

    selectProject(other.id);

    const current = editor().value;

    await resolveFormatter(
      gate,
      formatterResult('OBSOLETE PROJECT SOURCE')
    );

    expect(editor()).toHaveValue(current);
  });

  it('does not revive formatting after switching away and back', async () => {
    const gate = deferred();

    mocks.loadFormatter.mockReturnValue(gate.promise);

    const other = createProject({
      name: 'Temporary formatting project',
    }).project;

    const first = createProject({
      name: 'Original formatting project',
    }).project;

    expect(first?.id).toBeTruthy();
    expect(other?.id).toBeTruthy();

    await mountStudio();

    selectProject(first.id);

    edit('int retained = 7;');
    format();

    selectProject(other.id);
    selectProject(first.id);

    await resolveFormatter(
      gate,
      formatterResult('OBSOLETE FORMATTED SOURCE')
    );

    expect(editor()).toHaveValue(
      'int retained = 7;'
    );
  });

  it('rejects a formatter result after account switching', async () => {
    const gate = deferred();

    mocks.loadFormatter.mockReturnValue(gate.promise);

    await mountStudio();

    edit('int accountA = 1;');
    format();

    act(() => {
      setActiveAccountScope(
        'studio-format-integration-b'
      );
    });

    const current = editor().value;

    await resolveFormatter(
      gate,
      formatterResult('PRIVATE ACCOUNT A SOURCE')
    );

    expect(editor()).toHaveValue(current);

    expect(listProjects().some(project =>
      project.files.some(file =>
        file.content.includes('PRIVATE ACCOUNT A SOURCE')
      )
    )).toBe(false);
  });

  it('keeps the newest overlapping formatting request', async () => {
    const older = deferred();
    const newer = deferred();

    mocks.loadFormatter
      .mockReturnValueOnce(older.promise)
      .mockReturnValueOnce(newer.promise);

    await mountStudio();

    edit('int source = 1;');

    format();
    format();

    expect(mocks.loadFormatter)
      .toHaveBeenCalledTimes(2);

    await resolveFormatter(
      newer,
      formatterResult('int newest = 2;')
    );

    await resolveFormatter(
      older,
      formatterResult('int oldest = 3;')
    );

    expect(editor()).toHaveValue(
      'int newest = 2;'
    );
  });

  it('reports a current formatter-loading failure', async () => {
    mocks.loadFormatter.mockRejectedValue(
      new Error('Synthetic formatter failure')
    );

    await mountStudio();

    const original = editor().value;

    format();

    expect(
      await screen.findByText(
        'Unable to load or apply local formatter.',
        {},
        { timeout: 5000 }
      )
    ).toBeInTheDocument();

    expect(editor()).toHaveValue(original);
  });

  it('does not apply pending formatting after unmount', async () => {
    const gate = deferred();

    mocks.loadFormatter.mockReturnValue(gate.promise);

    const view = await mountStudio();

    format();

    view.unmount();

    const before = listProjects();

    const obsolete = formatterResult(
      'OBSOLETE UNMOUNTED SOURCE'
    );

    await resolveFormatter(gate, obsolete);

    expect(obsolete.formatCodeLocally)
      .not.toHaveBeenCalled();

    expect(listProjects()).toEqual(before);
  });
});

// Final coverage attempt: exercise actual Studio controls through the existing
// verified Monaco presentation harness, keeping all prior tests unchanged.
describe('Final Code Studio interface workflows', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    setActiveAccountScope('studio-final-workflows');
    clearAllProjects();
    clearAllCodeDrafts();
    clearAllVersionHistory();
    clearAllRecoverySnapshots();
    mocks.loadFormatter.mockReset();
    mocks.loadFormatter.mockResolvedValue({ formatCodeLocally });
  });
  afterEach(async () => {
    cleanup();
    await act(async () => { await vi.dynamicImportSettled(); });
    setActiveAccountScope(null);
    localStorage.clear();
    sessionStorage.clear();
  });
  it('collapses and restores the project explorer without losing source', async () => {
    await mountStudio();
    edit('int preserved = 42;');
    expect(screen.getByTestId('studio-explorer-pane')).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText('Collapse Explorer'));
    expect(screen.queryByTestId('studio-explorer-pane')).not.toBeInTheDocument();
    expect(editor()).toHaveValue('int preserved = 42;');
    fireEvent.click(screen.getByLabelText('Expand Explorer'));
    expect(screen.getByTestId('studio-explorer-pane')).toBeInTheDocument();
    expect(editor()).toHaveValue('int preserved = 42;');
  });
  it('enters focus mode and restores the original explorer through Escape', async () => {
    await mountStudio();
    fireEvent.click(screen.getByLabelText('Enter Focus Mode'));
    expect(screen.getByLabelText('Exit Focus Mode')).toBeInTheDocument();
    expect(screen.queryByTestId('studio-explorer-pane')).not.toBeInTheDocument();
    fireEvent.keyDown(window, {key:'Escape'});
    expect(screen.getByLabelText('Enter Focus Mode')).toBeInTheDocument();
    expect(screen.getByTestId('studio-explorer-pane')).toBeInTheDocument();
  });
  it('changes editor settings and preserves them across closing the popover', async () => {
    await mountStudio();
    fireEvent.click(screen.getByLabelText('Studio Settings'));
    expect(screen.getByText('Developer Studio Settings')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/Font Size/), {target:{value:'18'}});
    fireEvent.change(screen.getByLabelText('Editor Theme'), {target:{value:'algolens-light'}});
    const wrap = screen.getByLabelText('Word Wrap');
    const wasChecked = wrap.checked;
    fireEvent.click(wrap);
    fireEvent.click(screen.getByLabelText('Studio Settings'));
    expect(screen.queryByText('Developer Studio Settings')).not.toBeInTheDocument();
    fireEvent.click(screen.getByLabelText('Studio Settings'));
    expect(screen.getByLabelText(/Font Size/)).toHaveValue('18');
    expect(screen.getByLabelText('Editor Theme')).toHaveValue('algolens-light');
    expect(screen.getByLabelText('Word Wrap').checked).toBe(!wasChecked);
  });
});
