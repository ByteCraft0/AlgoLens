import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
  afterEach,
} from 'vitest';

import {
  render,
  screen,
  fireEvent,
  cleanup,
  within,
  waitFor,
  act,
} from '@testing-library/react';

import { MemoryRouter } from 'react-router-dom';
import { ThemeProvider } from '../context/ThemeContext.jsx';
import { SettingsProvider } from '../context/SettingsContext.jsx';
import { CodeStudioPage } from '../pages/CodeStudioPage.jsx';

import {
  setActiveAccountScope,
  getAccountScopedStorageKey,
} from '../services/storageService.js';

import {
  createProject,
  listProjects,
  clearAllProjects,
  saveProjectWithStatus,
} from '../codestudio/projectStorage.js';

import {
  clearAllCodeDrafts,
} from '../codestudio/draftStorage.js';

import {
  clearAllVersionHistory,
} from '../codestudio/versionHistory.js';

import {
  clearAllRecoverySnapshots,
} from '../offline/projectRecovery.js';

const ACCOUNT = 'p0834-generated-tests';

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
  cleanup();
  vi.restoreAllMocks();

  setActiveAccountScope(null);
});

function existingTest(index) {
  return {
    id: `verified-${index}`,
    name: `Verified Test ${index}`,
    stdin: String(index),
    expectedOutput: String(index * index),
    comparisonMode: 'exact',
    tolerance: 1e-6,
    selected: true,
  };
}

function seedProject(count = 0) {
  const result = createProject({
    name: 'Generated Input Project',
    files: [{
      name: 'main.js',
      content: 'console.log(42);',
    }],
  });

  expect(result.ok).toBe(true);

  const testCases = Array.from(
    { length: count },
    (_, index) => existingTest(index + 1)
  );

  const saved = saveProjectWithStatus({
    ...result.project,
    testCases,
  });

  expect(saved.ok).toBe(true);

  return {
    id: result.project.id,
    testCases,
  };
}

async function renderStudio(projectId) {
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
    'Code Editor Fallback'
  );

  if (projectId) {
    fireEvent.change(
      screen.getByLabelText('Active Project'),
      {
        target: {
          value: projectId,
        },
      }
    );
  }

  return view;
}

async function openGenerator() {
  let panel = screen.queryByLabelText(
    'Algorithm Intelligence Center'
  );

  if (!panel) {
    fireEvent.click(
      screen.getByTitle(
        'Algorithm Intelligence Center'
      )
    );

    panel = await screen.findByLabelText(
      'Algorithm Intelligence Center',
      {},
      { timeout: 5000 }
    );
  }

  fireEvent.click(
    within(panel).getByRole('button', {
      name: 'Test Gen',
    })
  );

  return within(panel);
}

function generator() {
  return within(
    screen.getByLabelText(
      'Algorithm Intelligence Center'
    )
  );
}

function generate() {
  fireEvent.click(
    generator().getByRole('button', {
      name: 'Generate Seeded Inputs',
    })
  );
}

function saveGenerated() {
  fireEvent.click(
    generator().getByRole('button', {
      name: 'Save to Tests',
    })
  );
}

function setCount(value) {
  fireEvent.change(
    generator().getByLabelText(
      'Dataset Count'
    ),
    {
      target: {
        value: String(value),
      },
    }
  );
}

function storedProject(id) {
  return listProjects().find(
    project => project.id === id
  );
}

function expectDatasetInvalidated() {
  expect(
    generator().queryByRole('button', {
      name: 'Save to Tests',
    })
  ).not.toBeInTheDocument();
}

function failProjectStorage() {
  const key = getAccountScopedStorageKey(
    'algolens_p07_projects_v2'
  );

  const original = Storage.prototype.setItem;

  return vi.spyOn(
    Storage.prototype,
    'setItem'
  ).mockImplementation(function (name, value) {
    if (name === key) {
      throw new DOMException(
        'Synthetic storage quota failure',
        'QuotaExceededError'
      );
    }

    return original.call(
      this,
      name,
      value
    );
  });
}

