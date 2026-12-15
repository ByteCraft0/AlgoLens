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

import {
  ThemeProvider,
} from '../context/ThemeContext.jsx';

import {
  SettingsProvider,
} from '../context/SettingsContext.jsx';

import {
  CodeStudioPage,
} from '../pages/CodeStudioPage.jsx';

import {
  setActiveAccountScope,
} from '../services/storageService.js';

import {
  clearAllProjects,
} from '../codestudio/projectStorage.js';

import {
  clearAllCodeDrafts,
} from '../codestudio/draftStorage.js';

import {
  clearAllVersionHistory,
} from '../codestudio/versionHistory.js';

function renderStudio() {
  return render(
    <MemoryRouter>
      <ThemeProvider>
        <SettingsProvider>
          <CodeStudioPage />
        </SettingsProvider>
      </ThemeProvider>
    </MemoryRouter>
  );
}

async function openCustomTests() {
  await waitFor(() => {
    expect(
      screen.getByTitle('Run Program (Ctrl+Enter)')
    ).toBeInTheDocument();
  });

  fireEvent.click(screen.getByRole('tab', {
    name: /^Tests/,
  }));

  expect(
    screen.getByRole('button', { name: 'Add Test' })
  ).toBeInTheDocument();
}

async function prepareCode(source) {
  const editor = await screen.findByLabelText(
    'Code Editor Fallback'
  );

  fireEvent.change(editor, {
    target: { value: source },
  });
}

function addCase(name, stdin, expectedOutput, mode = 'trim-trailing') {
  fireEvent.click(screen.getByRole('button', {
    name: 'Add Test',
  }));

  fireEvent.change(screen.getByLabelText('Test Name'), {
    target: { value: name },
  });

  fireEvent.change(
    screen.getByLabelText('Standard Input (stdin)'),
    { target: { value: stdin } }
  );

  fireEvent.change(
    screen.getByLabelText('Expected Output'),
    { target: { value: expectedOutput } }
  );

  fireEvent.change(
    screen.getByLabelText('Comparison Mode'),
    { target: { value: mode } }
  );

  fireEvent.click(screen.getByRole('button', {
    name: 'Done',
  }));
}

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();

  setActiveAccountScope('p0830-custom-execution');

  clearAllProjects();
  clearAllCodeDrafts();
  clearAllVersionHistory();
});

afterEach(() => {
  cleanup();
  setActiveAccountScope(null);
  vi.restoreAllMocks();
});

describe('Batch 16.4.2D - Code Studio custom execution', () => {
  it('executes an individual custom test through Code Studio', async () => {
    renderStudio();

    await prepareCode('console.log(42);');
    await openCustomTests();

    addCase('Constant Output', '', '42');

    await act(async () => {
      fireEvent.click(
        screen.getByTitle('Run this test')
      );
    });

    await waitFor(() => {
      expect(
        screen.getByText('Passed 1 / 1 test cases')
      ).toBeInTheDocument();
    });

    expect(screen.getByText('Passed'))
      .toBeInTheDocument();
  });

  it('reports incorrect output as a failed custom test', async () => {
    renderStudio();

    await prepareCode('console.log(42);');
    await openCustomTests();

    addCase('Wrong Output', '', '99');

    await act(async () => {
      fireEvent.click(
        screen.getByTitle('Run this test')
      );
    });

    await waitFor(() => {
      expect(
        screen.getByText('Passed 0 / 1 test cases')
      ).toBeInTheDocument();
    });

    expect(screen.getByText('FAIL: Wrong Output'))
      .toBeInTheDocument();

    expect(screen.getByText('Actual: 42'))
      .toBeInTheDocument();
  });

  it('executes multiple selected custom tests', async () => {
    renderStudio();

    await prepareCode('console.log(INPUT * 2);');
    await openCustomTests();

    addCase('Double Three', '3', '6');
    addCase('Double Seven', '7', '14');

    await act(async () => {
      fireEvent.click(screen.getByRole('button', {
        name: 'Run Selected (2)',
      }));
    });

    await waitFor(() => {
      expect(
        screen.getByText('Passed 2 / 2 test cases')
      ).toBeInTheDocument();
    });

    expect(screen.getByText('PASS: Double Three'))
      .toBeInTheDocument();

    expect(screen.getByText('PASS: Double Seven'))
      .toBeInTheDocument();
  });

  it('excludes deselected cases from selected batch execution', async () => {
    renderStudio();

    await prepareCode('console.log(10);');
    await openCustomTests();

    addCase('Included Case', '', '10');
    addCase('Excluded Case', '', '999');

    fireEvent.click(
      screen.getByLabelText('Select Excluded Case')
    );

    await act(async () => {
      fireEvent.click(screen.getByRole('button', {
        name: 'Run Selected (1)',
      }));
    });

    await waitFor(() => {
      expect(
        screen.getByText('Passed 1 / 1 test cases')
      ).toBeInTheDocument();
    });

    expect(screen.getByText('PASS: Included Case'))
      .toBeInTheDocument();

    expect(screen.queryByText('FAIL: Excluded Case'))
      .not.toBeInTheDocument();
  });

  it('allows a failed custom test to be corrected and rerun', async () => {
    renderStudio();

    await prepareCode('console.log(5);');
    await openCustomTests();

    addCase('Retry Case', '', '10');

    await act(async () => {
      fireEvent.click(
        screen.getByTitle('Run this test')
      );
    });

    await waitFor(() => {
      expect(
        screen.getByText('Passed 0 / 1 test cases')
      ).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', {
      name: 'Edit',
    }));

    fireEvent.change(
      screen.getByLabelText('Expected Output'),
      { target: { value: '5' } }
    );

    fireEvent.click(screen.getByRole('button', {
      name: 'Done',
    }));

    await act(async () => {
      fireEvent.click(
        screen.getByTitle('Run this test')
      );
    });

    await waitFor(() => {
      expect(
        screen.getByText('Passed 1 / 1 test cases')
      ).toBeInTheDocument();
    });

    expect(screen.getByText('PASS: Retry Case'))
      .toBeInTheDocument();

    expect(screen.queryByText('FAIL: Retry Case'))
      .not.toBeInTheDocument();
  });
});