describe('Batch 16.4.4C33 - Generated test persistence', () => {
  it('persists the complete generated batch', async () => {
    const project = seedProject();

    await renderStudio(project.id);
    await openGenerator();

    generate();
    saveGenerated();

    expect(
      storedProject(project.id).testCases
    ).toHaveLength(3);

    expect(
      generator().getByRole('status')
    ).toHaveTextContent(
      '3 generated inputs saved'
    );
  });

  it('preserves existing verified tests', async () => {
    const project = seedProject(2);

    await renderStudio(project.id);
    await openGenerator();

    generate();
    saveGenerated();

    const tests =
      storedProject(project.id).testCases;

    expect(tests).toHaveLength(5);

    expect(tests.slice(0, 2))
      .toEqual(project.testCases);
  });

  it('persists generated inputs as unselected drafts', async () => {
    const project = seedProject();

    await renderStudio(project.id);
    await openGenerator();

    generate();
    saveGenerated();

    const tests =
      storedProject(project.id).testCases;

    for (const test of tests) {
      expect(test.selected).toBe(false);
      expect(test.expectedOutput).toBe('');
      expect(test.comparisonMode)
        .toBe('trim-trailing');
    }
  });

  it('disables duplicate saving of the current dataset', async () => {
    const project = seedProject();

    await renderStudio(project.id);
    await openGenerator();

    generate();
    saveGenerated();

    const button =
      generator().getByRole('button', {
        name: 'Added to Tests',
      });

    expect(button).toBeDisabled();

    fireEvent.click(button);

    expect(
      storedProject(project.id).testCases
    ).toHaveLength(3);
  });

  it('assigns unique identifiers to regenerated seeded inputs', async () => {
    const project = seedProject();

    await renderStudio(project.id);
    await openGenerator();

    generate();
    saveGenerated();

    generate();
    saveGenerated();

    const tests =
      storedProject(project.id).testCases;

    expect(tests).toHaveLength(6);

    expect(
      new Set(tests.map(test => test.id)).size
    ).toBe(6);

    expect(tests[0].stdin)
      .toBe(tests[3].stdin);
  });

  it('preserves generated inputs after a real page remount', async () => {
    const project = seedProject();

    const view = await renderStudio(
      project.id
    );

    await openGenerator();

    generate();
    saveGenerated();

    const expected =
      storedProject(project.id).testCases;

    view.unmount();

    await renderStudio(project.id);

    expect(
      storedProject(project.id).testCases
    ).toEqual(expected);
  });

  it('accepts a batch that exactly fills project capacity', async () => {
    const project = seedProject(48);

    await renderStudio(project.id);
    await openGenerator();

    setCount(2);

    generate();
    saveGenerated();

    expect(
      storedProject(project.id).testCases
    ).toHaveLength(50);
  });

  it('rejects overflow without partially importing', async () => {
    const project = seedProject(48);

    await renderStudio(project.id);
    await openGenerator();

    generate();
    saveGenerated();

    expect(
      generator().getByRole('alert')
    ).toHaveTextContent(
      /Only 2 test slots remain/
    );

    expect(
      storedProject(project.id).testCases
    ).toEqual(project.testCases);

    expect(
      generator().getByRole('button', {
        name: 'Save to Tests',
      })
    ).toBeEnabled();
  });

  it('rejects imports into a full project', async () => {
    const project = seedProject(50);

    await renderStudio(project.id);
    await openGenerator();

    generate();
    saveGenerated();

    expect(
      generator().getByRole('alert')
    ).toHaveTextContent(
      /Only 0 test slots remain/
    );

    expect(
      storedProject(project.id).testCases
    ).toEqual(project.testCases);
  });
});

describe('Batch 16.4.4C33 - Save failure integrity', () => {
  it('reports unsaved local inputs after storage failure', async () => {
    const project = seedProject();

    await renderStudio(project.id);
    await openGenerator();

    generate();

    failProjectStorage();

    saveGenerated();

    expect(
      generator().getByRole('alert')
    ).toHaveTextContent(
      /added but could not be saved/i
    );

    expect(
      generator().getByRole('button', {
        name: 'Added to Tests',
      })
    ).toBeDisabled();

    expect(
      storedProject(project.id).testCases
    ).toHaveLength(0);
  });

  it('retries persistence without importing duplicate cases', async () => {
    const project = seedProject();

    await renderStudio(project.id);
    await openGenerator();

    generate();

    const storageFailure =
      failProjectStorage();

    saveGenerated();

    storageFailure.mockRestore();

    fireEvent.click(
      screen.getByTitle(
        'Save Project (Ctrl+S)'
      )
    );

    await waitFor(() => {
      expect(
        storedProject(project.id).testCases
      ).toHaveLength(3);
    });

    const tests =
      storedProject(project.id).testCases;

    expect(
      new Set(tests.map(test => test.id)).size
    ).toBe(3);
  });
});

describe('Batch 16.4.4C33 - Dataset ownership', () => {
  it('invalidates generated inputs after source modification', async () => {
    const project = seedProject();

    await renderStudio(project.id);
    await openGenerator();

    generate();

    fireEvent.change(
      screen.getByLabelText(
        'Code Editor Fallback'
      ),
      {
        target: {
          value: 'console.log(99);',
        },
      }
    );

    expectDatasetInvalidated();

    expect(
      storedProject(project.id).testCases
    ).toHaveLength(0);
  });

  it('invalidates generated inputs after count modification', async () => {
    const project = seedProject();

    await renderStudio(project.id);
    await openGenerator();

    generate();

    setCount(5);

    expectDatasetInvalidated();

    generate();
    saveGenerated();

    expect(
      storedProject(project.id).testCases
    ).toHaveLength(5);
  });

  it('invalidates generated inputs after seed modification', async () => {
    const project = seedProject();

    await renderStudio(project.id);
    await openGenerator();

    generate();

    fireEvent.change(
      generator().getByLabelText(
        'Dataset Seed'
      ),
      {
        target: {
          value: '123',
        },
      }
    );

    expectDatasetInvalidated();
  });

  it('invalidates generated inputs after size modification', async () => {
    const project = seedProject();

    await renderStudio(project.id);
    await openGenerator();

    generate();

    fireEvent.change(
      generator().getByLabelText(
        'Dataset Size'
      ),
      {
        target: {
          value: '10',
        },
      }
    );

    expectDatasetInvalidated();
  });

  it('invalidates generated inputs after changing projects', async () => {
    const first = seedProject();

    const second = createProject({
      name: 'Second Project',
      files: [{
        name: 'main.js',
        content: 'console.log(42);',
      }],
    });

    expect(second.ok).toBe(true);

    await renderStudio(first.id);
    await openGenerator();

    generate();

    fireEvent.change(
      screen.getByLabelText('Active Project'),
      {
        target: {
          value: second.project.id,
        },
      }
    );

    expectDatasetInvalidated();

    expect(
      storedProject(first.id).testCases
    ).toHaveLength(0);

    expect(
      storedProject(second.project.id).testCases
    ).toHaveLength(0);
  });

  it('invalidates datasets after account changes', async () => {
    const project = seedProject();

    await renderStudio(project.id);
    await openGenerator();

    generate();

    await act(async () => {
      setActiveAccountScope(
        'p0834-generated-tests-other'
      );
    });

    await openGenerator();

    expectDatasetInvalidated();

    expect(
      listProjects().every(
        item => item.testCases.length === 0
      )
    ).toBe(true);
  });

  it('discards obsolete datasets when reopening Intelligence Center', async () => {
    const project = seedProject();

    await renderStudio(project.id);
    await openGenerator();

    generate();

    fireEvent.click(
      generator().getByRole('button', {
        name: 'Close Intelligence Center',
      })
    );

    await openGenerator();

    expectDatasetInvalidated();
  });
});

describe('Batch 16.4.4C33 - Generator interface validation', () => {
  it('disables generation for invalid case counts', async () => {
    await renderStudio();
    await openGenerator();

    setCount(21);

    expect(
      generator().getByRole('button', {
        name: 'Generate Seeded Inputs',
      })
    ).toBeDisabled();

    expect(
      generator().getByRole('alert')
    ).toHaveTextContent(
      /Case count must be an integer/
    );
  });

  it('disables generation for an empty seed', async () => {
    await renderStudio();
    await openGenerator();

    fireEvent.change(
      generator().getByLabelText(
        'Dataset Seed'
      ),
      {
        target: {
          value: '',
        },
      }
    );

    expect(
      generator().getByRole('button', {
        name: 'Generate Seeded Inputs',
      })
    ).toBeDisabled();
  });

  it('only exposes supported graph presets', async () => {
    await renderStudio();
    await openGenerator();

    fireEvent.change(
      generator().getByLabelText('Structure'),
      {
        target: {
          value: 'graph',
        },
      }
    );

    const preset =
      generator().getByLabelText('Preset');

    const values = within(preset)
      .getAllByRole('option')
      .map(option => option.value);

    expect(values).toEqual([
      'random',
      'sparse-graph',
      'dense-graph',
      'disconnected-graph',
    ]);
  });

  it('uses fixed size for single-element presets', async () => {
    await renderStudio();
    await openGenerator();

    fireEvent.change(
      generator().getByLabelText('Preset'),
      {
        target: {
          value: 'single',
        },
      }
    );

    expect(
      generator().getByLabelText(
        'Dataset Size'
      )
    ).toBeDisabled();

    expect(
      generator().getByLabelText(
        'Dataset Size'
      )
    ).toHaveValue(1);
  });

  it('uses fixed size for empty presets', async () => {
    await renderStudio();
    await openGenerator();

    fireEvent.change(
      generator().getByLabelText('Preset'),
      {
        target: {
          value: 'empty',
        },
      }
    );

    expect(
      generator().getByLabelText(
        'Dataset Size'
      )
    ).toHaveValue(0);

    expect(
      generator().getByLabelText(
        'Dataset Size'
      )
    ).toBeDisabled();
  });

  it('resets an incompatible preset when changing structure', async () => {
    await renderStudio();
    await openGenerator();

    fireEvent.change(
      generator().getByLabelText('Preset'),
      {
        target: {
          value: 'negative',
        },
      }
    );

    fireEvent.change(
      generator().getByLabelText('Structure'),
      {
        target: {
          value: 'matrix',
        },
      }
    );

    expect(
      generator().getByLabelText('Preset')
    ).toHaveValue('random');

    expect(
      generator().getByRole('button', {
        name: 'Generate Seeded Inputs',
      })
    ).toBeEnabled();
  });
});